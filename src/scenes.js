// -----------------------------------------------------------------------------
// Scene actions (manifest `scene_actions`), keyed by the same `key`.
// `fields` arrive RESOLVED; resolve an object of the declared scalar `outputs`.
// Throwing fails THIS action only (the scene continues): the cloud's refusal
// reaches the scene log. Never fire a scene event from here (loop risk).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { getClient, refreshStatus } from './devices/solmate.js';

const logger = createLogger({ name: 'scenes' });

const MAX_POWER_W = 800;

function integer(value, min, max, name) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return number;
}

export const SCENE_ACTIONS = {
  async refresh(gladys, { config }) {
    logger.info('Scene action refresh');
    const status = await refreshStatus(gladys, config);
    return { battery: status.battery ?? 0, online: status.online };
  },

  async set_max_injection(gladys, { fields, config }) {
    const watts = integer(fields.power, 0, MAX_POWER_W, 'power');
    logger.info(`Scene action set_max_injection <- ${watts} W`);
    await getClient(config).setMaxInjection(watts);
    return { power: watts };
  },

  async set_min_battery(gladys, { fields, config }) {
    const percent = integer(fields.percentage, 0, 100, 'percentage');
    logger.info(`Scene action set_min_battery <- ${percent} %`);
    await getClient(config).setMinBattery(percent);
    return { percentage: percent };
  },

  async boost_injection(gladys, { fields, config }) {
    const minutes = integer(fields.duration, 0, 1440, 'duration');
    const watts = integer(fields.power, 0, MAX_POWER_W, 'power');
    logger.info(`Scene action boost_injection <- ${watts} W for ${minutes} min`);
    await getClient(config).setBoost(minutes * 60, watts);
    return { active: minutes > 0 };
  },
};
