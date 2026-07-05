// Preview the TUI directly in your own terminal - no SSH involved.
// Usage: node local.js
import React from 'react';
import { render } from 'ink';
import App from './src/App.js';

render(React.createElement(App));
