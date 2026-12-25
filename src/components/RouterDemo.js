import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { CellRow, cellsOf } from './cells.js';

const h = React.createElement;

const TICKS_PER_MINUTE = 9.5;
const MINUTES = 25;
const OLD_MINUTES = 150;
const OLD_WAIT_MINUTES = 40;
const BROADCAST = 25000;
const RECEIPTS = 53000;
const SOURCE = 'WhatsApp ';
const TRUNK = 6;
const LABEL_WIDTH = 19;

const WIRE = '#4A4642';
const DIM = '#77736F';
const CUSTOMER = '#7BD88F';
const RECEIPT = '#8AA4C8';
const YOURS = '#FFFFFF';

const format = (value) => Math.round(value).toLocaleString('en-US');
const wrapIndex = (value, size) => ((value % size) + size) % size;

export default function RouterDemo({ frame, themeColor, width }) {
  const [start, setStart] = useState(frame);
  const [sentAt, setSentAt] = useState(null);
  const tick = Math.max(0, frame - start);
  const minute = Math.min(MINUTES, tick / TICKS_PER_MINUTE);
  const done = minute >= MINUTES;
  const sent = (minute / MINUTES) * BROADCAST;
  const receipts = (minute / MINUTES) ** 1.3 * RECEIPTS;
  const laneLength = Math.max(6, width - SOURCE.length - TRUNK - LABEL_WIDTH - 1);
  const oldLength = Math.max(8, width - SOURCE.length - 5);

  useInput((input, key) => {
    if (input === 'c' && !done) setSentAt(frame);
    if (key.return && done) {
      setSentAt(null);
      setStart(frame);
    }
  });

  const age = sentAt === null ? null : frame - sentAt;
  const fastPosition = age === null ? -1 : age * 3;
  const waited = age === null ? 0 : age / TICKS_PER_MINUTE;
  const oldPosition = age === null ? -1 : Math.min(oldLength - 1, Math.floor((waited / OLD_WAIT_MINUTES) * oldLength));

  const wire = (length, packetAt, yoursAt = -1) => Array.from({ length }, (_, index) => {
    if (index === yoursAt) return { ch: '◆', color: YOURS };
    return packetAt(index) || { ch: '─', color: WIRE };
  });

  const mixed = (slot) => {
    const kind = wrapIndex(slot * 7, 11);
    if (kind === 0) return { ch: '◆', color: CUSTOMER };
    return kind % 3 === 0 ? { ch: '■', color: themeColor } : { ch: '•', color: RECEIPT };
  };

  const queue = wire(oldLength, (index) => (index > oldLength - 2 - tick ? mixed(index - Math.floor(tick / 5)) : null), oldPosition);
  const trunk = wire(TRUNK, (index) => (!done && wrapIndex(index - tick, 2) === 0 ? mixed(Math.floor((index - tick) / 2)) : null), fastPosition < TRUNK ? fastPosition : -1);
  const customers = wire(laneLength, (index) => (!done && wrapIndex(index - tick * 2, 17) < 2 && wrapIndex(index - tick * 2, 17) % 2 === 0 ? { ch: '◆', color: CUSTOMER } : null), fastPosition - TRUNK);
  const broadcast = wire(laneLength, (index) => (!done && wrapIndex(index - tick, 3) === 0 ? { ch: '■', color: themeColor } : null));
  const statuses = wire(laneLength, (index) => (!done && wrapIndex(index - tick, 2) === 0 ? { ch: '•', color: RECEIPT } : null));

  const branch = (corner, lane, label, color) => h(CellRow, {
    cells: [...cellsOf(`${' '.repeat(SOURCE.length + TRUNK)}${corner}`, themeColor), ...lane, ...cellsOf('▶ ', WIRE), ...cellsOf(label, color)],
  });
  const gap = h(CellRow, { cells: cellsOf(`${' '.repeat(SOURCE.length + TRUNK)}│`, themeColor) });

  const delivered = fastPosition >= TRUNK + laneLength;
  const status = done
    ? 'Cleared. The old queue needs 2 more hours.'
    : age === null
      ? 'Press c to send a customer message.'
      : delivered
        ? `◆ Delivered. Old queue: ${Math.floor(waited)} min, still waiting.`
        : '◆ Yours takes the customer lane...';

  return h(Box, { flexDirection: 'column', width },
    h(Text, { wrap: 'truncate' }, h(Text, { bold: true }, 'Before'), h(Text, { color: DIM }, `  one queue for everything · ${format((minute / OLD_MINUTES) * BROADCAST)} sent`)),
    h(CellRow, { cells: [...cellsOf(SOURCE, '#D1CBC2'), ...queue, ...cellsOf('▶ CRM', '#D1CBC2')] }),
    h(Text, null, ' '),
    h(Text, { wrap: 'truncate' }, h(Text, { bold: true, color: themeColor }, 'With my router'), h(Text, { color: DIM }, '  a lane for each kind')),
    branch('╭', customers, 'Customers', CUSTOMER),
    gap,
    h(CellRow, { cells: [...cellsOf(SOURCE, '#D1CBC2'), ...trunk, ...cellsOf('┼', themeColor), ...broadcast, ...cellsOf('▶ ', WIRE), ...cellsOf(`Broadcast ${format(sent)}`, themeColor)] }),
    gap,
    branch('╰', statuses, `Receipts ${format(receipts)}`, RECEIPT),
    h(Text, null, ' '),
    h(Text, { wrap: 'truncate' }, h(Text, { bold: true }, `Minute ${Math.floor(minute)} of ${MINUTES}`), h(Text, { color: DIM }, ' · simulated, 1s = 1 min')),
    h(Text, { wrap: 'truncate', color: done ? themeColor : CUSTOMER, bold: done }, status),
    done ? h(Text, { color: DIM }, '[enter] run it again') : null);
}
