import React from 'react';
import { Box, Text, useInput } from 'ink';

const h = React.createElement;

const LINKS = [
  { label: 'Website', value: 'https://prashantshirke.me' },
  { label: 'Email', value: 'prashant@prashantshirke.me' },
  { label: 'GitHub', value: 'https://github.com/prashantshirk' },
  { label: 'Server status', value: 'https://prashantshirke.me/server' },
  { label: 'LinkedIn', value: 'https://www.linkedin.com/in/prashantshirkee' },
];

export default function Contacts({ onBack, themeColor = '#E0533C' }) {
  useInput((input, key) => {
    if (key.escape || input === 'b' || input === 'q') onBack();
  });

  return h(
    Box, { flexDirection: 'column', padding: 1, width: 55 },
    h(Text, { bold: true, color: themeColor }, 'Contacts\n──────────────────'),
    ...LINKS.map((l, i) =>
      h(Box, { key: i, flexDirection: 'row', marginBottom: 0 },
        h(Text, { bold: true }, l.label.padEnd(14)),
        h(Text, { color: 'blueBright' }, l.value),
      )
    ),
    h(Box, { marginTop: 1 },
      h(Text, { dimColor: true }, '[esc] back'),
    ),
  );
}


