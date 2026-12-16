// -----------------------------------------------------------------------------
// Client of the EET SolMate cloud API (the same websocket protocol as the
// official `solmate-sdk` Python package used by the Home Assistant integration).
//
// Protocol: one JSON message `{ route, id, data }` per request, answered by
// `{ id, data }` or `{ id, error }`. Sequence: `login` (serial number + SHA-256
// of the password -> signature), then `authenticate` (the answer may redirect
// to another server), then the data routes. The signature is kept in memory
// only: the password and the signature are never logged nor written to disk.
//
// A session is opened per call (the integration polls once a minute at most),
// which keeps the code free of reconnection state.
// -----------------------------------------------------------------------------

import { createHash } from 'node:crypto';

export const SOLMATE_URI = 'wss://sol.eet.energy:9124';
const REQUEST_TIMEOUT_MS = 15_000;

/** Error carrying the cloud's own message (bad credentials, unknown route...). */
export class SolMateError extends Error {}

// The cloud expects the base64 (with the trailing newline of Python's
// `base64.encodebytes`) of the SHA-256 of the password.
export function hashPassword(password) {
  return `${createHash('sha256').update(password).digest('base64')}\n`;
}

// One websocket connection: requests are matched to answers by id.
function openConnection(uri, WebSocketImpl) {
  return new Promise((resolve, reject) => {
    const socket = new WebSocketImpl(uri);
    const pending = new Map();
    let nextId = 0;
    let opened = false;

    const failAll = (error) => {
      for (const { reject: rejectRequest, timer } of pending.values()) {
        clearTimeout(timer);
        rejectRequest(error);
      }
      pending.clear();
    };

    socket.addEventListener('message', (event) => {
      let message;
      try {
        message = JSON.parse(String(event.data));
      } catch {
        return;
      }
      const request = pending.get(message.id);
      if (!request) {
        return;
      }
      pending.delete(message.id);
      clearTimeout(request.timer);
      if (message.error !== undefined) {
        request.reject(new SolMateError(String(message.error)));
      } else {
        request.resolve(message.data);
      }
    });
    socket.addEventListener('error', () => {
      const error = new SolMateError('Connection to the SolMate cloud failed');
      if (opened) {
        failAll(error);
      } else {
        reject(error);
      }
    });
    socket.addEventListener('close', () => {
      failAll(new SolMateError('Connection to the SolMate cloud closed'));
    });
    socket.addEventListener('open', () => {
      opened = true;
      resolve({
        request(route, data = {}) {
          nextId += 1;
          const id = nextId;
          return new Promise((resolveRequest, rejectRequest) => {
            const timer = setTimeout(() => {
              pending.delete(id);
              rejectRequest(new SolMateError(`Timeout on route ${route}`));
            }, REQUEST_TIMEOUT_MS);
            pending.set(id, { resolve: resolveRequest, reject: rejectRequest, timer });
            socket.send(JSON.stringify({ route, id, data }));
          });
        },
        close() {
          try {
            socket.close(1000);
          } catch {
            // Already closed: nothing to clean.
          }
        },
      });
    });
  });
}

/**
 * Create a client for one SolMate.
 * @param {{ serialNum: string, password: string, uri?: string, WebSocketImpl?: Function }} options
 */
export function createSolMateClient({
  serialNum,
  password,
  uri = SOLMATE_URI,
  WebSocketImpl = globalThis.WebSocket,
}) {
  let signature = null;
  let serverUri = uri;

  async function login(connection) {
    const answer = await connection.request('login', {
      serial_num: serialNum,
      user_password_hash: hashPassword(password),
      device_id: 'gladys',
    });
    if (!answer?.success || !answer.signature) {
      throw new SolMateError('Authentication refused: check the serial number and the password');
    }
    signature = answer.signature;
  }

  function authenticate(connection) {
    return connection.request('authenticate', {
      serial_num: serialNum,
      signature,
      device_id: 'gladys',
    });
  }

  // Open an authenticated connection, following the cloud redirection.
  async function openSession() {
    let connection = await openConnection(serverUri, WebSocketImpl);
    try {
      if (!signature) {
        await login(connection);
      }
      const answer = await authenticate(connection);
      if (answer?.redirect && answer.redirect !== serverUri) {
        connection.close();
        serverUri = answer.redirect;
        connection = await openConnection(serverUri, WebSocketImpl);
        await authenticate(connection);
      }
      return connection;
    } catch (error) {
      connection.close();
      // A stale signature or server: start from scratch next time.
      signature = null;
      serverUri = uri;
      throw error;
    }
  }

  // Run the requests `[route, data]` on one session, resolve their answers.
  async function call(requests) {
    const connection = await openSession();
    try {
      const answers = [];
      for (const [route, data] of requests) {
        answers.push(await connection.request(route, data));
      }
      return answers;
    } finally {
      connection.close();
    }
  }

  return {
    /** Live values, settings and online flag in one session. */
    async getStatus() {
      const [live, settings, online] = await call([
        ['live_values', {}],
        ['get_user_settings', {}],
        ['check_online', { serial_num: serialNum }],
      ]);
      return { live: live ?? {}, settings: settings ?? {}, online: online?.online === true };
    },
    async setMaxInjection(watts) {
      await call([['set_user_maximum_injection', { injection: watts }]]);
    },
    async setMinBattery(percent) {
      await call([['set_user_minimum_battery_percentage', { battery_percentage: percent }]]);
    },
    /** Boost the injection for `seconds` (0 stops it). */
    async setBoost(seconds, watts) {
      await call([['set_boost_injection', { time: seconds, wattage: watts }]]);
    },
    /** Authentication check, for the Configuration screen button. */
    async testConnection() {
      await call([]);
    },
  };
}
