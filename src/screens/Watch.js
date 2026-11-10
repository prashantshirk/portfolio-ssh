import React, { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const h = React.createElement;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.resolve(__dirname, '../assets/videoData.json');

let CACHED_VIDEO_DATA = null;
function getVideoData() {
  if (!CACHED_VIDEO_DATA) {
    try {
      const raw = fs.readFileSync(dataPath, 'utf8');
      CACHED_VIDEO_DATA = JSON.parse(raw);
    } catch (_) {
      CACHED_VIDEO_DATA = null;
    }
  }
  return CACHED_VIDEO_DATA;
}

export default function Watch({
  onBack,
  themeColor = '#FF5A00',
  terminalWidth = 80,
  terminalHeight = 24,
  isStreamBusy,
}) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);

  const videoData = getVideoData();

  useInput((input, key) => {
    if (key.escape || input === 'b') {
      onBack();
      return;
    }
    if (input === ' ') {
      setIsPlaying((prev) => !prev);
      return;
    }
    if (input === 'r') {
      setFrameIndex(0);
      setIsPlaying(true);
      return;
    }
  });

  // Pick responsive tier calibrated for 16:9 aspect ratio at 0.5 char aspect ratio
  let tierKey = 'standard';
  if (terminalWidth >= 96 && terminalHeight >= 30) {
    tierKey = 'large';
  } else if (terminalWidth < 68 || terminalHeight < 22) {
    tierKey = 'compact';
  }

  const tier = videoData ? videoData[tierKey] || videoData.standard : null;
  const frames = tier?.frames || [];
  const totalFrames = frames.length || 50;

  useEffect(() => {
    if (!isPlaying || totalFrames === 0) return;
    const interval = setInterval(() => {
      if (isStreamBusy && isStreamBusy()) {
        return; // drop frame during network congestion
      }
      setFrameIndex((prev) => (prev + 1) % totalFrames);
    }, 100); // 10 FPS = 50 frames over 5 seconds
    return () => clearInterval(interval);
  }, [isPlaying, totalFrames, isStreamBusy]);

  const currentLines = frames[frameIndex] || [];
  const cols = tier?.cols || 56;
  const currentSec = Math.floor((frameIndex / totalFrames) * 5);
  const barFilled = Math.round((frameIndex / (totalFrames - 1)) * 14);
  const progressBar = '━'.repeat(barFilled) + '─'.repeat(Math.max(0, 14 - barFilled));

  return h(
    Box,
    {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      width: Math.max(20, terminalWidth - 2),
    },
    h(
      Box,
      {
        width: cols,
        justifyContent: 'space-between',
        marginBottom: 1,
      },
      h(Text, { bold: true, color: '#F3EBDD' }, 'ASCII Video Player'),
      h(Text, { color: themeColor }, `${cols}×${tier?.rows || 16} · 16:9`)
    ),
    h(
      Box,
      {
        flexDirection: 'column',
        width: cols,
      },
      ...currentLines.map((line, idx) =>
        h(Text, { key: `vl-${idx}` }, line)
      )
    ),
    h(
      Box,
      {
        width: cols,
        marginTop: 1,
        justifyContent: 'space-between',
        alignItems: 'center',
      },
      h(
        Box,
        null,
        h(Text, { color: themeColor, bold: true }, isPlaying ? '▶ ' : '⏸ '),
        h(Text, { color: '#F3EBDD' }, `0:0${currentSec} / 0:05 `),
        h(Text, { color: themeColor }, `[${progressBar}]`)
      ),
      h(
        Box,
        null,
        h(Text, { dimColor: true }, '[space] pause  [r] restart  [esc] back')
      )
    )
  );
}
