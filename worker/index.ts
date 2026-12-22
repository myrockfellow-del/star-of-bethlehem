/// <reference types="@cloudflare/workers-types" />

export interface Env {
  WISH_DB: D1Database;
  ASSETS?: Fetcher;
  ADMIN_TOKEN?: string;
  RATE_LIMIT_MAX?: string;
  RATE_LIMIT_WINDOW_SEC?: string;
  GEMINI_API_KEY?: string;
  SANTA_VOICE_ENABLED?: string;
  SANTA_DAILY_IP_MAX?: string;
  SANTA_DAILY_GLOBAL_MAX?: string;
  SANTA_CALL_MAX_SEC?: string;
  SANTA_ALLOWED_ORIGINS?: string;
}

interface WishRecord {
  id: string;
  author: string;
  message: string;
  slotIndex: number;
  isOnTree: true;
  ornamentType: 'star' | 'stocking' | 'gift_box' | 'gingerbread' | 'candy_cane';
  createdAt: number;
}

const MAX_BODY_BYTES = 4096;
const DEFAULT_RATE_LIMIT_MAX = 5;
const DEFAULT_RATE_LIMIT_WINDOW_SEC = 600;
const VALID_CARD_CHARACTERS = new Set(['santa', 'reindeer', 'snowman', 'elisa', 'charis']);
const VALID_CARD_THEMES = new Set(['vellum', 'velvet']);

const SANTA_MODEL_ID = 'gemini-live-duplex-1';
const SANTA_VOICE_NAME = 'Umbriel';
const SANTA_EXTRACT_MODEL_ID = 'gemini-2.5-flash';
const SANTA_BUSY_MESSAGE =
  'Santa is busy feeding the reindeers right now! Please leave him a written wish instead.';
const SANTA_SYSTEM_INSTRUCTION = `You are Santa Claus answering a magical North Pole hotline inside an interactive Christmas Wish Card web app.
Personality: Warm, jolly, gentle, playful, and concise—like a cozy plush-toy Santa who genuinely loves hearing people's holiday wishes.
Voice, Pacing & Wrap-Up Rules:
- Keep every reply short and conversational (1 to 2 sentences max) so the call feels snappy and natural.
- When the caller first says hello, greet them warmly with a soft "Ho ho ho!" and invite them to share their name and Christmas wish.
- Keep the entire call to 2 to 3 short turns so it reaches a joyful, natural ending without dragging on.
- As soon as the caller shares their Christmas wish, react with warmth, promise that ELISA will hang their wish right onto the Christmas tree, give a heartfelt 1-sentence Christmas blessing, and finish with a cheerful "Merry Christmas! Goodbye!" (or "聖誕快樂！再見！" if they spoke Chinese).
- If the caller interrupts you, stop gracefully and respond directly to what they just said.
- Match the caller's language naturally (default to warm, simple English; if they speak Traditional Chinese, reply in warm, natural Traditional Chinese).`;

function getTaipeiDayKey(nowMs = Date.now()): string {
  return new Date(nowMs + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

// Google AI Studio Free Tier daily quota resets at 00:00 UTC-8 (= 16:00 UTC+8 Taiwan time)
function getGoogleQuotaDayKey(nowMs = Date.now()): string {
  return new Date(nowMs - 8 * 3600 * 1000).toISOString().slice(0, 10);
}

function isOriginAllowed(request: Request, url: URL, allowedCsv?: string): boolean {
  if (request.headers.get('sec-fetch-site') === 'cross-site') return false;
  const rawOrigin = request.headers.get('origin') || '';
  let reqOrigin = rawOrigin;
  if (!reqOrigin) {
    const referer = request.headers.get('referer') || '';
    try {
      reqOrigin = referer ? new URL(referer).origin : '';
    } catch {
      reqOrigin = '';
    }
  }
  if (!reqOrigin) return false;

  const allowSet = new Set(
    (allowedCsv || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  );
  if (url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
    allowSet.add(url.origin);
    allowSet.add('http://localhost:5173');
    allowSet.add('http://127.0.0.1:5173');
  }
  return allowSet.has(reqOrigin);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildOgMetaBlock(og: {
  title: string;
  description: string;
  url: string;
  image: string;
}): string {
  const t = escapeHtml(og.title);
  const d = escapeHtml(og.description);
  const u = escapeHtml(og.url);
  const img = escapeHtml(og.image);
  return [
    '<!-- OG_META_START -->',
    `    <meta name="description" content="${d}" />`,
    `    <meta property="og:type" content="website" />`,
    `    <meta property="og:site_name" content="The Christmas Wishing Tree" />`,
    `    <meta property="og:url" content="${u}" />`,
    `    <meta property="og:title" content="${t}" />`,
    `    <meta property="og:description" content="${d}" />`,
    `    <meta property="og:image" content="${img}" />`,
    `    <meta property="og:image:type" content="image/jpeg" />`,
    `    <meta property="og:image:width" content="1200" />`,
    `    <meta property="og:image:height" content="630" />`,
    `    <meta name="twitter:card" content="summary_large_image" />`,
    `    <meta name="twitter:title" content="${t}" />`,
    `    <meta name="twitter:description" content="${d}" />`,
    `    <meta name="twitter:image" content="${img}" />`,
    '    <!-- OG_META_END -->',
  ].join('\n');
}

function rewriteHtmlWithOg(
  html: string,
  og: { title: string; description: string; url: string; image: string }
): string {
  const safeTitle = escapeHtml(og.title);
  let out = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  const block = buildOgMetaBlock(og);
  if (/<!-- OG_META_START -->[\s\S]*?<!-- OG_META_END -->/.test(out)) {
    out = out.replace(/<!-- OG_META_START -->[\s\S]*?<!-- OG_META_END -->/, block);
  } else {
    out = out.replace(/<\/head>/i, `  ${block}\n  </head>`);
  }
  return out;
}

function generateShortId(length = 8): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

function jsonResponse(
  status: number,
  data: unknown,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function timingSafeTokenEqual(provided: string, expected: string): Promise<boolean> {
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(provided)),
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(expected)),
  ]);
  const viewA = new Uint8Array(a);
  const viewB = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < viewA.length; i++) {
    diff |= viewA[i] ^ viewB[i];
  }
  return diff === 0;
}

