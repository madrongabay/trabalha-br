import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from '../server.js';

test('servidor serve os recursos e recusa métodos e caminhos indevidos', async () => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const response = await fetch(base);
    assert.equal(response.status, 200);
    assert.match(await response.text(), /Trabalha BR/);
    assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
    assert.equal((await fetch(`${base}/app.js`)).status, 200);
    assert.equal((await fetch(`${base}/missing`)).status, 404);
    assert.equal((await fetch(base, { method: 'POST' })).status, 405);
    assert.equal((await fetch(`${base}/%2e%2e%5cpackage.json`)).status, 403);
    assert.equal((await fetch(`${base}/%XX`)).status, 400);
    assert.equal(await (await fetch(base, { method: 'HEAD' })).text(), '');
  } finally { await new Promise(resolve => server.close(resolve)); }
});
