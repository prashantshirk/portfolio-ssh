import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import fs from 'fs';
import Nav from '../components/Nav.js';

const h = React.createElement;

const portrait = fs.readFileSync(new URL('../../ascii/portrait.txt', import.meta.url), 'utf8');
const banner = fs.readFileSync(new URL('../../ascii/banner.txt', import.meta.url), 'utf8');

const NAV_ITEMS = [
  { label: 'Creations', value: 'projects' },
  { label: 'Reflections', value: 'reflections' },
  { label: 'Resume', value: 'resume' },
  { label: 'Contacts', value: 'contacts' },
  { label: 'Ask', value: 'ask' },
];

const wordWrap = (text, maxLength) => {
  const words = text.split(' ');
  let lines = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (!word) continue;
    
    if (currentLine.length + word.length + 1 <= maxLength) {
      if (currentLine.length > 0) {
        currentLine += ' ' + word;
      } else {
        currentLine = word;
      }
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }
  return lines.join('\n');
};

export default function Home({ onNavigate, themeColor = '#E0533C' }) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useInput((input, key) => {
    if (key.rightArrow) {
      setSelectedIndex((prev) => (prev + 1) % NAV_ITEMS.length);
    } else if (key.leftArrow) {
      setSelectedIndex((prev) => (prev - 1 + NAV_ITEMS.length) % NAV_ITEMS.length);
    } else if (key.return) {
      onNavigate(NAV_ITEMS[selectedIndex].value);
    } else if (input === 'q') {
      onNavigate('quit');
    }
  });

  return h(
    Box, { flexDirection: 'column', padding: 1 },
    h(
      Box, { flexDirection: 'row' },
      // left column: ascii portrait
      h(Box, { flexDirection: 'column', width: 62 },
        h(Text, { dimColor: true }, portrait)
      ),
      // right column: banner + bio
      h(Box, { flexDirection: 'column', marginLeft: 2, width: 60 },
        h(Text, { color: themeColor }, banner),

        // Paragraph 1
        h(Box, { marginTop: 1 },
          h(Text, null, wordWrap('is a developer & builder on the internet, building useful & cool products, documenting projects & exploring how technology shapes our future.', 58))
        ),
        
        // Paragraph 2 (Split with dim text)
        h(Box, { marginTop: 1, flexDirection: 'column' },
          h(Text, null, wordWrap('He is currently studying Information Technology at the University of Mumbai, focusing on software engineering & machine learning systems.', 58)),
          h(Text, { dimColor: true }, wordWrap('Previously, Prashant built Brihanmumbai Fix to automate civic complaint pipelines, Sage to dashboard personal productivity, and self-hosted music services on Azure to explore system ops and protocols.', 58))
        ),
        
        // Paragraph 3
        h(Box, { marginTop: 1 },
          h(Text, null, wordWrap('His work sits at the intersection of software engineering, AI, and human systems.', 58))
        ),
        
        // Paragraph 4 + Nav
        h(Box, { marginTop: 1, flexDirection: 'column' },
          h(Text, null, wordWrap('Explore the directories below to learn more \u2193', 58)),
          h(Nav, { items: NAV_ITEMS, activeIndex: selectedIndex, themeColor })
        )
      ),
    ),
    h(Box, { marginTop: 1 },
      h(Text, { dimColor: true }, '[← → to select · enter to open · '),
      h(Text, { color: themeColor, bold: true }, 't'),
      h(Text, { dimColor: true }, ' to change theme · q to quit]')
    ),
  );
}
