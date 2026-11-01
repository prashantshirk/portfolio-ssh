import React, { useEffect, useState } from 'react';
import { Box, Text } from 'ink';

const h = React.createElement;
const SPINNER = ['⣟', '⣯', '⣷', '⣾', '⣽', '⣻', '⢿', '⡿'];

export default function LoadingScreen({ width, height, themeColor }) {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrame((current) => (current + 1) % SPINNER.length);
    }, 80);

    return () => clearInterval(timer);
  }, []);

  return h(
    Box,
    { width, height, flexDirection: 'column', justifyContent: 'center', alignItems: 'center' },
    h(Text, { color: themeColor, bold: true }, `${SPINNER[frame]}  Loading portfolio...`),
    h(Box, { marginTop: 1 },
      h(Text, { dimColor: true }, 'SSH SESSION · PRASHANT SHIRKE')
    )
  );
}
