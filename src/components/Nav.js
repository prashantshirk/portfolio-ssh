import React from 'react';
import { Box, Text } from 'ink';

const h = React.createElement;

// items: [{ label, value }]
export default function Nav({ items, activeIndex, themeColor = '#E0533C' }) {
  const children = items.map((item, idx) => {
    const isSelected = idx === activeIndex;
    const spacing = idx === items.length - 1 ? '' : '  ';
    const displayLabel = (isSelected ? '✦ ' : '  ') + item.label;
    return h(
      Text,
      { key: item.value, color: isSelected ? themeColor : 'white', bold: isSelected },
      displayLabel + spacing
    );
  });

  return h(
    Box,
    { marginTop: 1 },
    h(Text, null, ...children)
  );
}
