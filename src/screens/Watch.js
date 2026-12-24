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
  const [videoIndex, setVideoIndex] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [speedMs, setSpeedMs] = useState(260); // Default slow 260ms (~3.8 FPS) for calm, zero-flicker rendering

  const rawData = getVideoData();

  // Support both multi-track playlist and legacy single-track schema
  const playlist = Array.isArray(rawData?.playlist) && rawData.playlist.length > 0
    ? rawData.playlist
    : rawData?.standard
      ? [{ id: 'video-1', title: 'Video 1', durationSec: 5, tiers: rawData }]
      : [];

  const currentVideo = playlist[videoIndex] || playlist[0] || null;

  // Responsive tier selection calibrated for 16:9 aspect ratio at 0.5 char cell aspect
  let tierKey = 'compact';
  if (terminalWidth >= 102 && terminalHeight >= 33 && currentVideo?.tiers?.xlarge) {
    tierKey = 'xlarge'; // 96x27
  } else if (terminalWidth >= 85 && terminalHeight >= 27 && currentVideo?.tiers?.large) {
    tierKey = 'large'; // 80x22
  } else if (terminalWidth >= 68 && terminalHeight >= 22 && currentVideo?.tiers?.standard) {
    tierKey = 'standard'; // 64x18
  } else if (currentVideo?.tiers?.compact) {
    tierKey = 'compact'; // 48x14
  } else if (currentVideo?.tiers?.standard) {
    tierKey = 'standard';
  }

  const tier = currentVideo?.tiers
    ? (currentVideo.tiers[tierKey] || currentVideo.tiers.standard || currentVideo.tiers.compact)
    : null;
  const frames = tier?.frames || [];
  const totalFrames = frames.length || 50;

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
    // Toggle playback speed (Slow: 260ms ~3.8 FPS -> Ultra Slow: 380ms ~2.6 FPS -> Fast: 180ms ~5.5 FPS)
    if (input === 's') {
      setSpeedMs((prev) => (prev === 260 ? 380 : prev === 380 ? 180 : 260));
      return;
    }
    // Switch to next video track
    if (input === 'n' || key.rightArrow) {
      if (playlist.length > 1) {
        setVideoIndex((prev) => (prev + 1) % playlist.length);
        setFrameIndex(0);
      }
      return;
    }
    // Switch to previous video track
    if (input === 'p' || key.leftArrow) {
      if (playlist.length > 1) {
        setVideoIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
        setFrameIndex(0);
      }
      return;
    }
    // Direct track jumping (1, 2, 3...)
    if (['1', '2', '3', '4', '5'].includes(input)) {
      const idx = parseInt(input, 10) - 1;
      if (idx < playlist.length) {
        setVideoIndex(idx);
        setFrameIndex(0);
      }
      return;
    }
  });

  // Reset frame when switching videos
  useEffect(() => {
    setFrameIndex(0);
  }, [videoIndex]);

  // Hide terminal cursor while video is playing to eliminate cursor strobe flicker
  useEffect(() => {
    try { process.stdout?.write?.('\x1b[?25l'); } catch (_) {}
    return () => {
      try { process.stdout?.write?.('\x1b[?25h'); } catch (_) {}
    };
  }, []);

  // Low-cadence, smooth step sequencer with TCP backpressure frame-skipping
  useEffect(() => {
    if (!isPlaying || totalFrames === 0) return;

    const interval = setInterval(() => {
      // Check TCP socket backpressure: drop frame when kernel buffer has queued packets
      if (isStreamBusy && isStreamBusy()) {
        return;
      }

      setFrameIndex((prev) => {
        if (prev + 1 >= totalFrames) {
          // Current video completed -> advance to next video in playlist
          if (playlist.length > 1) {
            setVideoIndex((v) => (v + 1) % playlist.length);
          }
          return 0;
        }
        return prev + 1;
      });
    }, speedMs);

    return () => clearInterval(interval);
  }, [isPlaying, totalFrames, isStreamBusy, playlist.length, speedMs]);

  const currentLines = frames[frameIndex] || [];
  const cols = tier?.cols || 64;
  const rowWidth = Math.min(cols, terminalWidth - 2);

  const totalSec = Math.round((totalFrames * speedMs) / 1000);
  const currentSec = Math.floor((frameIndex * speedMs) / 1000);
  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const barLength = Math.max(3, Math.min(16, Math.floor(rowWidth / 5)));
  const barFilled = Math.round((frameIndex / Math.max(1, totalFrames - 1)) * barLength);
  const progressBar = '━'.repeat(barFilled) + '─'.repeat(Math.max(0, barLength - barFilled));

  const speedLabel = speedMs === 260 ? '3.8fps' : speedMs === 380 ? '2.6fps' : '5.5fps';
  const timeline = `${formatTime(currentSec)}/${formatTime(totalSec)} `;
  const hintSpace = rowWidth - timeline.length - barLength - 6;
  const hintText = [
    `[space] pause  [s] speed (${speedLabel})  ${playlist.length > 1 ? '[←→] switch' : '[r] restart'}`,
    `space pause  s ${speedLabel}  ${playlist.length > 1 ? '←→ switch' : 'r restart'}`,
    `space pause  ${playlist.length > 1 ? '←→ switch' : 'r restart'}`,
    playlist.length > 1 ? '←→ switch' : 'r restart',
  ].find((hint) => hint.length <= hintSpace) || '';

  return h(
    Box,
    {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      width: terminalWidth - 2,
    },
    // Top Bar: Active video title, playlist indicator pills, resolution
    h(
      Box,
      {
        width: rowWidth,
        flexShrink: 0,
        justifyContent: 'space-between',
        alignItems: 'center',
      },
      h(
        Box,
        null,
        h(Text, { bold: true, color: '#F3EBDD' }, `${currentVideo?.title || 'Video'} `),
        playlist.length > 1
          ? h(Text, { color: '#77736F' }, `[${videoIndex + 1}/${playlist.length}]`)
          : null
      ),
      playlist.length > 1 && rowWidth >= 44
        ? h(
            Box,
            null,
            playlist.map((item, idx) => {
              const isCurrent = idx === videoIndex;
              return h(
                Text,
                {
                  key: `tr-${idx}`,
                  color: isCurrent ? themeColor : '#55514D',
                  bold: isCurrent,
                },
                `${idx + 1}:${item.title.split(' ')[0]}${idx < playlist.length - 1 ? ' ' : ''}`
              );
            })
          )
        : null,
      rowWidth >= 64 ? h(Text, { color: themeColor }, `${cols}×${tier?.rows || 18} · 16:9`) : null
    ),
    // ASCII Video Canvas rendered as a single unified text block to prevent Yoga layout churn & line cursor flicker
    h(
      Box,
      {
        width: rowWidth,
        overflow: 'hidden',
      },
      h(Box, { width: cols, flexShrink: 0 }, h(Text, null, currentLines.join('\n')))
    ),
    // Bottom Controls & Timeline Bar
    h(
      Box,
      {
        width: rowWidth,
        flexShrink: 0,
        justifyContent: 'space-between',
        alignItems: 'center',
      },
      h(
        Box,
        null,
        h(Text, { color: themeColor, bold: true }, isPlaying ? '▶ ' : '⏸ '),
        h(Text, { color: '#F3EBDD' }, timeline),
        h(Text, { color: themeColor }, `[${progressBar}]`)
      ),
      h(
        Box,
        null,
        h(Text, { dimColor: true }, hintText)
      )
    )
  );
}
