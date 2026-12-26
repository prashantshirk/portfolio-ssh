import React, { useEffect, useState } from 'react';
import { Box, Text, useInput } from 'ink';
import Nav from './components/Nav.js';
// import Butterfly from './components/Butterfly.js';
import LoadingScreen from './components/LoadingScreen.js';
import Home from './screens/Home.js';
import Projects from './screens/Projects.js';
import Contacts from './screens/Contacts.js';
// import Watch from './screens/Watch.js';
import Ask from './screens/Ask.js';
import useTerminalSize from './lib/useTerminalSize.js';
import { pickMascot } from './lib/mascot.js';
import { DEFAULT_TIME_ZONE, lookupVisitorTimeZone } from './lib/visitorTimeZone.js';

const h = React.createElement;
const NAV_ITEMS = [
  { label: 'About', value: 'about' },
  { label: 'Links', value: 'links' },
  { label: 'Projects', value: 'projects' },
  { label: 'Ask', value: 'ask' },
  // { label: 'Watch', value: 'watch' },
];
const THEME_COLORS = ['#FF5A00', '#38BDF8'];

const HINTS = {
  arrows: { key: '←→', label: 'navigate', short: 'nav' },
  home: { key: 'esc/h', label: 'home' },
  escHome: { key: 'esc', label: 'home' },
  escBack: { key: 'esc', label: 'back' },
  hHome: { key: 'h', label: 'home' },
  tab: { key: 'tab', label: 'next' },
  theme: { key: 't', label: 'theme' },
  quit: { key: 'q', label: 'quit' },
  message: { key: 'm', label: 'message me', short: 'message' },
  next: { key: 'enter', label: 'continue' },
  cancel: { key: 'esc', label: 'close' },
};

function getFooterHints(screen, isProjectOpen, isWriting) {
  if (isWriting) return [HINTS.next, HINTS.cancel];
  if (screen === 'links') return [HINTS.message, HINTS.arrows, HINTS.quit];
  if (screen === 'ask') return [HINTS.tab, HINTS.escHome];
  if (screen === 'watch') return [HINTS.home, HINTS.tab, HINTS.theme, HINTS.quit];
  if (screen === 'projects' && isProjectOpen) return [HINTS.escBack, HINTS.hHome, HINTS.tab, HINTS.theme, HINTS.quit];
  return [HINTS.arrows, HINTS.theme, HINTS.quit];
}

function fitFooterHints(hints, width) {
  const measure = (list, gap) => list.reduce((sum, { key, label }) => sum + key.length + 1 + label.length, gap * (list.length - 1));
  if (measure(hints, 3) <= width) return { hints, gap: 3 };
  let fitted = hints.map((hint) => ({ ...hint, label: hint.short || hint.label }));
  for (const dropped of ['t', 'q', 'tab']) {
    if (measure(fitted, 2) <= width) break;
    fitted = fitted.filter(({ key }) => key !== dropped);
  }
  return { hints: fitted, gap: 2 };
}

export default function App({ onQuit, rateLimiter, askAI, scopedContext, generalContext, clientIP, isStreamBusy }) {
  const [screen, setScreen] = useState('about');
  const [isProjectOpen, setIsProjectOpen] = useState(false);
  const [isWriting, setIsWriting] = useState(false);
  const [themeColor, setThemeColor] = useState(THEME_COLORS[0]);
  const [loading, setLoading] = useState(true);
  const [constructionFrame, setConstructionFrame] = useState(0);
  const [mascot] = useState(pickMascot);
  const [timeZone, setTimeZone] = useState(DEFAULT_TIME_ZONE);
  const [askHistory, setAskHistory] = useState([]);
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
    if ((key.ctrl && input === 'c') || (input === 'q' && screen !== 'ask' && !isWriting)) {
      onQuit();
      return;
    }
    if (isWriting) return;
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
    if (key.escape && screen === 'projects' && isProjectOpen) return;
    if (key.escape || ((key.backspace || input === 'h') && screen !== 'ask')) {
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
    isWriting,
    onWritingChange: setIsWriting,
    clientIP,
    themeColor,
    terminalWidth: width,
    terminalHeight: height,
    rateLimiter,
    askAI,
    askHistory,
    onAskHistoryChange: setAskHistory,
    scopedContext,
    generalContext,
    onBypassUnlocked,
    isStreamBusy,
    timeZone,
    mascot,
    frame: constructionFrame,
  };
  const content = screen === 'about'
    ? h(Home, screenProps)
    : screen === 'links'
      ? h(Contacts, screenProps)
      : screen === 'projects'
        ? h(Projects, screenProps)
        // : screen === 'watch'
        //   ? h(Watch, screenProps)
        : h(Ask, screenProps);

  if (loading) return h(Box, { width, height, padding: 1, flexDirection: 'column', overflow: 'hidden' },
    h(LoadingScreen, { width: Math.max(20, width - 2), height: Math.max(8, height - 2), themeColor }));

  const activeIndex = Math.max(0, NAV_ITEMS.findIndex((item) => item.value === screen));
  const innerWidth = width - 2;
  const version = width >= 54 ? 'v3.0.0 ' : '';
  const footer = fitFooterHints(getFooterHints(screen, isProjectOpen, isWriting), innerWidth - version.length);
  return h(Box, { width, height, paddingX: 1, paddingY: 0, flexDirection: 'column', overflow: 'hidden' },
    h(Nav, { items: NAV_ITEMS, activeIndex, themeColor, width: innerWidth, constructionFrame }),
    h(Box, { width: innerWidth, flexDirection: 'column', flexGrow: 1, overflow: 'hidden' },
      h(Box, { width: innerWidth, flexDirection: 'column', flexGrow: 1, justifyContent: 'center', alignItems: 'center' }, content),
      // screen === 'watch' ? null : h(Butterfly, { width: Math.max(20, width - 2), height: Math.max(6, height - 3), screen, frame: constructionFrame, themeColor }),
      ),
    h(Box, { width: innerWidth, flexDirection: 'row', alignItems: 'center', flexShrink: 0 },
      h(Box, { flexGrow: 1 }, version ? h(Text, { color: '#77736F' }, version) : null),
      h(Text, { wrap: 'truncate' }, ...footer.hints.flatMap(({ key, label }, idx) => [
        h(Text, { key, color: themeColor, bold: true }, key),
        h(Text, { key: `${key}-label`, color: '#77736F' }, ` ${label}${idx < footer.hints.length - 1 ? ' '.repeat(footer.gap) : ''}`),
      ])),
      h(Box, { flexGrow: 1, justifyContent: 'flex-end' })));
}
