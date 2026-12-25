import React from 'react';
import { Text } from 'ink';

const h = React.createElement;

export const cellsOf = (text, color) => [...text].map((ch) => ({ ch, color }));

export function CellRow({ cells }) {
  const runs = [];
  for (const { ch, color } of cells) {
    const last = runs[runs.length - 1];
    if (last && last.color === color) last.text += ch;
    else runs.push({ text: ch, color });
  }
  return h(Text, { wrap: 'truncate' }, ...runs.map(({ text, color }, index) => h(Text, { key: index, color }, text)));
}
