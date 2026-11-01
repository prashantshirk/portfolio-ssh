import React from 'react';
import { Box, Text } from 'ink';

const h = React.createElement;

const CONSTRUCTION_FRAMES = [
  '[  Under construction  ]',
  '[ Under construction ]',
  '[Under construction]',
  '[ Under construction ]',
];

export default function Nav({ items, activeIndex, themeColor = '#E0533C', width, constructionFrame = 0 }) {
  const children = items.flatMap((item, idx) => {
    const selected = idx === activeIndex;
    return [
      h(Text, { key: item.value, color: selected ? themeColor : '#77736F', bold: selected }, item.label),
      idx === items.length - 1 ? null : h(Text, { key: `${item.value}-space`, color: '#55514D' }, '   '),
    ].filter(Boolean);
  });
  return h(Box, { marginTop: 1, width, justifyContent: 'space-between', flexDirection: 'row' },
    h(Text, null, ...children),
    width >= 70 ? h(Box, { width: 27, justifyContent: 'center' },
      h(Text, { color: themeColor, bold: true }, CONSTRUCTION_FRAMES[constructionFrame % CONSTRUCTION_FRAMES.length])) : null);
}
