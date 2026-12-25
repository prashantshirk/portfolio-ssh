// SSH server that drops any connecting client straight into the Ink TUI.
// No authentication is checked - this is a read-only display, not a real shell.
// exec/sftp are explicitly rejected so there is no command-execution surface.
//
// Usage:
//   npm run keygen              (once, generates keys/host_key)
//   node server.js               (starts on 0.0.0.0:2222)
//   PORT=2222 node server.js     (override port)

import './env.js';
import ssh2 from 'ssh2';
import fs from 'fs';

import React from 'react';
import { render } from 'ink';
import App from './src/App.js';
import { createRateLimiter } from './src/lib/sessionRateLimiter.js';
import { askAI, GENERAL_CONTEXT, SCOPED_CONTEXT } from './src/lib/aiClient.js';
import { logVisit } from './src/lib/sheetLog.js';
import { lookupVisitorTimeZone } from './src/lib/visitorTimeZone.js';

const { Server } = ssh2;

const PORT = process.env.PORT || 2222;
const HOST_KEY_PATH = process.env.HOST_KEY_PATH || 'keys/host_key';

// Security & DoS protection limits
const MAX_TOTAL_CLIENTS = 25;
const MAX_CLIENTS_PER_IP = 3;
const MAX_CONN_ATTEMPTS_PER_MIN = 12;
const HANDSHAKE_TIMEOUT_MS = 10 * 1000;
const IDLE_TIMEOUT_MS = 3 * 60 * 1000;
const MAX_INPUT_BYTES_PER_SEC = 2048;

const MIN_COLS = 20;
const MAX_COLS = 220;
const MIN_ROWS = 10;
const MAX_ROWS = 70;

const clampCols = (cols) => Math.max(MIN_COLS, Math.min(MAX_COLS, Number(cols) || 100));
const clampRows = (rows) => Math.max(MIN_ROWS, Math.min(MAX_ROWS, Number(rows) || 30));

let activeTotalClients = 0;
const activeClientsByIP = new Map();
const connRateByIP = new Map();

function normalizeIP(raw) {
  return String(raw || '').replace(/^::ffff:/i, '').split('%')[0].trim() || 'unknown';
}

function allowNewConnection(ip) {
  const now = Date.now();
  if (activeTotalClients >= MAX_TOTAL_CLIENTS) return false;
  if ((activeClientsByIP.get(ip) || 0) >= MAX_CLIENTS_PER_IP) return false;

  let rate = connRateByIP.get(ip);
  if (!rate || now - rate.windowStart >= 60 * 1000) {
    if (!rate && connRateByIP.size >= 2000) {
      const oldest = connRateByIP.keys().next().value;
      if (oldest !== undefined) connRateByIP.delete(oldest);
    }
    rate = { count: 0, windowStart: now };
    connRateByIP.set(ip, rate);
  }
  rate.count += 1;
  return rate.count <= MAX_CONN_ATTEMPTS_PER_MIN;
}

if (!fs.existsSync(HOST_KEY_PATH)) {
  console.error(`Host key not found at ${HOST_KEY_PATH}. Run: npm run keygen`);
  process.exit(1);
}

function getTerminalColorDepth(term) {
  if (!term || term === 'dumb') return 1; // monochrome / basic
  if (term === 'vt100' || term === 'xterm' || term === 'screen' || term === 'linux') return 4; // 16 colors
  if (term.includes('256')) return 8; // 256 colors
  if (term.includes('truecolor') || term.includes('direct')) return 24; // Truecolor
  if (term.includes('color')) return 4; // 16 colors
  return 4; // default safety fallback (16 colors)
}

