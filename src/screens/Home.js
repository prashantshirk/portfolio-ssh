import React, { useMemo, useRef } from 'react';
import { Box, Text, Transform } from 'ink';
import { renderMissMinutes } from '../components/missMinutes.js';
import { renderDino } from '../components/dino.js';
import { missMinutesScene, playActs } from '../components/missMinutesScene.js';
import { dinoRoutine } from '../components/dinoScene.js';
import { homeLayout } from '../lib/homeLayout.js';

const h = React.createElement;
const CHARS_PER_FRAME = 5;
const TEXT_STYLES = {
  name: { color: '#F3EBDD', bold: true },
  intro: { color: '#D1CBC2' },
  work: { color: '#AAA39A' },
  location: { color: '#77736F' },
  invite: { color: '#F3EBDD' },
};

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

export default function Home({ terminalWidth = 80, terminalHeight = 24, timeZone = 'Asia/Kolkata', themeColor = '#FF5A00', frame = 0, mascot = 'clock' }) {
  const firstFrame = useRef(frame).current;
  const currentSecond = Math.floor(Date.now() / 1000);
  const time = useMemo(() => getTime(timeZone), [timeZone, currentSecond]);
  const visibleChars = (frame - firstFrame) * CHARS_PER_FRAME;
  const isBlue = themeColor === '#38BDF8' || themeColor === '#3498DB';
  const layout = useMemo(() => homeLayout(terminalWidth, terminalHeight), [terminalWidth, terminalHeight]);
  const { stage, blocks, info } = layout;

  const routine = useMemo(() => (mascot === 'dino' ? dinoRoutine(stage) : null), [mascot, stage]);
  const scene = useMemo(
    () => (routine ? playActs(routine, frame, stage) : missMinutesScene(frame, stage)),
    [routine, frame, stage],
  );
  const stageLines = useMemo(
    () => {
      if (!stage.rows) return [];
      return mascot === 'dino' ? renderDino(stage, isBlue, scene) : renderMissMinutes(stage, time, isBlue, scene);
    },
    [stage, time, isBlue, scene, mascot],
  );
  const stageCanvas = useMemo(() => Array(stage.rows).fill(' '.repeat(stage.cols)).join('\n'), [stage]);
  const clockText = [time.hour, time.minute, time.second].map((value) => String(value).padStart(2, '0')).join(':');

  let charsBeforeBlock = 0;
  const infoBlocks = blocks.map(({ kind, text, height, marginTop }) => {
    if (kind === 'time') {
      return h(Box, { key: kind, height, marginTop, alignSelf: layout.direction === 'column' ? 'center' : 'flex-start' },
        h(Text, { color: isBlue ? '#38BDF8' : '#FF5A00' }, clockText));
    }
    const typed = text.slice(0, Math.max(0, visibleChars - charsBeforeBlock));
    charsBeforeBlock += text.length;
    return h(Box, { key: kind, height, marginTop }, h(Text, TEXT_STYLES[kind], typed));
  });

  return h(Box, { width: layout.areaWidth, height: layout.areaHeight, overflow: 'hidden' },
    h(Box, { position: 'absolute', marginTop: layout.stageTop, width: stage.cols, height: stage.rows },
      h(Transform, { transform: (_, row) => stageLines[row] }, stageCanvas)),
    h(Box, { position: 'absolute', marginLeft: info.left, marginTop: info.top, width: layout.infoWidth, height: info.bottom - info.top, flexDirection: 'column' },
      ...infoBlocks));
}
