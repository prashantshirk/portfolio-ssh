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

const { Server } = ssh2;


const PORT = process.env.PORT || 2222;
const HOST_KEY_PATH = process.env.HOST_KEY_PATH || 'keys/host_key';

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
    client.on('authentication', (ctx) => ctx.accept()); // anonymous - no real auth
    client.on('ready', () => {
      client.on('session', (accept) => {
        const session = accept();
        let ptyInfo = null;
        let leaveAlternateScreen = () => {};
        session.on('close', () => leaveAlternateScreen());
        session.on('pty', (accept, reject, info) => {
          ptyInfo = info;
          accept && accept();
        });

        session.on('window-change', (accept, reject, info) => {
          if (streamRef) {
            // Keep Ink's full-screen buffer one row taller than the visible PTY
            // so its renderer can update the screen without clearing it.
            streamRef.rows = info.rows + 1;
            streamRef.columns = info.cols;
            streamRef.emit('resize');
          }
          accept && accept();
        });

        let streamRef = null;

        session.on('shell', (accept) => {
          const stream = accept();
          streamRef = stream;
          stream.rows = (ptyInfo?.rows || 30) + 1;
          stream.columns = ptyInfo?.cols || 100;
          stream.isTTY = true;
          stream.setRawMode = () => {}; // ssh2 streams are already raw byte streams
          stream.ref = () => {};
          stream.unref = () => {};
          
          // Dynamically detect terminal color depth based on client's TERM
          const termVal = ptyInfo?.term || 'xterm';
          const detectedDepth = getTerminalColorDepth(termVal);
          stream.getColorDepth = () => detectedDepth;


          const originalWrite = stream.write;
          stream.write = function (data, encoding, cb) {
            if (typeof data === 'string') {
              data = data.replace(/\r?\n/g, '\r\n');
            } else if (Buffer.isBuffer(data)) {
              let str = data.toString('utf8');
              str = str.replace(/\r?\n/g, '\r\n');
              data = Buffer.from(str, 'utf8');
            }
            return originalWrite.call(this, data, encoding, cb);
          };

          stream.write('\x1b[?1049h\x1b[2J\x1b[H');
          let alternateScreen = true;
          leaveAlternateScreen = () => {
            if (!alternateScreen) return;
            alternateScreen = false;
            try { stream.write('\x1b[?1049l'); } catch (_) {}
          };

          const rateLimiter = createRateLimiter();

          const { unmount } = render(
            React.createElement(App, {
              onQuit: () => {
                try { unmount(); } catch (_) {}
                leaveAlternateScreen();
                stream.end();
              },
              rateLimiter,
              askAI,
              scopedContext: SCOPED_CONTEXT,
              generalContext: GENERAL_CONTEXT,
              clientIP: client._sock?.remoteAddress || ''
            }),
            {
              stdout: stream,
              stdin: stream,
              exitOnCtrlC: false,
            }
          );


          stream.on('close', () => {
            try { unmount(); } catch (_) {}
          });
        });


        // No real shell / file access - reject everything else.
        session.on('exec', (accept, reject) => reject());
        session.on('sftp', (accept, reject) => reject());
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
