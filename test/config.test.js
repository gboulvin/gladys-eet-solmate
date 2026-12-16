import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, hasCredentials, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults for an empty config', () => {
  const config = normalizeConfig();
  assert.equal(config.poll_frequency, DEFAULT_CONFIG.poll_frequency);
  assert.equal(config.low_battery_threshold, DEFAULT_CONFIG.low_battery_threshold);
  assert.equal(config.serial_num, '');
  assert.equal(hasCredentials(config), false);
});

test('normalizeConfig coerces numeric strings and trims the serial number', () => {
  const config = normalizeConfig({
    serial_num: ' S-1234 ',
    password: 'secret',
    poll_frequency: '600',
    low_battery_threshold: '15',
  });
  assert.equal(config.serial_num, 'S-1234');
  assert.equal(config.poll_frequency, 600);
  assert.equal(config.low_battery_threshold, 15);
  assert.equal(hasCredentials(config), true);
});
