import './env.js';
import React from 'react';
import { render } from 'ink';
import App from './src/App.js';
import { createRateLimiter } from './src/lib/sessionRateLimiter.js';
import { askAI, GENERAL_CONTEXT, SCOPED_CONTEXT } from './src/lib/aiClient.js';

const rateLimiter = createRateLimiter();

const { unmount } = render(
  React.createElement(App, {
    onQuit: () => {
      unmount();
      process.exit(0);
    },
    rateLimiter,
    askAI,
    scopedContext: SCOPED_CONTEXT,
    generalContext: GENERAL_CONTEXT,
  })
);
