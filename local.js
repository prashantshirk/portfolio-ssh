import './env.js';
import React from 'react';
import { render } from 'ink';

import App from './src/App.js';

const { unmount } = render(
  React.createElement(App, {
    onQuit: () => {
      unmount();
      process.exit(0);
    },
  })
);

