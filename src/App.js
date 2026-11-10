import React, { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import Nav from './components/Nav.js';
import Butterfly from './components/Butterfly.js';
import LoadingScreen from './components/LoadingScreen.js';
import Home from './screens/Home.js';
import Projects from './screens/Projects.js';
import Contacts from './screens/Contacts.js';
import Watch from './screens/Watch.js';
import Ask from './screens/Ask.js';
import useTerminalSize from './lib/useTerminalSize.js';
import { DEFAULT_TIME_ZONE, lookupVisitorTimeZone } from './lib/visitorTimeZone.js';

const h = React.createElement;
const NAV_ITEMS = [
  { label: 'About', value: 'about' },
  { label: 'Links', value: 'links' },
  { label: 'Projects', value: 'projects' },
  { label: 'Watch', value: 'watch' },
  { label: 'Ask', value: 'ask' },
];
const THEME_COLORS = ['#FF5A00', '#38BDF8'];

export default function App({ onQuit, rateLimiter, askAI, scopedContext, generalContext, clientIP, isStreamBusy }) {
  const [screen, setScreen] = useState('about');
  const [isProjectOpen, setIsProjectOpen] = useState(false);
  const [themeColor, setThemeColor] = useState(THEME_COLORS[0]);
  const [loading, setLoading] = useState(true);
  const [constructionFrame, setConstructionFrame] = useState(0);
  const [timeZone, setTimeZone] = useState(DEFAULT_TIME_ZONE);
  const { width, height } = useTerminalSize();

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 720);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    let active = true;
    lookupVisitorTimeZone(clientIP)
      .then((zone) => {
        if (active) setTimeZone(zone || DEFAULT_TIME_ZONE);
      })
      .catch(() => {
        if (active) setTimeZone(DEFAULT_TIME_ZONE);
      });
    return () => { active = false; };
  }, [clientIP]);

  // Redraw loop: smooth 105ms (~9.5 FPS) with automatic TCP socket backpressure frame-skipping
  // Paused on 'watch' screen so the video player's dedicated timer has full control without dual-timer collisions
  useEffect(() => {
    if (screen === 'watch') return;
    const timer = setInterval(() => {
      if (isStreamBusy && isStreamBusy()) {
        return; // drop frame when client's network buffer is lagging
      }
      setConstructionFrame((frame) => frame + 1);
    }, 105);
    return () => clearInterval(timer);
  }, [isStreamBusy, screen]);

  useInput((input, key) => {
    if ((key.ctrl && input === 'c') || (input === 'q' && screen !== 'ask')) {
      onQuit();
      return;
    }
    if (input === 't' && screen !== 'ask') {
      setThemeColor((prev) => THEME_COLORS[(THEME_COLORS.indexOf(prev) + 1) % THEME_COLORS.length]);
      return;
    }
    // Only switch tabs with Left/Right arrows on non-input screens when not inside project details or video player
    if (key.tab || (screen !== 'ask' && screen !== 'watch' && !(screen === 'projects' && isProjectOpen) && (key.leftArrow || key.rightArrow))) {
      const current = Math.max(0, NAV_ITEMS.findIndex((item) => item.value === screen));
      const forward = key.tab ? !key.shift : key.rightArrow;
      const next = (current + (forward ? 1 : -1) + NAV_ITEMS.length) % NAV_ITEMS.length;
      setScreen(NAV_ITEMS[next].value);
      setIsProjectOpen(false);
      return;
    }
    if (key.escape || (key.backspace && screen !== 'ask')) {
      setScreen('about');
      setIsProjectOpen(false);
      return;
    }
  });

  const handleNavigate = (value) => {
    setIsProjectOpen(false);
    return value === 'quit' ? onQuit() : setScreen(value);
  };
  const onBypassUnlocked = () => setThemeColor('#38BDF8');
  const screenProps = {
    onNavigate: handleNavigate,
    onBack: () => {
      setIsProjectOpen(false);
      setScreen('about');
    },
    onProjectOpenChange: setIsProjectOpen,
    themeColor,
    terminalWidth: width,
    terminalHeight: height,
    rateLimiter,
    askAI,
    scopedContext,
    generalContext,
    onBypassUnlocked,
    isStreamBusy,
    timeZone,
  };
  const content = screen === 'about'
    ? h(Home, screenProps)
    : screen === 'links'
      ? h(Contacts, screenProps)
      : screen === 'projects'
        ? h(Projects, screenProps)
        : screen === 'watch'
          ? h(Watch, screenProps)
          : h(Ask, screenProps);

  if (loading) return h(Box, { width, height, padding: 1, flexDirection: 'column', overflow: 'hidden' },
    h(LoadingScreen, { width: Math.max(20, width - 2), height: Math.max(8, height - 2), themeColor }));

  const activeIndex = Math.max(0, NAV_ITEMS.findIndex((item) => item.value === screen));
  return h(Box, { width, height, paddingX: 1, paddingY: 0, flexDirection: 'column', overflow: 'hidden' },
    h(Nav, { items: NAV_ITEMS, activeIndex, themeColor, width: Math.max(20, width - 2), constructionFrame }),
    h(Box, { width: Math.max(20, width - 2), flexDirection: 'column', flexGrow: 1, overflow: 'hidden' },
      h(Box, { width: Math.max(20, width - 2), flexDirection: 'column', flexGrow: 1, justifyContent: 'center', alignItems: 'center' }, content),
      screen === 'watch' ? null : h(Butterfly, { width: Math.max(20, width - 2), height: Math.max(6, height - 3), screen, frame: constructionFrame, themeColor })),
    h(Box, { width: Math.max(20, width - 2), flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
      h(Box, { flexGrow: 1 }, h(Text, { color: '#77736F' }, 'v3.0.0')),
      width >= 54 ? h(Box, { flexDirection: 'row', justifyContent: 'center' },
        h(Text, { color: themeColor, bold: true }, '←→'),
        h(Text, { color: '#77736F' }, ' navigate   '),
        h(Text, { color: themeColor, bold: true }, 't'),
        h(Text, { color: '#77736F' }, ' theme   '),
        h(Text, { color: themeColor, bold: true }, 'q'),
        h(Text, { color: '#77736F' }, ' quit')) : null,
      h(Box, { flexGrow: 1, justifyContent: 'flex-end' })));
}
