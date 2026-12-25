import React, { useEffect, useRef, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import { randomSongs, similarSongs } from '../lib/musicLibrary.js';

const h = React.createElement;

const SONGS = 5;
const MATCHES = 4;
const DIM = '#77736F';
const BARS = '▁▂▃▄▅▆▇█';
const REVEAL_TICKS = 3;

const equalizer = (frame) => [0, 1, 2, 3].map((bar) => BARS[Math.floor((Math.sin(frame * 0.55 + bar * 1.9) + 1) * 3.5)]).join('');
const nameOf = ({ title, artist }) => `${title}${artist ? ` · ${artist}` : ''}`;

export default function SongDemo({ frame, themeColor, width }) {
  const [songs, setSongs] = useState([]);
  const [cursor, setCursor] = useState(0);
  const [picked, setPicked] = useState(null);
  const [matches, setMatches] = useState([]);
  const [revealedAt, setRevealedAt] = useState(0);
  const [status, setStatus] = useState('loading');
  const latest = useRef(frame);
  const isMounted = useRef(true);
  latest.current = frame;

  const loadSongs = async () => {
    setStatus('loading');
    setPicked(null);
    const found = await randomSongs(SONGS);
    if (!isMounted.current) return;
    setSongs(found || []);
    setCursor(0);
    setStatus(found?.length ? 'ready' : 'offline');
  };

  const findMatches = async (song) => {
    setStatus('searching');
    setPicked(song);
    setMatches([]);
    const found = await similarSongs(song.id, MATCHES);
    if (!isMounted.current) return;
    setMatches(found || []);
    setRevealedAt(latest.current);
    setStatus(found?.length ? 'ready' : 'unmatched');
  };

  useEffect(() => {
    loadSongs();
    return () => { isMounted.current = false; };
  }, []);

  useInput((input, key) => {
    if (status === 'loading' || status === 'searching' || status === 'offline') return;
    if (key.upArrow) setCursor((at) => (at - 1 + songs.length) % songs.length);
    if (key.downArrow) setCursor((at) => (at + 1) % songs.length);
    if (key.return) findMatches(songs[cursor]);
    if (input === 'r') loadSongs();
  });

  if (status === 'offline') return h(Box, { flexDirection: 'column', width },
    h(Text, null, 'The music server is resting right now.'),
    h(Text, { color: themeColor }, 'See the app: musico.prashantshirke.me'));

  const headline = status === 'searching'
    ? 'Comparing the audio...'
    : status === 'unmatched'
      ? 'No close match for that one. Try another.'
      : picked ? `Sounds like ${picked.title}` : 'Pick a song to see what sounds like it.';
  const revealed = status === 'ready' && picked ? Math.floor((frame - revealedAt) / REVEAL_TICKS) : 0;

  return h(Box, { flexDirection: 'column', width },
    h(Text, { color: DIM, wrap: 'truncate' }, 'Live from my own music server, on mute.'),
    ...Array.from({ length: SONGS }, (_, index) => {
      const song = songs[index];
      const isCursor = song && index === cursor;
      return h(Text, { key: `song-${index}`, wrap: 'truncate', color: isCursor ? themeColor : '#D1CBC2', bold: Boolean(isCursor) },
        song ? `${isCursor ? equalizer(frame) : '    '} ${nameOf(song)}` : status === 'loading' ? '     ...' : ' ');
    }),
    h(Text, null, ' '),
    h(Text, { wrap: 'truncate', bold: true }, headline),
    ...Array.from({ length: MATCHES }, (_, index) => {
      const match = picked && index < revealed ? matches[index] : null;
      const corner = index === matches.length - 1 ? '╰──◆' : '├──◆';
      return h(Text, { key: `match-${index}`, wrap: 'truncate' },
        match ? h(Text, { color: themeColor }, `${corner} `) : ' ',
        match ? nameOf(match) : '');
    }),
    h(Text, { color: DIM, wrap: 'truncate' }, '↑↓ choose · enter match · r new songs'),
    h(Text, { color: themeColor, wrap: 'truncate' }, 'The app: musico.prashantshirke.me'));
}