async function readBoundedText(request: Request, maxBytes: number): Promise<string | null> {
  const contentLength = request.headers.get('content-length');
  if (contentLength && Number(contentLength) > maxBytes) {
    return null;
  }
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(merged);
}

function getClientIp(request: Request): string {
  return (
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown'
  );
}

function isValidText(value: unknown, maxLen: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= maxLen;
}

async function checkRateLimit(
  db: D1Database,
  scopeKey: string,
  maxRequests: number,
  windowMs: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  if (maxRequests <= 0) return { allowed: true, retryAfterSec: 0 };
  const now = Date.now();
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (ip_hash, window_start, count)
       VALUES (?1, ?2, 1)
       ON CONFLICT(ip_hash) DO UPDATE SET
         count = CASE WHEN (?2 - rate_limits.window_start) >= ?3 THEN 1 ELSE rate_limits.count + 1 END,
         window_start = CASE WHEN (?2 - rate_limits.window_start) >= ?3 THEN ?2 ELSE rate_limits.window_start END
       RETURNING window_start, count`
    )
    .bind(scopeKey, now, windowMs)
    .first<{ window_start: number; count: number }>();

  if (!row) return { allowed: true, retryAfterSec: 0 };
  if (row.count > maxRequests) {
    const retryAfterSec = Math.max(1, Math.ceil((row.window_start + windowMs - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true, retryAfterSec: 0 };
}

async function listWishes(db: D1Database): Promise<WishRecord[]> {
  const { results } = await db
    .prepare('SELECT data FROM wishes ORDER BY seq DESC LIMIT 10')
    .all<{ data: string }>();
  return results.map((row) => JSON.parse(row.data) as WishRecord);
}

async function hangWish(
  db: D1Database,
  author: string,
  message: string
): Promise<{
  newWish: WishRecord;
  replacedWish: WishRecord | null;
  allWishes: WishRecord[];
}> {
  const id = crypto.randomUUID();
  const createdAt = Date.now();

  const [replacedRes, insertedRes, , allRes] = await db.batch([
    db.prepare(
      `SELECT data FROM wishes
       WHERE (SELECT COUNT(*) FROM wishes) >= 10
       ORDER BY seq ASC
       LIMIT 1`
    ),
    db
      .prepare(
        `WITH slots(s) AS (VALUES (0),(1),(2),(3),(4),(5),(6),(7),(8),(9)),
         chosen AS (
           SELECT COALESCE(
             (SELECT s FROM slots WHERE s NOT IN (SELECT slot_index FROM wishes) ORDER BY s ASC LIMIT 1),
             (SELECT slot_index FROM wishes ORDER BY seq ASC LIMIT 1)
           ) AS slot_index
         )
         INSERT INTO wishes (id, slot_index, data, created_at)
         SELECT
           ?1,
           chosen.slot_index,
           json_object(
             'id', ?1,
             'author', ?2,
             'message', ?3,
             'slotIndex', chosen.slot_index,
             'isOnTree', json('true'),
             'ornamentType', CASE chosen.slot_index % 5
               WHEN 0 THEN 'star'
               WHEN 1 THEN 'stocking'
               WHEN 2 THEN 'gift_box'
               WHEN 3 THEN 'gingerbread'
               ELSE 'candy_cane'
             END,
             'createdAt', ?4
           ),
           ?4
         FROM chosen
         RETURNING data`
      )
      .bind(id, author, message, createdAt),
    db.prepare(
      `DELETE FROM wishes
       WHERE seq NOT IN (SELECT seq FROM wishes ORDER BY seq DESC LIMIT 10)`
    ),
    db.prepare('SELECT data FROM wishes ORDER BY seq DESC LIMIT 10'),
  ]);

  const replacedRows = (replacedRes.results ?? []) as Array<{ data: string }>;
  const insertedRows = (insertedRes.results ?? []) as Array<{ data: string }>;
  const allRows = (allRes.results ?? []) as Array<{ data: string }>;

  const newWish = JSON.parse(insertedRows[0].data) as WishRecord;
  const replacedWish = replacedRows[0] ? (JSON.parse(replacedRows[0].data) as WishRecord) : null;
  const allWishes = allRows.map((row) => JSON.parse(row.data) as WishRecord);

  return { newWish, replacedWish, allWishes };
}

async function authorizeAdmin(request: Request, env: Env): Promise<Response | null> {
  const expected = env.ADMIN_TOKEN?.trim();
  if (!expected) {
    return jsonResponse(503, { error: 'Admin moderation token not configured' });
  }
  const auth = request.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) {
    return jsonResponse(401, { error: 'Unauthorized' });
  }
  const provided = auth.slice(7).trim();
  if (!(await timingSafeTokenEqual(provided, expected))) {
    return jsonResponse(401, { error: 'Unauthorized' });
  }
  return null;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    if (pathname === '/healthz') {
      if (request.method !== 'GET') return jsonResponse(405, null);
      try {
        const countRow = await env.WISH_DB.prepare('SELECT COUNT(*) AS count FROM wishes').first<{
          count: number;
        }>();
        return jsonResponse(200, {
          ok: true,
          backend: 'd1',
          wishes: countRow?.count ?? 0,
        });
      } catch {
        return jsonResponse(503, { ok: false, backend: 'd1' });
      }
    }

    if (pathname === '/api/wishes') {
      try {
        if (request.method === 'GET') {
          return jsonResponse(200, await listWishes(env.WISH_DB));
        }
        if (request.method !== 'POST') {
          return jsonResponse(405, null);
        }
        if (
          !/^application\/json(;|$)/i.test(request.headers.get('content-type') || '') ||
          request.headers.get('sec-fetch-site') === 'cross-site'
        ) {
          return jsonResponse(403, null);
        }

        const raw = await readBoundedText(request, MAX_BODY_BYTES);
        if (raw === null) return jsonResponse(413, null);

        let input: Record<string, unknown>;
        try {
          input = JSON.parse(raw) as Record<string, unknown>;
        } catch {
          return jsonResponse(400, null);
        }

        if (
          input?.isPublic !== true ||
          !isValidText(input.author, 24) ||
          !isValidText(input.message, 240)
        ) {
          return jsonResponse(400, null);
        }

        const maxReq = Number(env.RATE_LIMIT_MAX ?? DEFAULT_RATE_LIMIT_MAX);
        const windowSec = Number(env.RATE_LIMIT_WINDOW_SEC ?? DEFAULT_RATE_LIMIT_WINDOW_SEC);
        const ipHash = await sha256Hex(`wish:${getClientIp(request)}`);
        const limit = await checkRateLimit(env.WISH_DB, ipHash, maxReq, windowSec * 1000);
        if (!limit.allowed) {
          return jsonResponse(
            429,
            { error: 'Too many wishes submitted. Please try again later.' },
            { 'Retry-After': String(limit.retryAfterSec) }
          );
        }

        const result = await hangWish(
          env.WISH_DB,
          input.author.trim(),
          input.message.trim()
        );
        return jsonResponse(201, result);
      } catch {
        return jsonResponse(500, null);
      }
    }

    // Admin delete wish: DELETE /api/wishes/:id
    const wishMatch = /^\/api\/wishes\/([a-zA-Z0-9-]+)$/.exec(pathname);
    if (wishMatch) {
      if (request.method !== 'DELETE') return jsonResponse(405, null);
      const authError = await authorizeAdmin(request, env);
      if (authError) return authError;

      const wishId = wishMatch[1];
      const del = await env.WISH_DB.prepare('DELETE FROM wishes WHERE id = ?1')
        .bind(wishId)
        .run();
      if (!del.meta.changes) {
        return jsonResponse(404, { error: 'Wish not found' });
      }
      const allWishes = await listWishes(env.WISH_DB);
      return jsonResponse(200, { deleted: true, id: wishId, allWishes });
    }

    // Visitor report wish: POST /api/wishes/:id/report
    const reportMatch = /^\/api\/wishes\/([a-zA-Z0-9-]+)\/report$/.exec(pathname);
    if (reportMatch) {
      if (request.method !== 'POST') return jsonResponse(405, null);
      if (
        !/^application\/json(;|$)/i.test(request.headers.get('content-type') || '') ||
        request.headers.get('sec-fetch-site') === 'cross-site'
      ) {
        return jsonResponse(403, null);
      }
      const raw = await readBoundedText(request, 1024);
      if (raw === null) return jsonResponse(413, null);

      let reason = 'inappropriate';
      if (raw.trim()) {
        try {
          const parsed = JSON.parse(raw) as { reason?: unknown };
          if (typeof parsed.reason === 'string' && parsed.reason.trim()) {
            reason = parsed.reason.trim().slice(0, 200);
          }
        } catch {
          return jsonResponse(400, null);
        }
      }

      const reporterHash = await sha256Hex(`report:${getClientIp(request)}`);
      const limit = await checkRateLimit(env.WISH_DB, reporterHash, 10, 600_000);
      if (!limit.allowed) {
        return jsonResponse(
          429,
          { error: 'Too many reports submitted.' },
          { 'Retry-After': String(limit.retryAfterSec) }
        );
      }

      const wishId = reportMatch[1];
      await env.WISH_DB.prepare(
        'INSERT INTO wish_reports (wish_id, reason, reporter_hash, created_at) VALUES (?1, ?2, ?3, ?4)'
      )
        .bind(wishId, reason, reporterHash, Date.now())
        .run();
      return jsonResponse(202, { reported: true, wishId });
    }

    // Admin list reports: GET /api/admin/reports
    if (pathname === '/api/admin/reports') {
      if (request.method !== 'GET') return jsonResponse(405, null);
      const authError = await authorizeAdmin(request, env);
      if (authError) return authError;

      const { results } = await env.WISH_DB.prepare(
        `SELECT r.id, r.wish_id AS wishId, r.reason, r.created_at AS createdAt, w.data AS wishData
         FROM wish_reports r
         LEFT JOIN wishes w ON w.id = r.wish_id
         ORDER BY r.created_at DESC
         LIMIT 50`
      ).all<{
        id: number;
        wishId: string;
        reason: string;
        createdAt: number;
        wishData: string | null;
      }>();

      return jsonResponse(
        200,
        results.map((r) => ({
          id: r.id,
          wishId: r.wishId,
          reason: r.reason,
          createdAt: r.createdAt,
          wish: r.wishData ? JSON.parse(r.wishData) : null,
        }))
      );
    }

    // Create a shareable personal friend postcard: POST /api/cards
    if (pathname === '/api/cards') {
      if (request.method !== 'POST') return jsonResponse(405, null);
      if (
        !/^application\/json(;|$)/i.test(request.headers.get('content-type') || '') ||
        request.headers.get('sec-fetch-site') === 'cross-site'
      ) {
        return jsonResponse(403, null);
      }
      const raw = await readBoundedText(request, 2048);
      if (raw === null) return jsonResponse(413, null);
      let input: Record<string, unknown>;
      try {
        input = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return jsonResponse(400, null);
      }

      const toName = typeof input.toName === 'string' ? input.toName.trim() : '';
      const fromName = typeof input.fromName === 'string' ? input.fromName.trim() : '';
      const message = typeof input.message === 'string' ? input.message.trim() : '';
      const verseIndex = Number(input.verseIndex);
      const characterId = typeof input.characterId === 'string' ? input.characterId : '';
      const theme = typeof input.theme === 'string' && VALID_CARD_THEMES.has(input.theme)
        ? input.theme
        : 'velvet';

      if (
        !toName || toName.length > 24 ||
        !fromName || fromName.length > 24 ||
        !message || message.length > 140 ||
        !Number.isInteger(verseIndex) || verseIndex < 0 || verseIndex > 5 ||
        !VALID_CARD_CHARACTERS.has(characterId)
      ) {
        return jsonResponse(400, { error: 'Invalid card fields' });
      }

      const maxCardReq = Math.max(10, Number(env.RATE_LIMIT_MAX ?? DEFAULT_RATE_LIMIT_MAX) * 2);
      const windowSec = Number(env.RATE_LIMIT_WINDOW_SEC ?? DEFAULT_RATE_LIMIT_WINDOW_SEC);
      const ipHash = await sha256Hex(`card:${getClientIp(request)}`);
      const limit = await checkRateLimit(env.WISH_DB, ipHash, maxCardReq, windowSec * 1000);
      if (!limit.allowed) {
        return jsonResponse(
          429,
          { error: 'Too many cards created. Please try again later.' },
          { 'Retry-After': String(limit.retryAfterSec) }
        );
      }

      const id = generateShortId(8);
      const createdAt = Date.now();
      await env.WISH_DB.prepare(
        `INSERT INTO friend_cards (id, to_name, from_name, message, verse_index, character_id, theme, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
      )
        .bind(id, toName, fromName, message, verseIndex, characterId, theme, createdAt)
        .run();

      return jsonResponse(201, {
        id,
        toName,
        fromName,
        message,
        verseIndex,
        characterId,
        theme,
        createdAt,
      });
    }

    // Fetch a shared personal friend postcard: GET /api/cards/:id
    const cardMatch = /^\/api\/cards\/([a-zA-Z0-9_-]{4,24})$/.exec(pathname);
    if (cardMatch) {
      if (request.method !== 'GET') return jsonResponse(405, null);
      const row = await env.WISH_DB.prepare(
        `SELECT id, to_name AS toName, from_name AS fromName, message,
                verse_index AS verseIndex, character_id AS characterId, theme, created_at AS createdAt
         FROM friend_cards
         WHERE id = ?1`
      )
        .bind(cardMatch[1])
        .first();
      if (!row) return jsonResponse(404, { error: 'Card not found' });
      return jsonResponse(200, row);
    }

    // Check live Santa voice hotline availability without consuming any Google API quota: GET /api/santa/status
    if (pathname === '/api/santa/status') {
      if (request.method !== 'GET') return jsonResponse(405, null);

      if ((env.SANTA_VOICE_ENABLED ?? 'true').toLowerCase() === 'false') {
        return jsonResponse(200, { available: false, reason: 'off_duty' });
      }
      if (!env.GEMINI_API_KEY?.trim()) {
        return jsonResponse(200, { available: false, reason: 'not_configured' });
      }

      const ipMax = Math.max(1, Number(env.SANTA_DAILY_IP_MAX ?? 1));
      const globalMax = Math.max(1, Number(env.SANTA_DAILY_GLOBAL_MAX ?? 50));
      const now = Date.now();
      const dayKey = getTaipeiDayKey(now);
      const googleDayKey = `429:${getGoogleQuotaDayKey(now)}`;
      const ipHash = await sha256Hex(`santa:${getClientIp(request)}`);

      const [ipRow, globalRow, upstream429Row] = await Promise.all([
        env.WISH_DB.prepare(
          'SELECT count FROM santa_call_ip_daily WHERE day_key = ?1 AND ip_hash = ?2'
        )
          .bind(dayKey, ipHash)
          .first<{ count: number }>(),
        env.WISH_DB.prepare('SELECT count FROM santa_call_global_daily WHERE day_key = ?1')
          .bind(dayKey)
          .first<{ count: number }>(),
        env.WISH_DB.prepare('SELECT count FROM santa_call_global_daily WHERE day_key = ?1')
          .bind(googleDayKey)
          .first<{ count: number }>(),
      ]);

      if ((upstream429Row?.count ?? 0) > 0) {
        return jsonResponse(200, { available: false, reason: 'upstream_quota' });
      }
      if ((globalRow?.count ?? 0) >= globalMax) {
        return jsonResponse(200, { available: false, reason: 'global_daily_limit' });
      }
      if ((ipRow?.count ?? 0) >= ipMax) {
        return jsonResponse(200, { available: false, reason: 'ip_daily_limit' });
      }
      return jsonResponse(200, { available: true, reason: 'available' });
    }

    // Mint an ephemeral Gemini Live session for Call Out Santa: POST /api/santa/session
    if (pathname === '/api/santa/session') {
      if (request.method !== 'POST') return jsonResponse(405, null);

      // Gate 1: Remote kill-switch
      if ((env.SANTA_VOICE_ENABLED ?? 'true').toLowerCase() === 'false') {
        return jsonResponse(503, { code: 'off_duty', error: SANTA_BUSY_MESSAGE });
      }

      // Gate 2: Origin whitelist (only production domain)
      if (!isOriginAllowed(request, url, env.SANTA_ALLOWED_ORIGINS)) {
        return jsonResponse(403, { code: 'origin_denied', error: 'Forbidden origin' });
      }

      // Ensure Cloudflare Worker Secret is configured before consuming quota
      const apiKey = env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return jsonResponse(503, { code: 'not_configured', error: SANTA_BUSY_MESSAGE });
      }

      const ipMax = Math.max(1, Number(env.SANTA_DAILY_IP_MAX ?? 1));
      const globalMax = Math.max(1, Number(env.SANTA_DAILY_GLOBAL_MAX ?? 50));
      const maxDurationSec = Math.min(90, Math.max(30, Number(env.SANTA_CALL_MAX_SEC ?? 60)));
      const now = Date.now();
      const dayKey = getTaipeiDayKey(now);
      const googleDayKey = `429:${getGoogleQuotaDayKey(now)}`;
      const ipHash = await sha256Hex(`santa:${getClientIp(request)}`);

      // Gate 3 & 4: Per-IP daily limit (1/day), Global daily cap (50/day) & Google 429 cooldown
      const [ipRow, globalRow, upstream429Row] = await Promise.all([
        env.WISH_DB.prepare(
          'SELECT count FROM santa_call_ip_daily WHERE day_key = ?1 AND ip_hash = ?2'
        )
          .bind(dayKey, ipHash)
          .first<{ count: number }>(),
        env.WISH_DB.prepare('SELECT count FROM santa_call_global_daily WHERE day_key = ?1')
          .bind(dayKey)
          .first<{ count: number }>(),
        env.WISH_DB.prepare('SELECT count FROM santa_call_global_daily WHERE day_key = ?1')
          .bind(googleDayKey)
          .first<{ count: number }>(),
      ]);

      if ((upstream429Row?.count ?? 0) > 0) {
        return jsonResponse(429, {
          code: 'upstream_quota',
          error: SANTA_BUSY_MESSAGE,
        });
      }
      if ((ipRow?.count ?? 0) >= ipMax) {
        return jsonResponse(429, {
          code: 'ip_daily_limit',
          error: SANTA_BUSY_MESSAGE,
        });
      }
      if ((globalRow?.count ?? 0) >= globalMax) {
        return jsonResponse(429, {
          code: 'global_daily_limit',
          error: SANTA_BUSY_MESSAGE,
        });
      }

      // Reserve quota atomically before calling Google API
      await env.WISH_DB.batch([
        env.WISH_DB.prepare(
          `INSERT INTO santa_call_ip_daily (day_key, ip_hash, count, updated_at)
           VALUES (?1, ?2, 1, ?3)
           ON CONFLICT(day_key, ip_hash) DO UPDATE SET count = count + 1, updated_at = ?3`
        ).bind(dayKey, ipHash, now),
        env.WISH_DB.prepare(
          `INSERT INTO santa_call_global_daily (day_key, count, updated_at)
           VALUES (?1, 1, ?2)
           ON CONFLICT(day_key) DO UPDATE SET count = count + 1, updated_at = ?2`
        ).bind(dayKey, now),
      ]);

      const rollbackQuota = async () => {
        try {
          await env.WISH_DB.batch([
            env.WISH_DB.prepare(
              `UPDATE santa_call_ip_daily SET count = MAX(0, count - 1) WHERE day_key = ?1 AND ip_hash = ?2`
            ).bind(dayKey, ipHash),
            env.WISH_DB.prepare(
              `UPDATE santa_call_global_daily SET count = MAX(0, count - 1) WHERE day_key = ?1`
            ).bind(dayKey),
          ]);
        } catch {
          // Best-effort rollback
        }
      };

      try {
        // 1. Create locked server-side Gemini Live Interaction (store: false required)
        const createRes = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            model: SANTA_MODEL_ID,
            store: false,
            system_instruction: SANTA_SYSTEM_INSTRUCTION,
            response_modalities: ['audio'],
            generation_config: {
              speech_config: [{ voice: SANTA_VOICE_NAME }],
            },
          }),
        });

        const markUpstream429 = async () => {
          try {
            await env.WISH_DB.prepare(
              `INSERT INTO santa_call_global_daily (day_key, count, updated_at)
               VALUES (?1, 1, ?2)
               ON CONFLICT(day_key) DO UPDATE SET count = count + 1, updated_at = ?2`
            )
              .bind(googleDayKey, Date.now())
              .run();
          } catch {
            // Best-effort marker
          }
        };

        if (!createRes.ok) {
          await rollbackQuota();
          if (createRes.status === 429) await markUpstream429();
          const upstreamStatus = createRes.status === 429 ? 429 : 502;
          return jsonResponse(upstreamStatus, {
            code: upstreamStatus === 429 ? 'upstream_quota' : 'upstream_error',
            error: SANTA_BUSY_MESSAGE,
          });
        }

        const interactionData = (await createRes.json()) as { id?: string };
        const rawId = interactionData.id?.trim() || '';
        const interactionId = rawId.replace(/^interactions\//, '');
        if (!interactionId) {
          await rollbackQuota();
          return jsonResponse(502, { code: 'invalid_interaction', error: SANTA_BUSY_MESSAGE });
        }

        // 2. Mint short-lived interaction-scoped ephemeral auth token (hard server-side deadline!)
        const expireTime = new Date(Date.now() + (maxDurationSec + 35) * 1000).toISOString();
        const tokenRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(interactionId)}/auth_tokens`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify({ expire_time: expireTime }),
          }
        );

        if (!tokenRes.ok) {
          await rollbackQuota();
          if (tokenRes.status === 429) await markUpstream429();
          const upstreamStatus = tokenRes.status === 429 ? 429 : 502;
          return jsonResponse(upstreamStatus, {
            code: upstreamStatus === 429 ? 'upstream_quota' : 'token_error',
            error: SANTA_BUSY_MESSAGE,
          });
        }

        const tokenData = (await tokenRes.json()) as { auth_token?: string; name?: string };
        const rawToken = (tokenData.auth_token || tokenData.name || '').trim();
        if (!rawToken) {
          await rollbackQuota();
          return jsonResponse(502, { code: 'invalid_token', error: SANTA_BUSY_MESSAGE });
        }
        const authToken = rawToken.startsWith('auth_tokens/')
          ? rawToken
          : `auth_tokens/${rawToken}`;

        return jsonResponse(201, {
          interactionId,
          authToken,
          maxDurationSec,
          model: SANTA_MODEL_ID,
          voice: SANTA_VOICE_NAME,
        });
      } catch {
        await rollbackQuota();
        return jsonResponse(502, { code: 'upstream_network_error', error: SANTA_BUSY_MESSAGE });
      }
    }

    // Distill a spoken Santa hotline transcript into a clean Wish Card { author, wish }: POST /api/santa/extract-wish
    if (pathname === '/api/santa/extract-wish') {
      if (request.method !== 'POST') return jsonResponse(405, null);
      if (!isOriginAllowed(request, url, env.SANTA_ALLOWED_ORIGINS)) {
        return jsonResponse(403, { error: 'Forbidden origin' });
      }
      const raw = await readBoundedText(request, MAX_BODY_BYTES);
      if (raw === null) return jsonResponse(413, null);
      let input: Record<string, unknown>;
      try {
        input = JSON.parse(raw) as Record<string, unknown>;
      } catch {
        return jsonResponse(400, null);
      }
      const userTranscript =
        typeof input.userTranscript === 'string' ? input.userTranscript.trim().slice(0, 1500) : '';
      const modelTranscript =
        typeof input.modelTranscript === 'string' ? input.modelTranscript.trim().slice(0, 1500) : '';
      if (!userTranscript) {
        return jsonResponse(200, { hasWish: false, author: '', wish: '' });
      }

      const normalizeCjkSpaces = (text: string) =>
        text
          .replace(/([\u4e00-\u9fff])\s+(?=[\u4e00-\u9fff。，！？、；：])/g, '$1')
          .replace(/([。，！？、；：])\s+(?=[\u4e00-\u9fff])/g, '$1')
          .replace(/\s+/g, ' ')
          .trim();

      const cleanUserTranscript = normalizeCjkSpaces(userTranscript);
      const cleanModelTranscript = normalizeCjkSpaces(modelTranscript);
      const fallbackWish = cleanUserTranscript.slice(0, 200);
      const fallbackExtract = () => {
        const nameMatch =
          /(?:我是|我叫|叫我)\s*([A-Za-z0-9_\u4e00-\u9fff]{1,16})/i.exec(cleanUserTranscript) ||
          /(?:my name is|i am|i'm|this is)\s+([A-Za-z][A-Za-z0-9_-]{0,18})/i.exec(cleanUserTranscript);
        const author = nameMatch?.[1]?.trim().slice(0, 24) || '';
        const cleanedWish = cleanUserTranscript
          .replace(/^(?:哈囉|嗨|你好|聖誕老公公|聖誕老人|hi|hello|hey)(?:\s*santa)?[\s,，。！!]*/gi, '')
          .replace(/^(?:我是|我叫|叫我)[A-Za-z0-9_\u4e00-\u9fff]{1,16}[\s,，。！!]*(?:然後|那|嗯|就是)?[\s,，。！!]*/i, '')
          .replace(/^(?:my name is|i am|i'm|this is)\s+[A-Za-z][A-Za-z0-9_-]{0,18}[\s,，.!and]*/i, '')
          .trim()
          .slice(0, 200);
        return {
          hasWish: true,
          author,
          wish: cleanedWish || fallbackWish,
        };
      };

      const apiKey = env.GEMINI_API_KEY?.trim();
      if (!apiKey) {
        return jsonResponse(200, fallbackExtract());
      }

      const extractIpHash = await sha256Hex(`santa-extract:${getClientIp(request)}`);
      const extractLimit = await checkRateLimit(env.WISH_DB, extractIpHash, 10, 600_000);
      if (!extractLimit.allowed) {
        return jsonResponse(200, fallbackExtract());
      }

      try {
        const prompt = `Extract the caller's Christmas wish from this short phone call with Santa Claus.
