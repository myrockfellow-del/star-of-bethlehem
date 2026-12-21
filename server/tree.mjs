import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { resolve, extname, sep } from 'node:path';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const kinds = ['star', 'stocking', 'gift_box', 'gingerbread', 'candy_cane'];
const mime = {
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
};
const compressible = new Set(['.js', '.css', '.html', '.svg', '.json']);
const validCardCharacters = new Set(['santa', 'reindeer', 'snowman', 'elisa', 'charis']);
const validCardThemes = new Set(['vellum', 'velvet']);

function generateShortId(length = 8) {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
  return out;
}

function sha256Hex(value) {
  return createHash('sha256').update(value).digest('hex');
}

function safeTokenEqual(provided, expected) {
  const a = createHash('sha256').update(provided).digest();
  const b = createHash('sha256').update(expected).digest();
  return timingSafeEqual(a, b);
}

function getClientIp(req) {
  const fwd = req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

export function treeServer(file, options = {}) {
  const adminToken = (options.adminToken ?? process.env.ADMIN_TOKEN ?? '').trim();
  const rateLimitMax = Number(options.rateLimitMax ?? process.env.RATE_LIMIT_MAX ?? 0);
  const rateLimitWindowMs = Number(
    options.rateLimitWindowMs ?? Number(process.env.RATE_LIMIT_WINDOW_SEC || 600) * 1000
  );
  const santaVoiceEnabled =
    String(options.santaVoiceEnabled ?? process.env.SANTA_VOICE_ENABLED ?? 'true').toLowerCase() !==
    'false';
  const santaDailyIpMax = Math.max(1, Number(options.santaDailyIpMax ?? process.env.SANTA_DAILY_IP_MAX ?? 1));
  const santaDailyGlobalMax = Math.max(
    1,
    Number(options.santaDailyGlobalMax ?? process.env.SANTA_DAILY_GLOBAL_MAX ?? 50)
  );
  const santaCallMaxSec = Math.min(
    90,
    Math.max(30, Number(options.santaCallMaxSec ?? process.env.SANTA_CALL_MAX_SEC ?? 60))
  );
  const santaAllowedOrigins = String(
    options.santaAllowedOrigins ??
      process.env.SANTA_ALLOWED_ORIGINS ??
      'http://localhost:5173,http://127.0.0.1:5173,http://127.0.0.1:8787'
  );
  const santaSessionFactory = options.santaSessionFactory ?? null;

  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode=WAL;
    PRAGMA synchronous=NORMAL;
    PRAGMA busy_timeout=3000;
    CREATE TABLE IF NOT EXISTS wishes (
      seq INTEGER PRIMARY KEY AUTOINCREMENT,
      id TEXT UNIQUE,
      slot_index INTEGER,
      data TEXT NOT NULL,
      created_at INTEGER
    );
    CREATE TABLE IF NOT EXISTS wish_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wish_id TEXT NOT NULL,
      reason TEXT NOT NULL,
      reporter_hash TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS rate_limits (
      ip_hash TEXT PRIMARY KEY,
      window_start INTEGER NOT NULL,
      count INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS friend_cards (
      id TEXT PRIMARY KEY,
      to_name TEXT NOT NULL,
      from_name TEXT NOT NULL,
      message TEXT NOT NULL,
      verse_index INTEGER NOT NULL,
      character_id TEXT NOT NULL,
      theme TEXT NOT NULL DEFAULT 'vellum',
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS santa_call_ip_daily (
      day_key TEXT NOT NULL,
      ip_hash TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (day_key, ip_hash)
    );
    CREATE TABLE IF NOT EXISTS santa_call_global_daily (
      day_key TEXT PRIMARY KEY,
      count INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL
    );
  `);

  // Ensure legacy wish tables (seq, data) gracefully backfill id & slot_index columns
  const cols = new Set(db.prepare('PRAGMA table_info(wishes)').all().map((c) => c.name));
  if (!cols.has('id')) db.exec('ALTER TABLE wishes ADD COLUMN id TEXT');
  if (!cols.has('slot_index')) db.exec('ALTER TABLE wishes ADD COLUMN slot_index INTEGER');
  if (!cols.has('created_at')) db.exec('ALTER TABLE wishes ADD COLUMN created_at INTEGER');
  const legacyRows = db.prepare('SELECT seq, data FROM wishes WHERE id IS NULL OR slot_index IS NULL').all();
  const backfill = db.prepare('UPDATE wishes SET id = ?, slot_index = ?, created_at = ? WHERE seq = ?');
  for (const row of legacyRows) {
    const parsed = JSON.parse(row.data);
    backfill.run(parsed.id ?? randomUUID(), parsed.slotIndex ?? 0, parsed.createdAt ?? Date.now(), row.seq);
  }

  const latest = db.prepare('SELECT data FROM wishes ORDER BY seq DESC LIMIT 10');
  const read = () => latest.all().map((row) => JSON.parse(row.data));

  function checkRateLimit(scopeKey, maxReq, windowMs) {
    if (!maxReq || maxReq <= 0) return { allowed: true, retryAfterSec: 0 };
    const now = Date.now();
    const row = db
      .prepare(
        `INSERT INTO rate_limits (ip_hash, window_start, count)
         VALUES (?, ?, 1)
         ON CONFLICT(ip_hash) DO UPDATE SET
           count = CASE WHEN (? - rate_limits.window_start) >= ? THEN 1 ELSE rate_limits.count + 1 END,
           window_start = CASE WHEN (? - rate_limits.window_start) >= ? THEN ? ELSE rate_limits.window_start END
         RETURNING window_start, count`
      )
      .get(scopeKey, now, now, windowMs, now, windowMs, now);
    if (row.count > maxReq) {
      return {
        allowed: false,
        retryAfterSec: Math.max(1, Math.ceil((row.window_start + windowMs - now) / 1000)),
      };
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  function hang(author, message) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const before = read();
      const usedSlots = new Set(before.map((w) => w.slotIndex));
      let freeSlot = null;
      for (let s = 0; s < 10; s++) {
        if (!usedSlots.has(s)) {
          freeSlot = s;
          break;
        }
      }
      const replacedWish = freeSlot === null ? (before[9] ?? null) : null;
      const slotIndex = freeSlot !== null ? freeSlot : (replacedWish?.slotIndex ?? 0);
      const createdAt = Date.now();
      const newWish = {
        id: randomUUID(),
        author,
        message,
        slotIndex,
        isOnTree: true,
        ornamentType: kinds[slotIndex % 5],
        createdAt,
      };
      db.prepare('INSERT INTO wishes(id, slot_index, data, created_at) VALUES (?, ?, ?, ?)').run(
        newWish.id,
        slotIndex,
        JSON.stringify(newWish),
        createdAt
      );
      db.exec('DELETE FROM wishes WHERE seq NOT IN (SELECT seq FROM wishes ORDER BY seq DESC LIMIT 10)');
      const allWishes = read();
      db.exec('COMMIT');
      return { newWish, replacedWish, allWishes };
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  async function readBody(req, limitBytes = 4096) {
    let raw = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      raw += chunk;
      if (Buffer.byteLength(raw, 'utf8') > limitBytes) return null;
    }
    return raw;
  }

  const server = createServer(async (req, res) => {
    function send(status, data, extraHeaders = {}) {
      res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        ...extraHeaders,
      });
      res.end(JSON.stringify(data));
    }

    function requireAdmin() {
      if (!adminToken) {
        send(503, { error: 'Admin moderation token not configured' });
        return false;
      }
      const auth = req.headers.authorization || '';
      if (!auth.startsWith('Bearer ') || !safeTokenEqual(auth.slice(7).trim(), adminToken)) {
        send(401, { error: 'Unauthorized' });
        return false;
      }
      return true;
    }

    const path = (req.url || '/').split('?')[0];

    if (path === '/healthz') {
      if (req.method !== 'GET') return send(405, null);
      const row = db.prepare('SELECT COUNT(*) AS count FROM wishes').get();
      return send(200, { ok: true, backend: 'sqlite', wishes: row.count });
    }

    if (path === '/api/wishes') {
      try {
        if (req.method === 'GET') return send(200, read());
        if (req.method !== 'POST') return send(405, null);
        if (
          !/^application\/json(;|$)/i.test(req.headers['content-type'] || '') ||
          req.headers['sec-fetch-site'] === 'cross-site'
        ) {
          return send(403, null);
        }
        const raw = await readBody(req, 4096);
        if (raw === null) return send(413, null);
        const input = JSON.parse(raw);
        const valid = (value, n) =>
          typeof value === 'string' && value.trim().length > 0 && value.length <= n;
        if (input?.isPublic !== true || !valid(input.author, 24) || !valid(input.message, 240)) {
          return send(400, null);
        }
        const limit = checkRateLimit(
          sha256Hex(`wish:${getClientIp(req)}`),
          rateLimitMax,
          rateLimitWindowMs
        );
        if (!limit.allowed) {
          return send(
            429,
            { error: 'Too many wishes submitted. Please try again later.' },
            { 'Retry-After': String(limit.retryAfterSec) }
          );
        }
        return send(201, hang(input.author.trim(), input.message.trim()));
      } catch (err) {
        return send(err instanceof SyntaxError ? 400 : 500, null);
      }
    }

    const wishMatch = /^\/api\/wishes\/([a-zA-Z0-9-]+)$/.exec(path);
    if (wishMatch) {
      if (req.method !== 'DELETE') return send(405, null);
      if (!requireAdmin()) return;
      const wishId = wishMatch[1];
      const info = db.prepare('DELETE FROM wishes WHERE id = ?').run(wishId);
      if (!info.changes) return send(404, { error: 'Wish not found' });
      return send(200, { deleted: true, id: wishId, allWishes: read() });
    }

    const reportMatch = /^\/api\/wishes\/([a-zA-Z0-9-]+)\/report$/.exec(path);
    if (reportMatch) {
      if (req.method !== 'POST') return send(405, null);
      if (
        !/^application\/json(;|$)/i.test(req.headers['content-type'] || '') ||
        req.headers['sec-fetch-site'] === 'cross-site'
      ) {
        return send(403, null);
      }
      const raw = await readBody(req, 1024);
      if (raw === null) return send(413, null);
      let reason = 'inappropriate';
      if (raw.trim()) {
        try {
          const parsed = JSON.parse(raw);
          if (typeof parsed.reason === 'string' && parsed.reason.trim()) {
            reason = parsed.reason.trim().slice(0, 200);
          }
        } catch {
          return send(400, null);
        }
      }
      const reporterHash = sha256Hex(`report:${getClientIp(req)}`);
      const limit = checkRateLimit(reporterHash, 10, 600_000);
      if (!limit.allowed) {
        return send(
          429,
          { error: 'Too many reports submitted.' },
          { 'Retry-After': String(limit.retryAfterSec) }
        );
      }
      db.prepare(
        'INSERT INTO wish_reports (wish_id, reason, reporter_hash, created_at) VALUES (?, ?, ?, ?)'
      ).run(reportMatch[1], reason, reporterHash, Date.now());
      return send(202, { reported: true, wishId: reportMatch[1] });
    }

    if (path === '/api/admin/reports') {
      if (req.method !== 'GET') return send(405, null);
      if (!requireAdmin()) return;
      const rows = db
        .prepare(
          `SELECT r.id, r.wish_id AS wishId, r.reason, r.created_at AS createdAt, w.data AS wishData
           FROM wish_reports r
           LEFT JOIN wishes w ON w.id = r.wish_id
           ORDER BY r.created_at DESC
           LIMIT 50`
        )
        .all();
      return send(
        200,
        rows.map((r) => ({
          id: r.id,
          wishId: r.wishId,
          reason: r.reason,
          createdAt: r.createdAt,
          wish: r.wishData ? JSON.parse(r.wishData) : null,
        }))
      );
    }

    if (path === '/api/cards') {
      try {
        if (req.method !== 'POST') return send(405, null);
        if (
          !/^application\/json(;|$)/i.test(req.headers['content-type'] || '') ||
          req.headers['sec-fetch-site'] === 'cross-site'
        ) {
          return send(403, null);
        }
        const raw = await readBody(req, 2048);
        if (raw === null) return send(413, null);
        const input = JSON.parse(raw);
        const toName = typeof input?.toName === 'string' ? input.toName.trim() : '';
        const fromName = typeof input?.fromName === 'string' ? input.fromName.trim() : '';
        const message = typeof input?.message === 'string' ? input.message.trim() : '';
        const verseIndex = Number(input?.verseIndex);
        const characterId = typeof input?.characterId === 'string' ? input.characterId : '';
        const theme =
          typeof input?.theme === 'string' && validCardThemes.has(input.theme)
            ? input.theme
            : 'velvet';

        if (
          !toName || toName.length > 24 ||
          !fromName || fromName.length > 24 ||
          !message || message.length > 140 ||
          !Number.isInteger(verseIndex) || verseIndex < 0 || verseIndex > 5 ||
          !validCardCharacters.has(characterId)
        ) {
          return send(400, { error: 'Invalid card fields' });
        }

        const limit = checkRateLimit(
          sha256Hex(`card:${getClientIp(req)}`),
          rateLimitMax ? rateLimitMax * 2 : 0,
          rateLimitWindowMs
        );
        if (!limit.allowed) {
          return send(
            429,
            { error: 'Too many cards created. Please try again later.' },
            { 'Retry-After': String(limit.retryAfterSec) }
          );
        }

        const id = generateShortId(8);
        const createdAt = Date.now();
        db.prepare(
          `INSERT INTO friend_cards (id, to_name, from_name, message, verse_index, character_id, theme, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(id, toName, fromName, message, verseIndex, characterId, theme, createdAt);

        return send(201, {
          id,
          toName,
          fromName,
          message,
          verseIndex,
          characterId,
          theme,
          createdAt,
        });
      } catch (err) {
        return send(err instanceof SyntaxError ? 400 : 500, null);
      }
    }

    const cardMatch = /^\/api\/cards\/([a-zA-Z0-9_-]{4,24})$/.exec(path);
    if (cardMatch) {
      if (req.method !== 'GET') return send(405, null);
      const row = db
        .prepare(
          `SELECT id, to_name AS toName, from_name AS fromName, message,
                  verse_index AS verseIndex, character_id AS characterId, theme, created_at AS createdAt
           FROM friend_cards WHERE id = ?`
        )
        .get(cardMatch[1]);
      if (!row) return send(404, { error: 'Card not found' });
      return send(200, row);
    }

    if (path === '/api/santa/status') {
      if (req.method !== 'GET') return send(405, null);
      if (!santaVoiceEnabled) {
        return send(200, { available: false, reason: 'off_duty' });
      }
      const apiKey = String(options.geminiApiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
      if (!santaSessionFactory && !apiKey) {
        return send(200, { available: false, reason: 'not_configured' });
      }
      const now = Date.now();
      const dayKey = new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10);
      const ipHash = sha256Hex(`santa:${getClientIp(req)}`);
      const ipRow = db
        .prepare('SELECT count FROM santa_call_ip_daily WHERE day_key = ? AND ip_hash = ?')
        .get(dayKey, ipHash);
      const globalRow = db
        .prepare('SELECT count FROM santa_call_global_daily WHERE day_key = ?')
        .get(dayKey);
      if ((globalRow?.count ?? 0) >= santaDailyGlobalMax) {
        return send(200, { available: false, reason: 'global_daily_limit' });
      }
      if ((ipRow?.count ?? 0) >= santaDailyIpMax) {
        return send(200, { available: false, reason: 'ip_daily_limit' });
      }
      return send(200, { available: true, reason: 'available' });
    }

    if (path === '/api/santa/session') {
      if (req.method !== 'POST') return send(405, null);
      const busyMsg =
        'Santa is busy feeding the reindeers right now! Please leave him a written wish instead.';
      if (!santaVoiceEnabled) {
        return send(503, { code: 'off_duty', error: busyMsg });
      }
      if (req.headers['sec-fetch-site'] === 'cross-site') {
        return send(403, { code: 'origin_denied', error: 'Forbidden origin' });
      }
      const allowedSet = new Set(
        santaAllowedOrigins
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
      let reqOrigin = String(req.headers.origin || '');
      if (!reqOrigin && req.headers.referer) {
        try {
          reqOrigin = new URL(String(req.headers.referer)).origin;
        } catch {
          reqOrigin = '';
        }
      }
      if (!reqOrigin || !allowedSet.has(reqOrigin)) {
        return send(403, { code: 'origin_denied', error: 'Forbidden origin' });
      }
      const now = Date.now();
      const dayKey = new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10);
      const ipHash = sha256Hex(`santa:${getClientIp(req)}`);
      const ipRow = db
        .prepare('SELECT count FROM santa_call_ip_daily WHERE day_key = ? AND ip_hash = ?')
        .get(dayKey, ipHash);
      const globalRow = db
        .prepare('SELECT count FROM santa_call_global_daily WHERE day_key = ?')
        .get(dayKey);
      if ((ipRow?.count ?? 0) >= santaDailyIpMax) {
        return send(429, { code: 'ip_daily_limit', error: busyMsg });
      }
      if ((globalRow?.count ?? 0) >= santaDailyGlobalMax) {
        return send(429, { code: 'global_daily_limit', error: busyMsg });
      }
      const apiKey = String(options.geminiApiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
      if (!santaSessionFactory && !apiKey) {
        return send(503, { code: 'not_configured', error: busyMsg });
      }

      db.prepare(
        `INSERT INTO santa_call_ip_daily (day_key, ip_hash, count, updated_at)
         VALUES (?, ?, 1, ?)
         ON CONFLICT(day_key, ip_hash) DO UPDATE SET count = count + 1, updated_at = ?`
      ).run(dayKey, ipHash, now, now);
      db.prepare(
        `INSERT INTO santa_call_global_daily (day_key, count, updated_at)
         VALUES (?, 1, ?)
         ON CONFLICT(day_key) DO UPDATE SET count = count + 1, updated_at = ?`
      ).run(dayKey, now, now);

      try {
        if (santaSessionFactory) {
          const data = await santaSessionFactory({ maxDurationSec: santaCallMaxSec });
          return send(201, {
            interactionId: data.interactionId,
            authToken: data.authToken,
            maxDurationSec: santaCallMaxSec,
            model: 'gemini-live-duplex-1',
            voice: 'Umbriel',
          });
        }
        return send(503, { code: 'not_configured', error: busyMsg });
      } catch {
        db.prepare(
          'UPDATE santa_call_ip_daily SET count = MAX(0, count - 1) WHERE day_key = ? AND ip_hash = ?'
        ).run(dayKey, ipHash);
        db.prepare(
          'UPDATE santa_call_global_daily SET count = MAX(0, count - 1) WHERE day_key = ?'
        ).run(dayKey);
        return send(502, { code: 'upstream_error', error: busyMsg });
      }
    }

    if (path.startsWith('/api/')) {
      return send(404, null);
    }

    const asset = resolve('dist', '.' + (path === '/' ? '/index.html' : path));
    if (!asset.startsWith(resolve('dist') + sep)) return send(404, null);
    try {
      const bytes = await readFile(asset);
      const ext = extname(asset);
      const headers = {
        'Content-Type': mime[ext] || 'application/octet-stream',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'strict-origin-when-cross-origin',
        'Cache-Control': path.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=300',
      };
      const acceptEncoding = String(req.headers['accept-encoding'] || '');
      if (compressible.has(ext) && bytes.length > 1024 && /\bgzip\b/i.test(acceptEncoding)) {
        const gz = gzipSync(bytes);
        headers['Content-Encoding'] = 'gzip';
        headers['Vary'] = 'Accept-Encoding';
        res.writeHead(200, headers);
        res.end(gz);
        return;
      }
      res.writeHead(200, headers);
      res.end(bytes);
    } catch {
      send(404, null);
    }
  });

  server.on('close', () => db.close());
  return server;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  treeServer(process.env.WISH_DB || 'wishes.sqlite').listen(
    Number(process.env.PORT || 8787),
    process.env.HOST || '127.0.0.1'
  );
}
