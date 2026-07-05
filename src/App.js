import React, { useState } from 'react';
import { useApp } from 'ink';
import Home from './screens/Home.js';
import Projects from './screens/Projects.js';
import Reflections from './screens/Reflections.js';
import Resume from './screens/Resume.js';
import Contacts from './screens/Contacts.js';

const h = React.createElement;

const SCREENS = {
  projects: Projects,
  reflections: Reflections,
  resume: Resume,
  contacts: Contacts,
};

export default function App() {
  const [screen, setScreen] = useState('home');
  const { exit } = useApp();

  const goBack = () => setScreen('home');

  const handleNavigate = (value) => {
    if (value === 'quit') {
      exit();
      return;
    }
    setScreen(value);
  };

  if (screen === 'home') {
    return h(Home, { onNavigate: handleNavigate });
  }

  const Screen = SCREENS[screen];
  return h(Screen, { onBack: goBack });
}
