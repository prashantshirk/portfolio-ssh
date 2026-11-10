import React from 'react';
import { Box, Text } from 'ink';
import { terminalLink } from '../lib/terminalLink.js';

const h = React.createElement;
const LINKS = [
  { label: 'Website', display: 'prashantshirke.me', url: 'https://prashantshirke.me' },
  { label: 'Email', display: 'prashant@prashantshirke.me', url: 'mailto:prashant@prashantshirke.me' },
  { label: 'GitHub', display: 'github.com/prashantshirk', url: 'https://github.com/prashantshirk' },
  { label: 'LinkedIn', display: 'linkedin.com/in/prashantshirkee', url: 'https://linkedin.com/in/prashantshirkee' },
];

export default function Contacts({ themeColor = '#FF4F00', terminalWidth = 80 }) {
  const width = Math.max(20, Math.min(64, terminalWidth - 6));
  const columns = terminalWidth >= 66;
  return h(Box, { width, flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
    h(Text, { bold: true, color: '#F3EBDD' }, 'Links'),
    h(Box, { marginTop: 1, width: columns ? 58 : width, flexDirection: columns ? 'row' : 'column', flexWrap: 'wrap', justifyContent: 'center' },
      ...LINKS.map((link) => h(Box, { key: link.label, width: columns ? 29 : width, flexDirection: 'column', marginTop: 1 },
        h(Text, { color: '#D1CBC2' }, link.label),
        h(Text, { color: themeColor, underline: true }, terminalLink(link.display, link.url))))),
    h(Box, { marginTop: 2 },
      h(Text, { dimColor: true }, '[ctrl+click or cmd+click to open]'))
  );
}
