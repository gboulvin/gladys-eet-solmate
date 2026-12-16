// -----------------------------------------------------------------------------
// Dashboard widget: the SolMate at a glance. Declarative content (no HTML):
// live tiles bound to the device features, plus computed rows (cloud status,
// settings) served from the last read, and a refresh button.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { hasCredentials } from './config.js';
import { getLastStatus, refreshStatus, solmate } from './devices/solmate.js';

const logger = createLogger({ name: 'widgets' });

export const STATUS_WIDGET = 'solmate_status';
const ACTIONS = { REFRESH: 'refresh' };

const t = (en, fr, de, es) => ({ en, fr, de, es });

const dash = '—';

export const WIDGETS = {
  [STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${STATUS_WIDGET}`);
      const status = getLastStatus();
      const device = solmate.buildDevice(gladys, config);
      const online = status?.online;
      const items = [
        {
          label: t('SolMate cloud', 'Cloud SolMate', 'SolMate-Cloud', 'Nube SolMate'),
          icon: 'cloud',
          value: !hasCredentials(config)
            ? t('Not configured', 'Non configuré', 'Nicht konfiguriert', 'Sin configurar')
            : online === undefined
              ? dash
              : online
                ? t('Online', 'En ligne', 'Online', 'En línea')
                : t('Offline', 'Hors ligne', 'Offline', 'Sin conexión'),
          color:
            !hasCredentials(config) || online === undefined
              ? WIDGET_COLORS.NEUTRAL
              : online
                ? WIDGET_COLORS.SUCCESS
                : WIDGET_COLORS.DANGER,
        },
        {
          label: t('Max injection', 'Injection max', 'Max. Einspeisung', 'Inyección máx.'),
          icon: 'zap',
          value: status?.maxInjection != null ? `${status.maxInjection} W` : dash,
          color: WIDGET_COLORS.NEUTRAL,
        },
        {
          label: t('Min battery', 'Batterie min', 'Min. Batterie', 'Batería mín.'),
          icon: 'battery',
          value: status?.minBattery != null ? `${status.minBattery} %` : dash,
          color: WIDGET_COLORS.NEUTRAL,
        },
      ];
      return {
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: t('Battery', 'Batterie', 'Batterie', 'Batería'),
            icon: 'battery',
            device_feature: device.features[0].external_id,
          },
          {
            type: 'value',
            label: t(
              'Solar production',
              'Production solaire',
              'Solarproduktion',
              'Producción solar',
            ),
            icon: 'sun',
            device_feature: device.features[1].external_id,
          },
          {
            type: 'value',
            label: t('Injected', 'Injectée', 'Eingespeist', 'Inyectada'),
            icon: 'zap',
            device_feature: device.features[2].external_id,
          },
          { type: 'status', items },
          {
            type: 'button',
            label: t('Refresh now', 'Actualiser', 'Jetzt aktualisieren', 'Actualizar ahora'),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refreshStatus(gladys, config);
        return t('Updated.', 'Actualisé.', 'Aktualisiert.', 'Actualizado.');
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull every widget now instead of waiting for the TTL. */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
