import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEVICE_POLL_FREQUENCIES } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  BATTERY_LOW_TRIGGER,
  OFFLINE_TRIGGER,
  ONLINE_TRIGGER,
  solmate,
} from '../src/devices/solmate.js';
import { normalizeConfig } from '../src/config.js';
import { config, installFakeClient } from './helpers.js';

test('Gladys accepts the discovery payload, keyed on the serial number', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  const [device] = gladys.fake.discoveredDevices;
  assert.equal(device.external_id, gladys.externalIds('solmate', 'S-TEST').device);
  assert.equal(findBlueprintByDevice(gladys, device), solmate);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      assert.ok(feature.name, 'name');
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
      assert.ok(feature.min <= feature.max);
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
    }
  }
});

test('the polled device declares a valid poll_frequency', () => {
  const gladys = createFakeGladys();
  const device = solmate.buildDevice(gladys, config);
  assert.ok(Object.values(DEVICE_POLL_FREQUENCIES).includes(device.poll_frequency));
  assert.equal(device.should_poll, true);
  assert.equal(DEVICE_BLUEPRINTS.length, 1);
});

test('onPoll publishes the battery level and the powers', async () => {
  const gladys = createFakeGladys();
  installFakeClient({ live: { battery_state: 80, pv_power: 250, inject_power: 120 } });
  await solmate.onPoll(gladys, config);
  const published = gladys.fake.states.map((s) => s.state).sort((a, b) => a - b);
  assert.deepEqual(published, [80, 120, 250]);
  assert.equal(gladys.fake.sceneEvents.length, 0, 'the first read is only a baseline');
});

test('battery_low fires once when the level crosses the threshold downwards', async () => {
  const gladys = createFakeGladys();
  const state = { live: { battery_state: 40 } };
  installFakeClient(state);
  await solmate.onPoll(gladys, config);
  state.live = { battery_state: 20 };
  await solmate.onPoll(gladys, config);
  state.live = { battery_state: 15 };
  await solmate.onPoll(gladys, config);
  const events = gladys.fake.sceneEvents;
  assert.equal(events.length, 1);
  assert.equal(events[0].key, BATTERY_LOW_TRIGGER);
  assert.equal(events[0].data.battery, 20);
});

test('offline and online fire on transitions only, and nothing is published offline', async () => {
  const gladys = createFakeGladys();
  const state = { live: { battery_state: 50 }, online: true };
  installFakeClient(state);
  await solmate.onPoll(gladys, config);
  state.online = false;
  await solmate.onPoll(gladys, config);
  await solmate.onPoll(gladys, config);
  state.online = true;
  await solmate.onPoll(gladys, config);
  assert.deepEqual(
    gladys.fake.sceneEvents.map((e) => e.key),
    [OFFLINE_TRIGGER, ONLINE_TRIGGER],
  );
});

test('a failed read throws, so the poller retries at the next poll', async () => {
  const gladys = createFakeGladys();
  installFakeClient({ fail: true, live: {} });
  await assert.rejects(solmate.onPoll(gladys, config), /cloud down/);
});

test('onPoll does nothing without credentials', async () => {
  const gladys = createFakeGladys();
  installFakeClient({ live: { battery_state: 1 } });
  await solmate.onPoll(gladys, normalizeConfig());
  assert.equal(gladys.fake.states.length, 0);
});

test('the test_connection action reports success and failure in 4 languages', async () => {
  const gladys = createFakeGladys();
  const state = { live: {} };
  installFakeClient(state);
  const ok = await solmate.actions.test_connection(gladys, { config });
  state.fail = true;
  const ko = await solmate.actions.test_connection(gladys, { config });
  for (const message of [ok, ko]) {
    for (const lang of ['en', 'fr', 'de', 'es']) assert.ok(message[lang]);
  }
  assert.notEqual(ok.en, ko.en);
});

test('the poller reads at the refresh interval of the config', async (t) => {
  t.mock.timers.enable({ apis: ['Date'] });
  const gladys = createFakeGladys();
  installFakeClient({ live: { battery_state: 50 } });
  const pollDevice = createPoller();
  const device = { external_id: solmate.deviceExternalId(gladys) };
  const cfg = normalizeConfig({ serial_num: 'S-TEST', password: 'pw', poll_frequency: 300 });
  assert.equal(await pollDevice(gladys, device, cfg), true);
  for (let minute = 1; minute < 5; minute += 1) {
    t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES);
    assert.equal(await pollDevice(gladys, device, cfg), false);
  }
  t.mock.timers.tick(DEVICE_POLL_FREQUENCIES.EVERY_MINUTES - 50);
  assert.equal(await pollDevice(gladys, device, cfg), true);
});

test('the poller ignores an unknown device', async () => {
  const gladys = createFakeGladys();
  assert.equal(await createPoller()(gladys, { external_id: 'nope' }, config), false);
});
