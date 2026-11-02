import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';

const h = React.createElement;

const cleanText = (str) => (str || '').replace(/\s+/g, ' ').trim();

const wrapText = (text, width) => {
  const lines = [];
  let line = '';

  for (const word of text.split(' ')) {
    if (!word) continue;
    if (line && line.length + word.length + 1 > width) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }

  if (line) lines.push(line);
  return lines;
};

export default function Resume({ onBack, themeColor = '#E0533C', terminalWidth = 80, terminalHeight = 24 }) {
  const width = Math.max(20, Math.min(55, terminalWidth - 2));
  const textWidth = Math.max(18, width - 2);
  const visibleHeight = Math.max(6, terminalHeight - 11);
  const [scrollOffset, setScrollOffset] = useState(0);

  const bio = cleanText('B.Sc. Information Technology student (Class of 2025) at Rajiv Gandhi College, Navi Mumbai. Focuses on full-stack web development, API integrations, and systems infrastructure.');
  const projects = cleanText('Key projects built include Brihanmumbai Fix (AI civic complaints platform), Personal Telegram Agent (self-hosted second brain bot), TermSprint (in-browser Linux VM platform), CertGen (bulk certificate generator), and Musico PWA.');
  const lines = [
    { text: 'Resume', kind: 'title' },
    { text: '──────────────────', kind: 'rule' },
    { text: '', kind: 'normal' },
    { text: 'Education', kind: 'section' },
    { text: 'Rajiv Gandhi College, Vashi', kind: 'normal' },
    { text: 'B.Sc. Information Technology (2022 - 2025)', kind: 'dim' },
    { text: '', kind: 'normal' },
    { text: 'About Me', kind: 'section' },
    ...wrapText(bio, textWidth).map((text) => ({ text, kind: 'normal' })),
    { text: '', kind: 'normal' },
    { text: 'Creations / Projects', kind: 'section' },
    ...wrapText(projects, textWidth).map((text) => ({ text, kind: 'normal' })),
    { text: '', kind: 'normal' },
    { text: 'Skills', kind: 'section' },
    { text: '- Python, JavaScript, C++', kind: 'dim' },
    { text: '- React, Next.js, Flask, MongoDB', kind: 'dim' },
    { text: '- Azure Cloud, Cloudflare, Docker, Render', kind: 'dim' },
    { text: '', kind: 'normal' },
    { text: 'Full resume / PDF → prashantshirke.me', kind: 'normal' },
  ];

  const maxOffset = Math.max(0, lines.length - visibleHeight);
  const safeOffset = Math.min(scrollOffset, maxOffset);
  const visibleLines = lines.slice(safeOffset, safeOffset + visibleHeight);

  useInput((input, key) => {
    if (key.escape || input === 'b' || input === 'q') {
      onBack();
    } else if (key.upArrow || input === 'k') {
      setScrollOffset((offset) => Math.max(0, Math.min(maxOffset, offset - 1)));
    } else if (key.downArrow || input === 'j') {
      setScrollOffset((offset) => Math.max(0, Math.min(maxOffset, offset + 1)));
    } else if (key.pageUp) {
      setScrollOffset((offset) => Math.max(0, offset - visibleHeight));
    } else if (key.pageDown) {
      setScrollOffset((offset) => Math.min(maxOffset, offset + visibleHeight));
    }
  });

  return h(
    Box,
    { flexDirection: 'column', padding: 1, width, overflow: 'hidden' },
    ...visibleLines.map((line, index) => h(Text, {
      key: `${safeOffset + index}-${line.text}`,
      color: line.kind === 'title' || line.kind === 'rule' ? themeColor : undefined,
      bold: line.kind === 'title' || line.kind === 'section',
      dimColor: line.kind === 'dim',
    }, line.text)),
    maxOffset > 0 ? h(Box, { marginTop: 1 },
      h(Text, { dimColor: true }, `↑/↓ scroll · ${safeOffset + 1}-${Math.min(safeOffset + visibleHeight, lines.length)} of ${lines.length}`)
    ) : null
  );
}
