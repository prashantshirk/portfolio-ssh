import React, { useRef, useState } from 'react';
import { Box, Text, useInput } from 'ink';

const h = React.createElement;

const TICKS_PER_MINUTE = 9.5;
const MINUTES = 25;
const OLD_MINUTES = 150;
const BROADCAST = 25000;
const RECEIPTS = 53000;
const LABEL_WIDTH = 11;
const COUNT_WIDTH = 16;

const format = (value) => Math.round(value).toLocaleString('en-US');

export default function RouterDemo({ frame, themeColor, width }) {
  const [start, setStart] = useState(frame);
  const [reply, setReply] = useState('');
  const replies = useRef(0);
  const minute = Math.min(MINUTES, Math.max(0, frame - start) / TICKS_PER_MINUTE);
  const done = minute >= MINUTES;
  const sent = (minute / MINUTES) * BROADCAST;
  const receipts = (minute / MINUTES) ** 1.3 * RECEIPTS;
  const oldSent = (minute / OLD_MINUTES) * BROADCAST;

  useInput((input, key) => {
    if (input === 'c' && !done) {
      replies.current += 1;
      setReply(`Customer message #${replies.current} jumped ahead of ${format(BROADCAST - sent)} waiting.`);
    }
    if (key.return && done) {
      replies.current = 0;
      setReply('');
      setStart(frame);
    }
  });

  const barWidth = Math.max(4, width - LABEL_WIDTH - COUNT_WIDTH);
  const lane = (label, value, total, color) => {
    const filled = Math.round((value / total) * barWidth);
    return h(Box, { key: label },
      h(Text, { color: '#D1CBC2' }, label.padEnd(LABEL_WIDTH)),
      h(Text, { color }, '█'.repeat(filled)),
      h(Text, { color: '#4A4642' }, '░'.repeat(barWidth - filled)),
      h(Text, null, `${format(value)}/${format(total)}`.padStart(COUNT_WIDTH)));
  };

  return h(Box, { flexDirection: 'column', width },
    h(Text, { color: '#77736F' }, 'Simulation of a real broadcast. 1 second = 1 minute.'),
    h(Box, { marginTop: 1, flexDirection: 'column' },
      h(Text, { bold: true }, `Minute ${Math.floor(minute)} of ${MINUTES}`),
      lane('Broadcast', sent, BROADCAST, themeColor),
      lane('Receipts', receipts, RECEIPTS, themeColor),
      lane('Old setup', oldSent, BROADCAST, '#77736F')),
    h(Box, { marginTop: 1, flexDirection: 'column' },
      h(Text, null, `Events handled: ${format(sent + receipts + replies.current)}`),
      h(Text, { color: '#7BD88F' }, done ? 'Press enter to run it again.' : reply || 'Press c to send a message as a customer.')),
    done ? h(Text, { bold: true, color: themeColor }, 'Cleared. The old setup needs 2 more hours.') : null);
}
