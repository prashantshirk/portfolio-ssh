import React, { useState } from 'react';
import { useInput } from 'ink';
import Home from './screens/Home.js';
import Projects from './screens/Projects.js';
import Reflections from './screens/Reflections.js';
import Resume from './screens/Resume.js';
import Contacts from './screens/Contacts.js';
import Ask from './screens/Ask.js';

const h = React.createElement;

const SCREENS = {
  projects: Projects,
  reflections: Reflections,
  resume: Resume,
  contacts: Contacts,
  ask: Ask,
};

const THEME_COLORS = [
  '#E0533C', // Orange (Original)
  '#3498DB', // Blue
  '#2ECC71', // Green
  '#9B59B6', // Purple
  '#F1C40F', // Yellow
  '#1ABC9C', // Teal
  '#E91E63', // Pink
];

export default function App({ onQuit, rateLimiter, askAI, scopedContext, generalContext }) {
  const [screen, setScreen] = useState('home');
  const [themeColor, setThemeColor] = useState('#E0533C');

  useInput((input, key) => {
    if (key.ctrl && input === 'c') {
      onQuit();
    }
    if (input === 't' && screen !== 'ask') {
      setThemeColor((prev) => {
        const idx = THEME_COLORS.indexOf(prev);
        return THEME_COLORS[(idx + 1) % THEME_COLORS.length];
      });
    }
  });

  const onBypassUnlocked = () => setThemeColor('#3498DB');

  const goBack = () => setScreen('home');

  const handleNavigate = (value) => {
    if (value === 'quit') {
      onQuit();
      return;
    }
    setScreen(value);
  };

  if (screen === 'home') {
    return h(Home, { onNavigate: handleNavigate, themeColor });
  }

  const Screen = SCREENS[screen];
  return h(Screen, { onBack: goBack, themeColor, rateLimiter, askAI, scopedContext, generalContext, onBypassUnlocked });
}
