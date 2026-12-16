import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { normalizeConfig } from '../src/config.js';
import { STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { config, installFakeClient } from './helpers.js';

const widget = WIDGETS[STATUS_WIDGET];
const getContent = (gladys, cfg = config) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config: cfg });

test('the content is valid before any read, and unconfigured', async () => {
  installFakeClient({ live: {} });
  const gladys = createFakeGladys();
  assert.deepEqual(validateWidgetContent(await getContent(gladys, normalizeConfig())), []);
});

test('the content is valid after a read and shows the settings', async () => {
  installFakeClient({
    live: { battery_state: 70 },
    settings: { user_maximum_injection: 600, user_minimum_battery_percentage: 10 },
  });
  const gladys = createFakeGladys();
  await widget.action(gladys, { actionKey: 'refresh', params: {}, settings: {}, config });
  const content = await getContent(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  const status = content.components.find((c) => c.type === 'status');
  assert.ok(status.items.some((item) => item.value === '600 W'));
});

test('the live tiles reference features the integration publishes', async () => {
  installFakeClient({ live: {} });
  const gladys = createFakeGladys();
  const ids = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(gladys)).components.filter((c) => c.device_feature);
  assert.equal(tiles.length, 3);
  for (const tile of tiles) assert.ok(ids.has(tile.device_feature));
});

test('the refresh button answers a short toast, an unknown action fails', async () => {
  installFakeClient({ live: { battery_state: 1 } });
  const gladys = createFakeGladys();
  const message = await widget.action(gladys, {
    actionKey: 'refresh',
    params: {},
    settings: {},
    config,
  });
  assert.ok(message.en && message.en.length <= 200);
  await assert.rejects(
    widget.action(gladys, { actionKey: 'x', params: {}, settings: {}, config }),
    /Unknown widget action/,
  );
});

test('refreshWidgets nudges every widget', () => {
  const gladys = createFakeGladys();
  refreshWidgets(gladys);
  assert.deepEqual(gladys.fake.widgetRefreshes, Object.keys(WIDGETS));
});
