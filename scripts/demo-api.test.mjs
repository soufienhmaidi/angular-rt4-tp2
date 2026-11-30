import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { startDemoApi } from './demo-api.mjs';
let server;
let base;
let token;
before(async () => {
  server = startDemoApi(0);
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => new Promise((resolve) => server.close(resolve)));
test('API locale : liste et détail', async () => {
  const list = await fetch(base + '/personnes');
  assert.equal(list.status, 200);
  assert.equal((await list.json()).length, 3);
  const detail = await fetch(base + '/personnes/1');
  assert.equal((await detail.json()).firstname, 'Inès');
});
test('API locale : suppression anonyme refusée sans perte du CV', async () => {
  assert.equal((await fetch(base + '/personnes/1', { method: 'DELETE' })).status, 401);
  assert.equal((await fetch(base + '/personnes/1')).status, 200);
});
test('API locale : mauvais identifiants refusés', async () => {
  const response = await fetch(base + '/Users/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'equipe@cvtech.test', password: 'bad' }),
  });
  assert.equal(response.status, 401);
});
test('API locale : login et jeton au format LoopBack', async () => {
  const response = await fetch(base + '/Users/login?include=user', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'equipe@cvtech.test', password: 'demo1234' }),
  });
  assert.equal(response.status, 200);
  const session = await response.json();
  token = session.id;
  assert.equal(typeof token, 'string');
  assert.equal(session.ttl, 3600);
  assert.ok(Number.isFinite(Date.parse(session.created)));
});
test('API locale : DELETE authentifié retire réellement le CV', async () => {
  assert.equal(
    (await fetch(base + '/personnes/1', { method: 'DELETE', headers: { Authorization: token } }))
      .status,
    204,
  );
  assert.equal((await fetch(base + '/personnes/1')).status, 404);
  assert.equal((await (await fetch(base + '/personnes')).json()).length, 2);
});
