import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { solmate } from '../src/devices/solmate.js';
import { config, installFakeClient } from './helpers.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const declared = (key) => manifest.scene_actions.find((a) => a.key === key);
const assertOutputsDeclared = (key, outputs) => {
  const keys = declared(key).outputs.map((o) => o.key);
  for (const name of Object.keys(outputs)) assert.ok(keys.includes(name), `${key}.${name}`);
};

test('set_max_injection sends the power to the SolMate', async () => {
  const calls = installFakeClient({ live: {} });
  const out = await SCENE_ACTIONS.set_max_injection(createFakeGladys(), {
    fields: { power: 300 },
    config,
  });
  assert.deepEqual(calls, [['max', 300]]);
  assertOutputsDeclared('set_max_injection', out);
});

test('set_min_battery sends the level to the SolMate', async () => {
  const calls = installFakeClient({ live: {} });
  const out = await SCENE_ACTIONS.set_min_battery(createFakeGladys(), {
    fields: { percentage: 25 },
    config,
  });
  assert.deepEqual(calls, [['minbat', 25]]);
  assertOutputsDeclared('set_min_battery', out);
});

test('boost_injection converts minutes to seconds, 0 stops the boost', async () => {
  const calls = installFakeClient({ live: {} });
  const gladys = createFakeGladys();
  const on = await SCENE_ACTIONS.boost_injection(gladys, {
    fields: { duration: 10, power: 500 },
    config,
  });
  const off = await SCENE_ACTIONS.boost_injection(gladys, {
    fields: { duration: 0, power: 500 },
    config,
  });
  assert.deepEqual(calls, [
    ['boost', 600, 500],
    ['boost', 0, 500],
  ]);
  assert.equal(on.active, true);
  assert.equal(off.active, false);
  assertOutputsDeclared('boost_injection', on);
});

test('out-of-range values are refused before reaching the cloud', async () => {
  const calls = installFakeClient({ live: {} });
  const gladys = createFakeGladys();
  await assert.rejects(
    SCENE_ACTIONS.set_max_injection(gladys, { fields: { power: 5000 }, config }),
    /power/,
  );
  await assert.rejects(
    SCENE_ACTIONS.set_min_battery(gladys, { fields: { percentage: -1 }, config }),
    /percentage/,
  );
  assert.deepEqual(calls, []);
});

test('refresh reads the SolMate and returns the declared outputs', async () => {
  installFakeClient({ live: { battery_state: 64 }, online: true });
  const gladys = createFakeGladys();
  const out = await SCENE_ACTIONS.refresh(gladys, { config });
  assert.deepEqual(out, { battery: 64, online: true });
  assertOutputsDeclared('refresh', out);
  assert.ok(gladys.fake.states.length > 0);
});

test('the fired trigger data only carries declared keys', async () => {
  const gladys = createFakeGladys();
  const state = { live: { battery_state: 50 }, online: true };
  installFakeClient(state);
  await solmate.onPoll(gladys, config);
  state.live = { battery_state: 10 };
  await solmate.onPoll(gladys, config);
  state.online = false;
  await solmate.onPoll(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 2);
  for (const { key, data } of gladys.fake.sceneEvents) {
    const trigger = manifest.scene_triggers.find((t) => t.key === key);
    const keys = [...trigger.fields, ...(trigger.variables ?? [])].map((f) => f.key);
    for (const name of Object.keys(data)) assert.ok(keys.includes(name), `${key}.${name}`);
    assert.equal(data.device, solmate.deviceExternalId(gladys));
  }
});
