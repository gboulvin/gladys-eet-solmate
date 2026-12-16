import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSolMateClient, hashPassword, SolMateError } from '../src/solmate.js';

// Minimal in-memory WebSocket: `script(route, data, uri)` answers each request.
function fakeSocketClass(script, log) {
  return class FakeSocket {
    constructor(uri) {
      this.uri = uri;
      this.listeners = {};
      setImmediate(() => this.emit('open', {}));
    }
    addEventListener(type, fn) {
      (this.listeners[type] ??= []).push(fn);
    }
    emit(type, event) {
      for (const fn of this.listeners[type] ?? []) fn(event);
    }
    send(raw) {
      const { route, id, data } = JSON.parse(raw);
      log.push({ uri: this.uri, route, data });
      const answer = script(route, data, this.uri);
      setImmediate(() => this.emit('message', { data: JSON.stringify({ id, ...answer }) }));
    }
    close() {}
  };
}

test('hashPassword matches the cloud format (base64 of SHA-256 + newline)', () => {
  assert.equal(hashPassword('a'), 'ypeBEsobvcr6wjGzmiPcTaeG7/gUfE5yuYB3ha/uSLs=\n');
});

test('login, authenticate then read, caching the signature', async () => {
  const log = [];
  const WebSocketImpl = fakeSocketClass((route) => {
    if (route === 'login') return { data: { success: true, signature: 'SIG' } };
    if (route === 'authenticate') return { data: { redirect: null } };
    if (route === 'live_values') return { data: { battery_state: 55 } };
    if (route === 'get_user_settings') return { data: { user_maximum_injection: 400 } };
    return { data: { online: true } };
  }, log);
  const client = createSolMateClient({ serialNum: 'S1', password: 'pw', WebSocketImpl });
  const status = await client.getStatus();
  assert.deepEqual(status, {
    live: { battery_state: 55 },
    settings: { user_maximum_injection: 400 },
    online: true,
  });
  assert.equal(log[0].data.serial_num, 'S1');
  assert.equal(log[1].data.signature, 'SIG');
  await client.getStatus();
  assert.equal(log.filter((entry) => entry.route === 'login').length, 1);
});

test('the cloud redirection is followed', async () => {
  const log = [];
  const WebSocketImpl = fakeSocketClass((route, data, uri) => {
    if (route === 'login') return { data: { success: true, signature: 'SIG' } };
    if (route === 'authenticate') {
      return { data: { redirect: uri === 'wss://other:1' ? null : 'wss://other:1' } };
    }
    return { data: {} };
  }, log);
  const client = createSolMateClient({ serialNum: 'S1', password: 'pw', WebSocketImpl });
  await client.setMaxInjection(200);
  const last = log.at(-1);
  assert.equal(last.uri, 'wss://other:1');
  assert.deepEqual([last.route, last.data], ['set_user_maximum_injection', { injection: 200 }]);
});

test('a refused login and a cloud error are SolMateError, and the signature is dropped', async () => {
  let refuse = true;
  const log = [];
  const WebSocketImpl = fakeSocketClass((route) => {
    if (route === 'login') {
      return refuse ? { data: { success: false } } : { data: { success: true, signature: 'S' } };
    }
    if (route === 'authenticate') return { data: {} };
    return { error: 'boom' };
  }, log);
  const client = createSolMateClient({ serialNum: 'S1', password: 'pw', WebSocketImpl });
  await assert.rejects(client.testConnection(), SolMateError);
  refuse = false;
  await assert.rejects(client.setMinBattery(10), /boom/);
});
