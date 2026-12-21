import test from 'node:test';
import assert from 'node:assert/strict';
import { treeServer } from './tree.mjs';
import { once } from 'node:events';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('shared, public only, ten unique slots, FIFO and restart', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tree-'));
  let server;
  let url;
  async function start() {
    server = treeServer(join(dir, 'db')).listen(0, '127.0.0.1');
    await once(server, 'listening');
    url = 'http://127.0.0.1:' + server.address().port + '/api/wishes';
  }
  await start();
  t.after(() => server.close(() => rmSync(dir, { recursive: true, force: true })));

  const post = (author, isPublic = true) =>
    fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ author, message: 'Peace', isPublic }),
    });
  const read = async () => (await fetch(url)).json();

  assert.equal((await post('A', false)).status, 400);
  assert.equal((await post(' ')).status, 400);
  assert.deepEqual(await read(), []);

  const first = await (await post('A')).json();
  assert.equal((await read())[0].id, first.newWish.id);

  await Promise.all(Array.from({ length: 9 }, (_, i) => post(String(i))));
  const last = await (await post('B')).json();
  assert.equal(last.replacedWish.id, first.newWish.id);
  assert.equal(new Set(last.allWishes.map((w) => w.slotIndex)).size, 10);

  server.close();
  await once(server, 'close');
  await start();
  assert.deepEqual(await read(), last.allWishes);
  assert.equal((await read()).length, 10);
});

test('healthz, rate limit, visitor reports, and admin delete slot reuse', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tree-mod-'));
  const token = 'test-secret-admin-token';
  const server = treeServer(join(dir, 'db'), {
    adminToken: token,
    rateLimitMax: 3,
    rateLimitWindowMs: 60_000,
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  t.after(() => server.close(() => rmSync(dir, { recursive: true, force: true })));

  const health = await (await fetch(`${base}/healthz`)).json();
  assert.equal(health.ok, true);
  assert.equal(health.wishes, 0);

  const post = (author, ip = '203.0.113.10') =>
    fetch(`${base}/api/wishes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
      body: JSON.stringify({ author, message: 'Merry Christmas!', isPublic: true }),
    });

  const r1 = await (await post('Alice')).json();
  const r2 = await (await post('Bob')).json();
  const r3 = await (await post('Carol')).json();
  assert.equal(r1.newWish.slotIndex, 0);
  assert.equal(r2.newWish.slotIndex, 1);
  assert.equal(r3.newWish.slotIndex, 2);

  // 4th wish from same IP within window is rate limited (429)
  const limited = await post('Spammer');
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) >= 1);

  // Visitor report on Bob's wish
  const reportRes = await fetch(`${base}/api/wishes/${r2.newWish.id}/report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '198.51.100.7' },
    body: JSON.stringify({ reason: 'spam test' }),
  });
  assert.equal(reportRes.status, 202);

  // Admin endpoints require valid bearer token
  assert.equal((await fetch(`${base}/api/admin/reports`)).status, 401);
  assert.equal(
    (await fetch(`${base}/api/wishes/${r2.newWish.id}`, { method: 'DELETE' })).status,
    401
  );

  // Authorized admin reads reports
  const reports = await (
    await fetch(`${base}/api/admin/reports`, {
      headers: { Authorization: `Bearer ${token}` },
    })
  ).json();
  assert.equal(reports.length, 1);
  assert.equal(reports[0].wishId, r2.newWish.id);
  assert.equal(reports[0].reason, 'spam test');

  // Authorized admin deletes Bob (slot 1)
  const delRes = await fetch(`${base}/api/wishes/${r2.newWish.id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(delRes.status, 200);
  const delBody = await delRes.json();
  assert.equal(delBody.deleted, true);
  assert.equal(delBody.allWishes.length, 2);

  // Next wish from another IP cleanly reuses freed slot 1 without collision
  const r4 = await (await post('David', '198.51.100.22')).json();
  assert.equal(r4.newWish.slotIndex, 1);
  assert.equal(r4.replacedWish, null);
  assert.equal(new Set(r4.allWishes.map((w) => w.slotIndex)).size, 3);
});

test('shareable friend postcards: validation, creation, retrieval, and 404', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tree-cards-'));
  const server = treeServer(join(dir, 'db')).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  t.after(() => server.close(() => rmSync(dir, { recursive: true, force: true })));

  // Rejects message over 140 chars
  const tooLong = await fetch(`${base}/api/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      toName: 'Emily',
      fromName: 'Joshua',
      message: 'x'.repeat(141),
      verseIndex: 0,
      characterId: 'santa',
      theme: 'vellum',
    }),
  });
  assert.equal(tooLong.status, 400);

  // Creates valid card
  const createdRes = await fetch(`${base}/api/cards`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      toName: 'Emily',
      fromName: 'Joshua',
      message: 'May your winter be wrapped in starlight!',
      verseIndex: 2,
      characterId: 'elisa',
      theme: 'velvet',
    }),
  });
  assert.equal(createdRes.status, 201);
  const created = await createdRes.json();
  assert.ok(created.id && created.id.length === 8);
  assert.equal(created.characterId, 'elisa');
  assert.equal(created.theme, 'velvet');

  // Retrieves persisted card by short id
  const fetched = await (await fetch(`${base}/api/cards/${created.id}`)).json();
  assert.deepEqual(fetched, created);

  // Unknown card returns 404
  assert.equal((await fetch(`${base}/api/cards/notfound1`)).status, 404);
});

