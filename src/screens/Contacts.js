import React from 'react';
import { Box, Text, useInput } from 'ink';
import MessageForm from '../components/MessageForm.js';

const h = React.createElement;

const LINKS = [
  { label: 'Email', value: 'prashant@prashantshirke.me' },
  { label: 'Website', value: 'https://prashantshirke.me' },
  { label: 'GitHub', value: 'https://github.com/prashantshirk' },
  { label: 'LinkedIn', value: 'https://linkedin.com/in/prashantshirkee' },
];

export default function Contacts({ themeColor = '#FF4F00', terminalWidth = 80, clientIP, isWriting, onWritingChange }) {
  const width = Math.max(30, Math.min(54, terminalWidth - 4));

  useInput((input) => {
    if (input === 'm' && !isWriting) onWritingChange(true);
  });

  if (isWriting) return h(MessageForm, { clientIP, themeColor, width, onClose: () => onWritingChange(false) });

  return h(
    Box,
    {
      width,
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
    },
    h(Text, { bold: true, color: '#F3EBDD' }, "Let's build something"),
    h(Text, { color: '#AAA39A' }, 'AI agents, backend systems or a strange idea.'),
    h(
      Box,
      {
        marginTop: 1,
        flexDirection: 'column',
        width,
      },
      ...LINKS.map((link) =>
        h(
          Box,
          {
            key: link.label,
            flexDirection: 'row',
            marginTop: 1,
          },
          h(Box, { width: 11 }, h(Text, { color: '#D1CBC2', bold: true }, link.label)),
          h(Box, { flexGrow: 1 }, h(Text, { color: themeColor }, link.value))
        )
      )
    ),
    h(
      Box,
      { marginTop: 1, flexDirection: 'column', alignItems: 'center' },
      h(Text, { color: themeColor, bold: true }, 'Press m to message me from here'),
      h(Text, { dimColor: true }, 'Visits are logged: IP and rough location.')
    )
  );
}
