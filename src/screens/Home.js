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

function makeClock(cols, rows, time) {
  const grid = new Grid(cols, rows);
  const cx = cols / 2 - 0.5;
  const cy = rows / 2 - 0.5;
  const radius = (cols - 2) / 2;

  // ascii-magic-art's Grid.circle applies a 0.5 row aspect correction so
  // the ring is circular in terminals with cells twice as tall as wide.
  grid.circle(cx, cy, radius, '·', ORANGE_KEY, 0.5);

  // Ivory hour markers and four cardinal numerals.
  for (let mark = 0; mark < 12; mark += 1) {
    const angle = (mark / 12) * Math.PI * 2;
    grid.set(
      Math.round(cx + Math.sin(angle) * radius * 0.84),
      Math.round(cy - Math.cos(angle) * radius * 0.84 * 0.5),
      '·',
      IVORY_KEY,
    );
  }

  const minuteAngle = ((time.minute + time.second / 60) / 60) * Math.PI * 2;
  const hourAngle = (((time.hour % 12) + time.minute / 60 + time.second / 3600) / 12) * Math.PI * 2;
  const hand = (angle, length) => grid.line(
    cx,
    cy,
    cx + Math.sin(angle) * radius * length,
    cy - Math.cos(angle) * radius * length * 0.5,
    '•',
    IVORY_KEY,
  );
  hand(hourAngle, 0.48);
  hand(minuteAngle, 0.76);

  grid.text(Math.round(cx - 1), Math.max(1, Math.round(cy - radius * 0.5 + 1.5)), '12', IVORY_KEY);
  grid.text(Math.min(cols - 2, Math.round(cx + radius - 2)), Math.round(cy), '3', IVORY_KEY);
  grid.text(Math.round(cx), Math.min(rows - 2, Math.round(cy + radius * 0.5 - 1)), '6', IVORY_KEY);
  grid.text(Math.max(1, Math.round(cx - radius + 1)), Math.round(cy), '9', IVORY_KEY);
  grid.set(Math.round(cx), Math.round(cy), '●', ORANGE_KEY);

  const frame = grid.frame();
  const lines = frame.text.split('\n');
  const colors = frame.color.split('\n');
  return lines.map((line, rowIndex) => {
    const runs = [];
    for (let column = 0; column < line.length; column += 1) {
      const key = colors[rowIndex][column];
      const color = key === ORANGE_KEY ? ORANGE : key === IVORY_KEY ? IVORY : undefined;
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
