import React, { useEffect, useState } from 'react';
import { Box, Text } from 'ink';
import { Grid } from 'ascii-magic-art/lib/kit.js';

const h = React.createElement;
const ORANGE = '#FF5A00';
const IVORY = '#F3EBDD';
const ORANGE_KEY = 'o';
const IVORY_KEY = 'i';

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

const DIM_KEY = 'd';
const DIM = '#5A554E';

function drawEllipse(grid, cx, cy, rx, ry, ch, co) {
  // Dense parametric sampling for a smooth ellipse.
  const steps = Math.max(120, Math.ceil((rx + ry) * 4));
  for (let i = 0; i < steps; i += 1) {
    const a = (i / steps) * Math.PI * 2;
    grid.set(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), ch, co);
  }
}

function drawHand(grid, cx, cy, rx, ry, angle, length, ch, co) {
  // High-density stepping for smooth hand lines.
  const endX = cx + Math.sin(angle) * rx * length;
  const endY = cy - Math.cos(angle) * ry * length;
  const dist = Math.hypot(endX - cx, endY - cy);
  const steps = Math.max(20, Math.ceil(dist * 3));
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    grid.set(Math.round(cx + (endX - cx) * t), Math.round(cy + (endY - cy) * t), ch, co);
  }
}

function makeClock(cols, rows, time) {
  const grid = new Grid(cols, rows);
  const cx = Math.floor(cols / 2);
  const cy = Math.floor(rows / 2);
  // rx is horizontal radius, ry is vertical (half of rx for terminal aspect).
  const rx = Math.floor((cols - 2) / 2);
  const ry = Math.floor((rows - 2) / 2);

  // Outer ring — the main face outline.
  drawEllipse(grid, cx, cy, rx, ry, '·', ORANGE_KEY);
  // Inner ring — decorative, slightly smaller, dimmer.
  if (rx > 8 && ry > 5) {
    drawEllipse(grid, cx, cy, rx - 2, ry - 1, '·', DIM_KEY);
  }

  // Hour tick marks between the two rings.
  for (let mark = 0; mark < 12; mark += 1) {
    const angle = (mark / 12) * Math.PI * 2;
    const tickChar = mark % 3 === 0 ? '◆' : '·';
    const outerFrac = 0.88;
    grid.set(
      Math.round(cx + Math.sin(angle) * rx * outerFrac),
      Math.round(cy - Math.cos(angle) * ry * outerFrac),
      tickChar,
      IVORY_KEY,
    );
  }

  // Hour numerals — all 12 when there's room, otherwise just 12/3/6/9.
  const NUMERALS = ['12', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'];
  const labelFrac = 0.68;
  for (let n = 0; n < 12; n += 1) {
    if (rx <= 8 && n % 3 !== 0) continue; // skip non-cardinal numerals on small clocks
    const angle = (n / 12) * Math.PI * 2;
    const label = NUMERALS[n];
    const lx = Math.round(cx + Math.sin(angle) * rx * labelFrac - (label.length - 1) / 2);
    const ly = Math.round(cy - Math.cos(angle) * ry * labelFrac);
    grid.text(
      Math.max(1, Math.min(cols - label.length - 1, lx)),
      Math.max(1, Math.min(rows - 2, ly)),
      label,
      n % 3 === 0 ? IVORY_KEY : DIM_KEY,
    );
  }

  // Hour hand — thick.
  const hourAngle = (((time.hour % 12) + time.minute / 60 + time.second / 3600) / 12) * Math.PI * 2;
  drawHand(grid, cx, cy, rx, ry, hourAngle, 0.40, '█', IVORY_KEY);

  // Minute hand — medium.
  const minuteAngle = ((time.minute + time.second / 60) / 60) * Math.PI * 2;
  drawHand(grid, cx, cy, rx, ry, minuteAngle, 0.62, '▓', IVORY_KEY);

  // Seconds dot — small accent at the tip.
  const secondAngle = (time.second / 60) * Math.PI * 2;
  const secFrac = 0.72;
  grid.set(
    Math.round(cx + Math.sin(secondAngle) * rx * secFrac),
    Math.round(cy - Math.cos(secondAngle) * ry * secFrac),
    '◦',
    ORANGE_KEY,
  );

  // Center pivot.
  grid.set(cx, cy, '●', ORANGE_KEY);

  const frame = grid.frame();
  const lines = frame.text.split('\n');
  const colors = frame.color.split('\n');
  return lines.map((line, rowIndex) => {
    const runs = [];
    for (let column = 0; column < line.length; column += 1) {
      const key = colors[rowIndex][column];
      const color = key === ORANGE_KEY ? ORANGE : key === IVORY_KEY ? IVORY : key === DIM_KEY ? DIM : undefined;
      const previous = runs[runs.length - 1];
      if (previous && previous.color === color) previous.text += line[column];
      else runs.push({ text: line[column], color });
    }
    while (runs.length && runs[runs.length - 1].text.trim() === '') runs.pop();
    return runs;
  });
}

export default function Home({ terminalWidth = 80, terminalHeight = 24, timeZone = 'Asia/Kolkata' }) {
  const [time, setTime] = useState(() => getTime(timeZone));
  const [visibleChars, setVisibleChars] = useState(0);
  const wide = terminalWidth >= 110 && terminalHeight >= 32;
  const compact = terminalWidth < 70 || terminalHeight < 24;
  const small = terminalWidth < 50 || terminalHeight < 20;
  const clockCols = wide ? 27 : small ? 13 : compact ? 17 : 25;
  const clockRows = wide ? 16 : small ? 9 : compact ? 11 : 15;
  const width = Math.max(20, terminalWidth - 8);
  const description = 'Developer studying Information Technology at the University of Mumbai, focused on software engineering and machine learning.';
  const compactDescription = 'IT student · software developer.';
  const second = 'I build useful software across civic tech, productivity, and self-hosted systems.';
  const story = compact
    ? ['Prashant Shirke', compactDescription, 'Mumbai, India']
    : ['Prashant Shirke', description, second, 'Mumbai, India'];
  const storyLength = story.reduce((total, segment) => total + segment.length, 0);
  const infoWidth = Math.max(22, Math.min(48, width - clockCols - 6));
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
        return count + 1;
      });
    }, 24);
    return () => clearInterval(timer);
  }, [storyLength]);

  const clock = makeClock(clockCols, clockRows, time);
  const clockView = h(Box, { flexDirection: 'column', alignItems: 'center', flexShrink: 0 },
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
