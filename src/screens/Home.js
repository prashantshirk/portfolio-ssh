import React, { useEffect, useState } from 'react';
import { Box, Text } from 'ink';

const h = React.createElement;
const ORANGE = '#FF5A00';
const IVORY = '#F3EBDD';
const DIM = '#8A8277';

const BRAILLE_DOTS = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
];

function getTime(timeZone) {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type) => Number(parts.find((item) => item.type === type)?.value || 0);
  return { hour: part('hour'), minute: part('minute'), second: part('second') };
}

function makeClock(cols, rows, time, isBlue = false) {
  const accentColor = isBlue ? '#38BDF8' : ORANGE;
  const primaryColor = isBlue ? '#BAE6FD' : IVORY;
  const dimNumColor = isBlue ? '#1D4ED8' : DIM;
  const sw = cols * 2;
  const sh = rows * 4;
  // Subpixel values: 0 = empty, 1 = bezel (orange), 2 = second hand (orange), 3 = minute/hour hand (ivory)
  const sub = Array.from({ length: sh }, () => Array(sw).fill(0));
  const cx = (sw - 1) / 2;
  const cy = (sh - 1) / 2;
  const rx = (sw - 5) / 2;
  const ry = (sh - 3) / 2;

  // Smooth symmetric outer bezel ring in 2x4 Braille subpixels.
  for (let i = 0; i < 1440; i += 1) {
    const a = (i / 1440) * Math.PI * 2;
    for (const dr of [0, -0.75]) {
      const x = Math.round(cx + Math.sin(a) * (rx + dr));
      const y = Math.round(cy - Math.cos(a) * (ry + dr));
      if (y >= 0 && y < sh && x >= 0 && x < sw) sub[y][x] = 1;
    }
  }

  // Hour numerals around the inner perimeter.
  const NUMS = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
  const midR = Math.floor(rows / 2);
  const midC = Math.floor(cols / 2);
  const nRx = (cols - 1) / 2 - 3.3;
  const nRy = (rows - 1) / 2 - 1.45;
  const numCells = new Map();
  for (let hr = 0; hr < 12; hr += 1) {
    if (cols < 21 && hr % 3 !== 0) continue;
    const a = (hr / 12) * Math.PI * 2;
    const label = NUMS[hr];
    const offset = label.length === 2 ? (hr === 0 ? 0.5 : hr >= 9 ? 0.2 : 0.5) : 0;
    const c = Math.round(midC + Math.sin(a) * nRx - offset);
    const r = Math.round(midR - Math.cos(a) * nRy);
    for (let k = 0; k < label.length; k += 1) {
      if (r >= 0 && r < rows && c + k >= 0 && c + k < cols) {
        numCells.set(`${r},${c + k}`, { ch: label[k], color: hr % 3 === 0 ? primaryColor : dimNumColor });
      }
    }
  }

  const drawSubHand = (angle, startFrac, endFrac, thickness, val) => {
    const steps = 160;
    const rad = Math.ceil(thickness);
    for (let i = 0; i <= steps; i += 1) {
      const t = startFrac + (i / steps) * (endFrac - startFrac);
      const x = cx + Math.sin(angle) * rx * t;
      const y = cy - Math.cos(angle) * ry * t;
      for (let dy = -rad; dy <= rad; dy += 1) {
        for (let dx = -rad; dx <= rad; dx += 1) {
          if (dx * dx + dy * dy <= thickness * thickness + 0.2) {
            const py = Math.round(y + dy);
            const px = Math.round(x + dx);
            if (py >= 0 && py < sh && px >= 0 && px < sw) sub[py][px] = val;
          }
        }
      }
    }
  };

  const secAngle = (time.second / 60) * Math.PI * 2;
  const minAngle = ((time.minute + time.second / 60) / 60) * Math.PI * 2;
  const hourAngle = (((time.hour % 12) + time.minute / 60 + time.second / 3600) / 12) * Math.PI * 2;

  // Sweeping second hand (thin, orange, with counterweight tail)
  drawSubHand(secAngle, -0.14, 0.72, 0.25, 2);
  // Minute hand (medium, ivory)
  drawSubHand(minAngle, 0, 0.65, 0.65, 3);
  // Hour hand (thick, ivory)
  drawSubHand(hourAngle, 0, 0.44, 1.15, 3);

  return Array.from({ length: rows }, (_, r) => {
    const runs = [];
    const pushCell = (ch, color) => {
      const prev = runs[runs.length - 1];
      if (prev && prev.color === color) prev.text += ch;
      else runs.push({ text: ch, color });
    };

    for (let c = 0; c < cols; c += 1) {
      if (r === midR && c === midC) {
        pushCell('●', accentColor);
        continue;
      }
      const num = numCells.get(`${r},${c}`);
      if (num) {
        pushCell(num.ch, num.color);
        continue;
      }
      let mask = 0;
      let hasIvory = false;
      for (let dr = 0; dr < 4; dr += 1) {
        for (let dc = 0; dc < 2; dc += 1) {
          const val = sub[r * 4 + dr][c * 2 + dc];
          if (val) {
            mask |= BRAILLE_DOTS[dr][dc];
            if (val === 3) hasIvory = true;
          }
        }
      }
      if (mask === 0) {
        pushCell(' ', undefined);
      } else {
        pushCell(String.fromCharCode(0x2800 + mask), hasIvory ? primaryColor : accentColor);
      }
    }

    while (runs.length && runs[runs.length - 1].text.trim() === '') runs.pop();
    return runs;
  });
}