const server = new Server(
  { hostKeys: [fs.readFileSync(HOST_KEY_PATH)] },
  (client) => {
    const clientIP = normalizeIP(client._sock?.remoteAddress);

    // 1. Drop connection floods before SSH handshake completes
    if (!allowNewConnection(clientIP)) {
      try { client._sock?.destroy(); } catch (_) {}
      return;
    }

    activeTotalClients += 1;
    activeClientsByIP.set(clientIP, (activeClientsByIP.get(clientIP) || 0) + 1);

    let released = false;
    const releaseSlot = () => {
      if (released) return;
      released = true;
      activeTotalClients = Math.max(0, activeTotalClients - 1);
      const rem = (activeClientsByIP.get(clientIP) || 1) - 1;
      if (rem <= 0) activeClientsByIP.delete(clientIP);
      else activeClientsByIP.set(clientIP, rem);
    };

    // Pre-warm IP timezone lookup in the background during SSH handshake
    lookupVisitorTimeZone(clientIP).catch(() => {});

    // 2. Enforce handshake timeout so idle scanner sockets don't hang around
    let handshakeTimer = setTimeout(() => {
      try { client.end(); } catch (_) {}
      try { client._sock?.destroy(); } catch (_) {}
    }, HANDSHAKE_TIMEOUT_MS);

    const clearHandshakeTimer = () => {
      if (handshakeTimer) {
        clearTimeout(handshakeTimer);
        handshakeTimer = null;
      }
    };

    client.on('close', () => {
      clearHandshakeTimer();
      releaseSlot();
    });

    client.on('authentication', (ctx) => ctx.accept()); // anonymous - no real auth
    client.on('ready', () => {
      client.on('session', (accept) => {
        const session = accept();
        let ptyInfo = null;
        let leaveAlternateScreen = () => {};
        session.on('close', () => leaveAlternateScreen());
        session.on('pty', (acceptPty, _rejectPty, info) => {
          ptyInfo = {
            ...info,
            cols: clampCols(info?.cols),
            rows: clampRows(info?.rows),
          };
          if (acceptPty) acceptPty();
        });

        session.on('window-change', (acceptWin, _rejectWin, info) => {
          if (streamRef) {
            // Clamp dimensions to prevent oversized grid allocation DoS
            streamRef.rows = clampRows(info?.rows) + 1;
            streamRef.columns = clampCols(info?.cols);
            streamRef.emit('resize');
          }
          if (acceptWin) acceptWin();
        });

        let streamRef = null;

        session.on('shell', (acceptShell) => {
          clearHandshakeTimer();
          const stream = acceptShell();
          streamRef = stream;
          stream.rows = clampRows(ptyInfo?.rows) + 1;
          stream.columns = clampCols(ptyInfo?.cols);
          stream.isTTY = true;
          stream.setRawMode = () => {}; // ssh2 streams are already raw byte streams
          stream.ref = () => {};
          stream.unref = () => {};

          // Dynamically detect terminal color depth based on client's TERM
          const termVal = ptyInfo?.term || 'xterm';
          const detectedDepth = getTerminalColorDepth(termVal);
          stream.getColorDepth = () => detectedDepth;

          // Track socket backpressure to relieve slow/laggy connections
          let streamBusy = false;
          stream.on('drain', () => {
            streamBusy = false;
          });
          if (client._sock) {
            client._sock.on('drain', () => {
              streamBusy = false;
            });
          }

          const checkStreamBusy = () => {
            if (streamBusy) return true;
            const sock = client._sock;
            if (!sock) return false;
            // Check real TCP socket kernel send buffer
            if (sock.bufferSize > 2048 || sock.writableLength > 2048 || sock.writableNeedDrain) {
              return true;
            }
            return false;
          };

          const originalWrite = stream.write;
          stream.write = function (data, encoding, cb) {
            let str = '';
            if (typeof data === 'string') {
              str = data.replace(/\r?\n/g, '\r\n');
            } else if (Buffer.isBuffer(data)) {
              str = data.toString('utf8').replace(/\r?\n/g, '\r\n');
            } else {
              const res = originalWrite.call(this, data, encoding, cb);
              if (!res) streamBusy = true;
              return res;
            }

            // DEC Mode 2026: Synchronized Update
            // Wraps terminal UI frame diffs in \x1b[?2026h ... \x1b[?2026l to guarantee atomic double-buffered redraws
            if (str.length > 40 && (str.includes('\x1b[') || str.includes('\x1bM'))) {
              if (!str.startsWith('\x1b[?2026h') && !str.includes('\x1b[?1049')) {
                str = `\x1b[?2026h${str}\x1b[?2026l`;
              }
            }

            const ok = originalWrite.call(this, str, 'utf8', cb);
            if (!ok) {
              streamBusy = true;
            }
            return ok;
          };

          // Strictly keyboard-based: drop all mouse/touchpad reporting escape sequences
          const originalEmit = stream.emit;
          stream.emit = function (event, ...args) {
            if (event === 'data' && args[0]) {
              const chunk = args[0];
              const str = typeof chunk === 'string' ? chunk : chunk.toString('utf8');
              if (str.includes('\x1b[<') || str.includes('\x1b[M')) {
                const cleaned = str.replace(/\x1b\[<[0-9;]+[Mm]/g, '').replace(/\x1b\[M[\s\S]{3}/g, '');
                if (!cleaned) return false;
                args[0] = Buffer.isBuffer(chunk) ? Buffer.from(cleaned, 'utf8') : cleaned;
              }
            }
            return originalEmit.apply(this, [event, ...args]);
          };

          // Enter alternate screen, disable mouse wheel translation (?1007l), and disable all mouse reporting modes
          stream.write('\x1b[?1049h\x1b[?1007l\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1006l\x1b[?1015l\x1b[2J\x1b[H');
          let alternateScreen = true;
          leaveAlternateScreen = () => {
            if (!alternateScreen) return;
            alternateScreen = false;
            try { stream.write('\x1b[?1000l\x1b[?1002l\x1b[?1003l\x1b[?1006l\x1b[?1015l\x1b[?1049l'); } catch (_) {}
          };

          logVisit(clientIP);
          const rateLimiter = createRateLimiter(clientIP);
          let unmounted = false;
          let idleTimer = null;

          const cleanupAndClose = () => {
            if (unmounted) return;
            unmounted = true;
            if (idleTimer) {
              clearTimeout(idleTimer);
              idleTimer = null;
            }
            try { unmount(); } catch (_) {}
            leaveAlternateScreen();

            // Send clean channel exit status 0 so OpenSSH terminates gracefully
            // without printing "Received disconnect from <IP> port 22:11:"
            try {
              if (typeof stream.exit === 'function') {
                stream.exit(0);
              }
              stream.end();
            } catch (_) {}

            const disconnectTimer = setTimeout(() => {
              try { client.end(); } catch (_) {}
              try { client._sock?.destroy(); } catch (_) {}
            }, 300);

            stream.once('close', () => {
              clearTimeout(disconnectTimer);
              setTimeout(() => {
                try { client.end(); } catch (_) {}
                try { client._sock?.destroy(); } catch (_) {}
              }, 50);
            });
          };

          const resetIdleTimer = () => {
            if (unmounted) return;
            if (idleTimer) clearTimeout(idleTimer);
            idleTimer = setTimeout(cleanupAndClose, IDLE_TIMEOUT_MS);
          };

          // 3. Input flood protection + idle timeout reset on user keystrokes
          let inputWindowStart = Date.now();
          let inputBytesInWindow = 0;
          stream.on('data', (chunk) => {
            const now = Date.now();
            if (now - inputWindowStart >= 1000) {
              inputWindowStart = now;
              inputBytesInWindow = 0;
            }
            inputBytesInWindow += chunk ? chunk.length : 0;
            if (inputBytesInWindow > MAX_INPUT_BYTES_PER_SEC) {
              cleanupAndClose();
              return;
            }
            resetIdleTimer();
          });

          const { unmount } = render(
            React.createElement(App, {
              onQuit: cleanupAndClose,
              rateLimiter,
              askAI,
              scopedContext: SCOPED_CONTEXT,
              generalContext: GENERAL_CONTEXT,
              clientIP,
              isStreamBusy: checkStreamBusy,
            }),
            {
              stdout: stream,
              stdin: stream,
              exitOnCtrlC: false,
            }
          );

          resetIdleTimer();

          stream.on('close', () => {
            cleanupAndClose();
          });
        });

        // No real shell / file access - reject everything else.
        session.on('exec', (_accept, reject) => reject());
        session.on('sftp', (_accept, reject) => reject());
      });
    });
    client.on('error', () => {}); // swallow noisy connection resets from scanners
  }
);

server.on('error', (err) => console.error('Server error:', err));

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Portfolio SSH server listening on 0.0.0.0:${PORT}`);
  console.log(`Test locally with: ssh -p ${PORT} localhost`);
});
