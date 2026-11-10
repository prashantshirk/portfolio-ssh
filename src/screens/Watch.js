import React, { useEffect, useState, useRef } from 'react';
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

  const rawData = getVideoData();

  // Support both multi-track playlist and legacy single-track schema
  const playlist = Array.isArray(rawData?.playlist) && rawData.playlist.length > 0
    ? rawData.playlist
    : rawData?.standard
      ? [{ id: 'video-1', title: 'Video 1', durationSec: 5, tiers: rawData }]
      : [];

  const currentVideo = playlist[videoIndex] || playlist[0] || null;

  // Responsive tier selection calibrated for 16:9 aspect ratio at 0.5 char cell aspect
  // Standard (64x18) fits comfortably in standard 80x24 terminal with zero vertical scroll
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
      lastTickRef.current = Date.now();
      setIsPlaying((prev) => !prev);
      return;
    }
    if (input === 'r') {
      playheadRef.current = 0;
      lastTickRef.current = Date.now();
      setFrameIndex(0);
      setIsPlaying(true);
      return;
    }
    // Switch to next video track
    if (input === 'n' || key.tab || key.rightArrow) {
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

  const playheadRef = useRef(0);
  const lastTickRef = useRef(Date.now());

  // Reset playhead when switching videos
  useEffect(() => {
    playheadRef.current = 0;
    lastTickRef.current = Date.now();
    setFrameIndex(0);
  }, [videoIndex]);

  // Hide terminal cursor while video is playing to eliminate cursor strobe flicker
  useEffect(() => {
    try { process.stdout?.write?.('\x1b[?25l'); } catch (_) {}
    return () => {
      try { process.stdout?.write?.('\x1b[?25h'); } catch (_) {}
    };
  }, []);

  // Real-time wall-clock playback with TCP socket backpressure frame-skipping
  // Automatically drops frames when network latency/congestion is detected,
  // preventing buffer bloat and burst stutter over slow SSH connections
  useEffect(() => {
    if (!isPlaying || totalFrames === 0) return;
    lastTickRef.current = Date.now();

    const interval = setInterval(() => {
      const now = Date.now();
      const deltaSec = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;

      const dur = currentVideo?.durationSec || 5;
      playheadRef.current += deltaSec;

      // When current video finishes, advance seamlessly to next video in playlist
      if (playheadRef.current >= dur) {
        playheadRef.current = 0;
        if (playlist.length > 1) {
          setVideoIndex((v) => (v + 1) % playlist.length);
        }
        setFrameIndex(0);
        return;
      }

      // If the TCP socket / network buffer is congested, DROP THIS FRAME!
      // The internal playhead has already advanced to the current timestamp,
      // so when the connection clears, we immediately render the current frame
      // instead of playing a delayed backlog of old frames.
      if (isStreamBusy && isStreamBusy()) {
        return; // Drop frame!
      }

      const targetFrame = Math.min(totalFrames - 1, Math.floor((playheadRef.current / dur) * totalFrames));
      setFrameIndex(targetFrame);
    }, 130);

    return () => clearInterval(interval);
  }, [isPlaying, totalFrames, isStreamBusy, playlist.length, currentVideo?.durationSec]);

  const currentLines = frames[frameIndex] || [];
  const cols = tier?.cols || 64;
  const currentSec = Math.floor((frameIndex / totalFrames) * (currentVideo?.durationSec || 5));
  const totalSec = currentVideo?.durationSec || 5;

  const barLength = Math.max(6, Math.min(16, Math.floor(cols / 5)));
  const barFilled = Math.round((frameIndex / Math.max(1, totalFrames - 1)) * barLength);
  const progressBar = '━'.repeat(barFilled) + '─'.repeat(Math.max(0, barLength - barFilled));

  const hintText = cols >= 78
    ? (playlist.length > 1
        ? '[space] pause  [n/←→] switch  [r] restart  [esc] back'
        : '[space] pause  [r] restart  [esc] back')
    : (playlist.length > 1
        ? 'space:pause  n/←→:next  esc:back'
        : 'space:pause  r:restart  esc:back');

  return h(
    Box,
    {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      width: Math.max(20, terminalWidth - 2),
    },
    // Top Bar: Active video title, playlist indicator pills, resolution
    h(
      Box,
      {
        width: cols,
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
      playlist.length > 1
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
      h(Text, { color: themeColor }, `${cols}×${tier?.rows || 18} · 16:9`)
    ),
    // ASCII Video Canvas rendered as a single unified text block to prevent Yoga layout churn & line cursor flicker
    h(
      Box,
      {
        width: cols,
      },
      h(Text, null, currentLines.join('\n'))
    ),
    // Bottom Controls & Timeline Bar
    h(
      Box,
      {
        width: cols,
        justifyContent: 'space-between',
        alignItems: 'center',
      },
      h(
        Box,
        null,
        h(Text, { color: themeColor, bold: true }, isPlaying ? '▶ ' : '⏸ '),
        h(Text, { color: '#F3EBDD' }, `0:0${currentSec}/0:0${totalSec} `),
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
