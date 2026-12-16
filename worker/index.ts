/// <reference types="@cloudflare/workers-types" />

export interface Env {
  WISH_DB: D1Database;
  ASSETS?: Fetcher;
  ADMIN_TOKEN?: string;
  RATE_LIMIT_MAX?: string;
  RATE_LIMIT_WINDOW_SEC?: string;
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

    if (pathname.startsWith('/api/')) {
      return jsonResponse(404, null);
    }

    // Dynamic Open Graph tags on "/" for LINE, Facebook, iMessage & Twitter link previews
    if (
      env.ASSETS &&
      (request.method === 'GET' || request.method === 'HEAD') &&
      (pathname === '/' || pathname === '/index.html')
    ) {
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