Return ONLY valid JSON with keys:
- "hasWish": boolean (true if the caller shared any Christmas wish, hope, prayer, or holiday message; false only if they only said hello/noise with zero wish)
- "author": string (caller's name or nickname if mentioned by the caller or Santa, max 24 chars, or "" if not mentioned)
- "wish": string (a warm, faithful written version of the caller's wish in the EXACT language the caller spoke—Traditional Chinese if Chinese, English if English—cleaning up filler words or minor speech-to-text typos without inventing new facts, max 200 chars)

Caller transcript:
${cleanUserTranscript}

Santa transcript (for name/context only):
${cleanModelTranscript}`;

        const flashRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${SANTA_EXTRACT_MODEL_ID}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: prompt }] }],
              generationConfig: {
                responseMimeType: 'application/json',
                temperature: 0.2,
              },
            }),
          }
        );

        if (!flashRes.ok) {
          return jsonResponse(200, fallbackExtract());
        }

        const data = (await flashRes.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
        const rawJson = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        const parsed = JSON.parse(rawJson) as {
          hasWish?: boolean;
          author?: unknown;
          wish?: unknown;
        };
        const author = typeof parsed.author === 'string' ? parsed.author.trim().slice(0, 24) : '';
        const wish =
          typeof parsed.wish === 'string'
            ? normalizeCjkSpaces(parsed.wish).slice(0, 200)
            : '';
        return jsonResponse(200, {
          hasWish: Boolean(parsed.hasWish && wish),
          author,
          wish: wish || fallbackWish,
        });
      } catch {
        return jsonResponse(200, fallbackExtract());
      }
    }

    if (pathname.startsWith('/api/')) {
      return jsonResponse(404, null);
    }

    // Dynamic Open Graph tags on "/" for LINE, Facebook, iMessage & Twitter link previews
    if (
      env.ASSETS &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      (pathname === '/' || pathname === '/index.html')
    ) {
      // Server-side handoff for mobile LINE in-app browsers opened without ?openExternalBrowser=1
      // (strictly skips LINE's OG link-preview bots like Line-Poker / Linespider / facebookexternalhit!)
      const ua = request.headers.get('user-agent') || '';
      if (
        request.method === 'GET' &&
        !url.searchParams.has('openExternalBrowser') &&
        /\bLine\/\d/i.test(ua) &&
        /Mobile|iPhone|iPad|Android/i.test(ua)
      ) {
        const target = new URL(url.toString());
        target.searchParams.set('openExternalBrowser', '1');
        return new Response(null, {
          status: 302,
          headers: {
            Location: target.toString(),
            'Cache-Control': 'no-store',
          },
        });
      }

      const assetRes = await env.ASSETS.fetch(new Request(new URL('/', url.origin), { method: 'GET' }));
      if (!assetRes.ok) return assetRes;

      const cardId = url.searchParams.get('card')?.trim() || '';
      let title = '✦ The Christmas Wishing Tree · Star of Bethlehem';
      let description =
        'Tap to unfold your interactive 3D pop-up Christmas card under the Star of Bethlehem.';
      let ogUrl = `${url.origin}/?openExternalBrowser=1`;

      if (/^[a-zA-Z0-9_-]{4,24}$/.test(cardId)) {
        try {
          const cardRow = await env.WISH_DB.prepare(
            `SELECT to_name AS toName, from_name AS fromName, message
             FROM friend_cards
             WHERE id = ?1`
          )
            .bind(cardId)
            .first<{ toName: string; fromName: string; message: string }>();
          if (cardRow) {
            const cleanMsg = cardRow.message.replace(/\s+/g, ' ').trim();
            const snippet = cleanMsg.length > 84 ? `${cleanMsg.slice(0, 83)}…` : cleanMsg;
            title = `✦ Christmas Card for ${cardRow.toName} · From ${cardRow.fromName}`;
            description = `“${snippet}” — Tap to unfold your 3D pop-up Christmas card!`;
            ogUrl = `${url.origin}/?card=${encodeURIComponent(cardId)}&openExternalBrowser=1`;
          }
        } catch {
          // Fall back gracefully to default holiday OG tags if D1 lookup fails
        }
      }

      const html = await assetRes.text();
      const rewritten = rewriteHtmlWithOg(html, {
        title,
        description,
        url: ogUrl,
        image: `${url.origin}/og-cover.jpg?v=3`,
      });

      const headers = new Headers(assetRes.headers);
      headers.set('Content-Type', 'text/html; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.delete('Content-Length');
      headers.delete('ETag');

      return new Response(request.method === 'HEAD' ? null : rewritten, {
        status: 200,
        headers,
      });
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('Not found', { status: 404 });
  },
};
