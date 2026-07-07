import React from 'react';
import { Box, Text, useInput } from 'ink';

const h = React.createElement;

const cleanText = (str) => {
  if (!str) return '';
  return str.replace(/\s+/g, ' ').trim();
};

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

export default function Resume({ onBack, themeColor = '#E0533C' }) {
  useInput((input, key) => {
    if (key.escape || input === 'b' || input === 'q') onBack();
  });

  const bio = 'B.Sc. Information Technology student (Class of 2025) at Rajiv Gandhi College, Navi Mumbai. Focuses on full-stack web development, API integrations, and systems infrastructure.';
  const projects = 'Key projects built include Brihanmumbai Fix (AI civic complaints pipeline), Sage (AI productivity dashboard), and a self-hosted Navidrome/Feishin music stack running on Azure VMs.';

  return h(
    Box, { flexDirection: 'column', padding: 1, width: 55 },
    h(Text, { bold: true, color: themeColor }, 'Resume\n──────────────────'),

    h(Box, { marginTop: 1, flexDirection: 'column' },
      h(Text, { bold: true }, 'Education'),
      h(Text, null, 'Rajiv Gandhi College, Vashi'),
      h(Text, { dimColor: true }, 'B.Sc. Information Technology (2022 - 2025)')
    ),
    h(Box, { marginTop: 1, flexDirection: 'column' },
      h(Text, { bold: true }, 'About Me'),
      h(Text, null, wordWrap(cleanText(bio), 53))
    ),
    h(Box, { marginTop: 1, flexDirection: 'column' },
      h(Text, { bold: true }, 'Creations / Projects'),
      h(Text, null, wordWrap(cleanText(projects), 53))
    ),
    h(Box, { marginTop: 1, flexDirection: 'column' },
      h(Text, { bold: true }, 'Skills'),
      h(Text, { dimColor: true }, '- Python, JavaScript, C++'),
      h(Text, { dimColor: true }, '- React, Next.js, Flask, MongoDB'),
      h(Text, { dimColor: true }, '- Azure Cloud, Cloudflare, Docker, Render')
    ),
    h(Box, { marginTop: 2, flexDirection: 'column' },
      h(Text, null, 'Full resume / PDF \u2192 prashantshirke.me'),
      h(Box, { marginTop: 1 },
        h(Text, { dimColor: true }, '[esc] back')
      )
    )
  );
}
