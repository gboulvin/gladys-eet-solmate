// -----------------------------------------------------------------------------
// Device type: EET SOLMATE (balcony solar battery), reached through the cloud.
//
// One device per SolMate, identified by its serial number (never a label).
// Gladys polls it once a minute at most; each read publishes the battery level
// and the PV / injection powers, and fires the scene triggers on transitions:
//   - `battery_low`      : the level crossed the configured threshold downwards;
//   - `solmate_offline`  : the SolMate lost its connection to the cloud;
//   - `solmate_online`   : it is back.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_FEATURE_UNITS,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { hasCredentials } from '../config.js';
import { createSolMateClient } from '../solmate.js';

const DEVICE_TYPE = 'solmate';

const logger = createLogger({ name: DEVICE_TYPE });

export const BATTERY_LOW_TRIGGER = 'battery_low';
export const OFFLINE_TRIGGER = 'solmate_offline';
export const ONLINE_TRIGGER = 'solmate_online';

const FEATURE = { BATTERY: 'battery-level', PV_POWER: 'pv-power', INJECT_POWER: 'inject-power' };

const POWER_HEARTBEAT_MS = 30 * 60 * 1000;

// Serial number the device is currently published with (set by the config).
let serialNum = 'unconfigured';

// Last known status, shared with the widget and the scene actions.
let lastStatus = null;

// Client cache, rebuilt when the credentials change. Replaceable in the tests.
let clientFactory = createSolMateClient;
let client = null;
let clientKey = '';

export function setClientFactory(factory) {
  clientFactory = factory;
  client = null;
  clientKey = '';
}

export function resetState() {
  lastStatus = null;
  client = null;
  clientKey = '';
}

export function getLastStatus() {
  return lastStatus;
}

/** Client for the configured SolMate; throws when the credentials are missing. */
export function getClient(config) {
  if (!hasCredentials(config)) {
    throw new Error('Serial number and password are not configured');
  }
  const key = `${config.serial_num}\u0000${config.password}`;
  if (!client || key !== clientKey) {
    client = clientFactory({ serialNum: config.serial_num, password: config.password });
    clientKey = key;
  }
  return client;
}

const numberOrNull = (value) =>
  Number.isFinite(Number(value)) && value !== null ? Number(value) : null;

/**
 * Read the SolMate, publish the states and fire the triggers on transitions.
 * Resolves the new status.
 */
export async function refreshStatus(gladys, config) {
  const { live, settings, online } = await getClient(config).getStatus();
  serialNum = config.serial_num;
  const ids = gladys.externalIds(DEVICE_TYPE, serialNum);
  const previous = lastStatus;
  const status = {
    online,
    battery: numberOrNull(live.battery_state),
    pvPower: numberOrNull(live.pv_power),
    injectPower: numberOrNull(live.inject_power),
    maxInjection: numberOrNull(settings.user_maximum_injection),
    minInjection: numberOrNull(settings.user_minimum_injection),
    minBattery: numberOrNull(settings.user_minimum_battery_percentage),
    updatedAt: new Date().toISOString(),
  };
  lastStatus = status;

  const states = [
    [FEATURE.BATTERY, status.battery],
    [FEATURE.PV_POWER, status.pvPower],
    [FEATURE.INJECT_POWER, status.injectPower],
  ]
    .filter(([, value]) => value !== null)
    .map(([feature, value]) => ({
      device_feature_external_id: ids.feature(feature),
      state: value,
    }));
  if (online && states.length > 0) {
    await gladys.publishChangedStates(states, { heartbeat: POWER_HEARTBEAT_MS });
  }

  // Events on TRANSITIONS only (300 events/minute limit, and a scene must run
  // once per episode); the first read after a start only sets the baseline.
  if (previous && previous.online !== online) {
    await gladys.publishSceneEvent(online ? ONLINE_TRIGGER : OFFLINE_TRIGGER, {
      device: ids.device,
    });
  }
  const threshold = config.low_battery_threshold;
  if (
    online &&
    previous?.battery > threshold &&
    status.battery !== null &&
    status.battery <= threshold
  ) {
    await gladys.publishSceneEvent(BATTERY_LOW_TRIGGER, {
      device: ids.device,
      battery: status.battery,
    });
  }
  logger.info(`Read: online=${online} battery=${status.battery}% pv=${status.pvPower} W`);
  return status;
}

export const solmate = {
  key: DEVICE_TYPE,

  sceneTriggers: [BATTERY_LOW_TRIGGER, OFFLINE_TRIGGER, ONLINE_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, serialNum).device;
  },

  buildDevice(gladys, config) {
    // The serial number is the platform id: it is forever, unlike the name.
    serialNum = config.serial_num || serialNum;
    const ids = gladys.externalIds(DEVICE_TYPE, serialNum);
    return {
      name: 'EET SolMate',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        {
          name: 'Battery level',
          external_id: ids.feature(FEATURE.BATTERY),
          category: DEVICE_FEATURE_CATEGORIES.BATTERY_STORAGE,
          type: DEVICE_FEATURE_TYPES.BATTERY_STORAGE.BATTERY_LEVEL,
          unit: DEVICE_FEATURE_UNITS.PERCENT,
          min: 0,
          max: 100,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Solar production',
          external_id: ids.feature(FEATURE.PV_POWER),
          category: DEVICE_FEATURE_CATEGORIES.ENERGY_PRODUCTION_SENSOR,
          type: DEVICE_FEATURE_TYPES.ENERGY_PRODUCTION_SENSOR.POWER,
          unit: DEVICE_FEATURE_UNITS.WATT,
          min: 0,
          max: 5000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
        {
          name: 'Power injected into the home',
          external_id: ids.feature(FEATURE.INJECT_POWER),
          category: DEVICE_FEATURE_CATEGORIES.HOME_OUTPUT_SENSOR,
          type: DEVICE_FEATURE_TYPES.HOME_OUTPUT_SENSOR.POWER,
          unit: DEVICE_FEATURE_UNITS.WATT,
          min: 0,
          max: 5000,
          read_only: true,
          has_feedback: false,
          keep_history: true,
        },
      ],
    };
  },

  async onPoll(gladys, config) {
    if (!hasCredentials(config)) {
      logger.debug('onPoll skipped: credentials not configured');
      return;
    }
    await refreshStatus(gladys, config);
  },

  // Configuration screen buttons (manifest `actions`).
  actions: {
    async test_connection(gladys, { config }) {
      try {
        await getClient(config).testConnection();
      } catch (error) {
        logger.warn(`Connection test failed: ${error.message}`);
        return {
          en: 'Connection failed: check the serial number and the password.',
          fr: 'Connexion impossible : vérifiez le numéro de série et le mot de passe.',
          de: 'Verbindung fehlgeschlagen: Seriennummer und Passwort prüfen.',
          es: 'Conexión fallida: compruebe el número de serie y la contraseña.',
        };
      }
      return {
        en: 'Connected to the SolMate cloud.',
        fr: 'Connecté au cloud SolMate.',
        de: 'Mit der SolMate-Cloud verbunden.',
        es: 'Conectado a la nube de SolMate.',
      };
    },
  },
};