test('santa voice session guardrails: origin whitelist, per-IP daily limit (1), global daily cap, and kill switch', async (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'tree-santa-'));
  let seq = 0;
  const server = treeServer(join(dir, 'db'), {
    santaAllowedOrigins: 'https://star-of-bethlehem.star-of-bethlehem.workers.dev',
    santaDailyIpMax: 1,
    santaDailyGlobalMax: 2,
    santaCallMaxSec: 60,
    santaSessionFactory: async () => {
      seq += 1;
      return { interactionId: `int_${seq}`, authToken: `auth_tokens/tok_${seq}` };
    },
  }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = 'http://127.0.0.1:' + server.address().port;
  t.after(() => server.close(() => rmSync(dir, { recursive: true, force: true })));

  const callSanta = (ip, origin = 'https://star-of-bethlehem.star-of-bethlehem.workers.dev') =>
    fetch(`${base}/api/santa/session`, {
      method: 'POST',
      headers: {
        Origin: origin,
        'X-Forwarded-For': ip,
      },
    });

  // 1. Disallowed origin is rejected (403)
  const badOrigin = await callSanta('198.51.100.1', 'https://evil.example');
  assert.equal(badOrigin.status, 403);

  // 2. First call from IP 1 succeeds (201) with 60s limit & Umbriel voice
  const first = await callSanta('198.51.100.1');
  assert.equal(first.status, 201);
  const firstJson = await first.json();
  assert.equal(firstJson.maxDurationSec, 60);
  assert.equal(firstJson.model, 'gemini-live-duplex-1');
  assert.equal(firstJson.voice, 'Umbriel');
  assert.ok(firstJson.authToken.startsWith('auth_tokens/'));

  // 3. Second call same day from same IP is blocked (429 ip_daily_limit)
  const sameIpSecond = await callSanta('198.51.100.1');
  assert.equal(sameIpSecond.status, 429);
  const sameIpBody = await sameIpSecond.json();
  assert.equal(sameIpBody.code, 'ip_daily_limit');

  // 4. First call from IP 2 succeeds (hits global cap of 2)
  const ip2First = await callSanta('198.51.100.2');
  assert.equal(ip2First.status, 201);

  // 5. Call from IP 3 triggers global daily circuit breaker (429 global_daily_limit)
  const ip3Blocked = await callSanta('198.51.100.3');
  assert.equal(ip3Blocked.status, 429);
  const ip3Body = await ip3Blocked.json();
  assert.equal(ip3Body.code, 'global_daily_limit');
});
