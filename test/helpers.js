import { setClientFactory, resetState } from '../src/devices/solmate.js';
import { normalizeConfig } from '../src/config.js';

export const config = normalizeConfig({ serial_num: 'S-TEST', password: 'pw' });

/** Install a fake SolMate client; `state` is mutated by the tests. */
export function installFakeClient(state) {
  resetState();
  const calls = [];
  setClientFactory(() => ({
    async getStatus() {
      if (state.fail) throw new Error('cloud down');
      return {
        live: state.live,
        settings: state.settings ?? {},
        online: state.online ?? true,
      };
    },
    async setMaxInjection(w) {
      calls.push(['max', w]);
    },
    async setMinBattery(p) {
      calls.push(['minbat', p]);
    },
    async setBoost(s, w) {
      calls.push(['boost', s, w]);
    },
    async testConnection() {
      if (state.fail) throw new Error('bad credentials');
    },
  }));
  return calls;
}
