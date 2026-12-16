// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. This module provides the defaults and normalizes the received
// object, so the rest of the code never deals with `undefined`.
// -----------------------------------------------------------------------------

// Defaults: they MUST stay consistent with the `default` values declared in the
// `config_schema` of the manifest.
export const DEFAULT_CONFIG = {
  // Seconds between two reads of the SolMate. Gladys polls at most once a
  // minute: slower intervals are applied by skipping polls (see createPoller).
  poll_frequency: 300,
  // Battery level (%) at or under which the `battery_low` trigger fires.
  low_battery_threshold: 20,
};

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    ...DEFAULT_CONFIG,
    ...raw,
    serial_num: String(raw.serial_num ?? '').trim(),
    password: String(raw.password ?? ''),
    // Config may arrive as strings from a form.
    poll_frequency: Number(raw.poll_frequency ?? DEFAULT_CONFIG.poll_frequency),
    low_battery_threshold: Number(
      raw.low_battery_threshold ?? DEFAULT_CONFIG.low_battery_threshold,
    ),
  };
}

/** True when the credentials needed to reach the SolMate cloud are filled in. */
export function hasCredentials(config) {
  return config.serial_num !== '' && config.password !== '';
}