export default function Home({ terminalWidth = 80, terminalHeight = 24, timeZone = 'Asia/Kolkata', themeColor = '#FF5A00' }) {
  const [time, setTime] = useState(() => getTime(timeZone));
  const [visibleChars, setVisibleChars] = useState(0);
  const isBlue = themeColor === '#38BDF8' || themeColor === '#3498DB';
  const wide = terminalWidth >= 110 && terminalHeight >= 32;
  const compact = terminalWidth < 70 || terminalHeight < 24;
  const small = terminalWidth < 50 || terminalHeight < 20;
  const clockCols = wide ? 31 : small ? 15 : compact ? 19 : 27;
  const clockRows = wide ? 15 : small ? 9 : compact ? 11 : 15;
  const width = Math.max(20, terminalWidth - 8);
  const description = 'Developer studying Information Technology at the University of Mumbai, focused on software engineering and machine learning.';
  const compactDescription = 'IT student · software developer.';
  const second = 'I build useful software across civic tech, productivity, and self-hosted systems.';
  const story = compact
    ? ['Prashant Shirke', compactDescription, 'Mumbai, India']
    : ['Prashant Shirke', description, second, 'Mumbai, India'];
  const storyLength = story.reduce((total, segment) => total + segment.length, 0);
  const infoWidth = Math.max(22, Math.min(36, width - clockCols - 6));
  const wrap = (value, limit) => {
    const lines = [];
    let line = '';
    for (const word of value.split(/\s+/)) {
      if (line && line.length + word.length + 1 > limit) {
        lines.push(line);
        line = word;
      } else line += `${line ? ' ' : ''}${word}`;
    }
    if (line) lines.push(line);
    return lines.join('\n');
  };

  useEffect(() => {
    setTime(getTime(timeZone));
    const timer = setInterval(() => setTime(getTime(timeZone)), 1000);
    return () => clearInterval(timer);
  }, [timeZone]);

  useEffect(() => {
    setVisibleChars(0);
    const timer = setInterval(() => {
      setVisibleChars((count) => {
        if (count >= storyLength) {
          clearInterval(timer);
          return count;
        }
        return Math.min(storyLength, count + 2);
      });
    }, 45);
    return () => clearInterval(timer);
  }, [storyLength]);

  const clock = makeClock(clockCols, clockRows, time, isBlue);
  const clockView = h(Box, { width: clockCols, flexDirection: 'column', alignItems: 'flex-start', flexShrink: 0 },
    ...clock.map((row, index) => h(Text, { key: `clock-${index}` },
      ...row.map((run, runIndex) => h(Text, { key: `${index}-${runIndex}`, color: run.color }, run.text)))));

  let charsBeforeSegment = 0;
  const segment = (index) => {
    const content = story[index];
    const available = Math.max(0, Math.min(content.length, visibleChars - charsBeforeSegment));
    charsBeforeSegment += content.length;
    return available ? content.slice(0, available) : '';
  };
  const name = segment(0);
  const intro = segment(1);
  const work = compact ? '' : segment(2);
  const location = segment(compact ? 2 : 3);

  const info = h(Box, {
    flexDirection: 'column',
    width: compact ? Math.min(width, 48) : infoWidth,
    marginTop: compact ? 1 : 0,
    justifyContent: 'center',
  },
    name ? h(Text, { color: IVORY, bold: true }, name) : null,
    intro ? h(Box, { marginTop: 1 }, h(Text, { color: '#D1CBC2' }, wrap(intro, compact ? Math.max(18, width - 2) : infoWidth))) : null,
    work ? h(Box, { marginTop: 1 }, h(Text, { color: '#AAA39A' }, wrap(work, infoWidth))) : null,
    location ? h(Box, { marginTop: 1 }, h(Text, { color: '#77736F' }, location)) : null);

  return h(Box, {
    width,
    height: Math.max(6, terminalHeight - 5),
    flexDirection: compact ? 'column' : 'row',
    justifyContent: 'center',
    alignItems: 'center',
    columnGap: 4,
    overflow: 'hidden',
  }, clockView, info);
}
