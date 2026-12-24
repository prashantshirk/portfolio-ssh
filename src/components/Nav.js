import React from 'react';
import { Box, Text } from 'ink';

const h = React.createElement;

const LED_VIEWPORT_WIDTH = 20;
const LED_TRACK = 'Under construction        ';

function getLedSlice(frame) {
  const step = Math.floor(frame / 3);
  const len = LED_TRACK.length;
  const start = ((step % len) + len) % len;
  let inner = '';
  for (let i = 0; i < LED_VIEWPORT_WIDTH; i += 1) {
    inner += LED_TRACK[(start + i) % len];
  }
  return inner;
}

export default function Nav({ items, activeIndex, themeColor = '#E0533C', width, constructionFrame = 0 }) {
  const labelWidth = items.reduce((sum, item) => sum + item.label.length, 0);
  const gaps = items.length - 1;
  if (width < labelWidth + gaps) {
    return h(Box, { marginTop: 1, width, flexShrink: 0 },
      h(Text, { wrap: 'truncate' },
        h(Text, { color: themeColor, bold: true }, items[activeIndex].label),
        h(Text, { color: '#77736F' }, ` ${activeIndex + 1}/${items.length}`)));
  }
  const gap = width >= labelWidth + 3 * gaps ? '   ' : ' ';
  const children = items.flatMap((item, idx) => {
    const selected = idx === activeIndex;
    return [
      h(Text, { key: item.value, color: selected ? themeColor : '#77736F', bold: selected }, item.label),
      idx === items.length - 1 ? null : h(Text, { key: `${item.value}-space`, color: '#55514D' }, gap),
    ].filter(Boolean);
  });
  return h(Box, { marginTop: 1, width, flexShrink: 0, justifyContent: 'space-between', flexDirection: 'row' },
    h(Text, null, ...children),
    width >= 70 ? h(Box, { width: LED_VIEWPORT_WIDTH + 2, justifyContent: 'center' },
      h(Text, null,
        h(Text, { color: '#77736F', bold: true }, '['),
        h(Text, { color: themeColor, bold: true }, getLedSlice(constructionFrame)),
        h(Text, { color: '#77736F', bold: true }, ']'))) : null);
}
