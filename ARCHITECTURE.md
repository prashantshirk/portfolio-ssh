# System Architecture: SSH Portfolio TUI

This document outlines the architecture, file structure, execution flow, and implementation details of the SSH Portfolio Terminal User Interface (TUI).

---

## 1. High-Level Overview

The system is a self-hosted, read-only SSH daemon that renders a React-based interactive terminal user interface directly onto incoming SSH client terminal streams. 

```mermaid
graph TD
    Client[SSH Client Client Term] -->|ssh connection| Server[SSH Daemon server.js]
    Server -->|accept auth| ClientSession[SSH Client Session]
    ClientSession -->|negotiate PTY| StreamRef[Client Socket Stream]
    StreamRef -->|detect TERM| ColorDepth[Color Depth Helper]
    StreamRef -->|pipe input & output| InkEngine[React Ink Engine]
    InkEngine -->|mount| App[App.js App Router]
    App -->|renders| Home[Home.js Static Screen]
    App -->|press 't'| ThemeColor[Theme Color State]
    Home -->|navigate| Screens[Projects / Reflections / Resume / Contacts]
    ClientSession -->|disconnect| CloseHandler[Clean Unmount & GC]
```

Unlike traditional web-based portfolios, this is a native CLI application accessed entirely via standard ssh commands (e.g., `ssh -p 22 prashantshirke.me`).

---

## 2. Key Architectural Concepts

### V8 React Reconciler for CLI (Ink)
The layout, state, and key bindings are built using **React** via the **Ink** layout engine. Ink translates React component trees into terminal escape codes (ANSI sequences) and writes them to the client output stream.

### Multi-Tenant Single Process
The server runs as a single persistent Node.js process. When a user connects over SSH:
- A new socket stream is created.
- A **separate, isolated React Ink render engine instance** is mounted specifically for that socket stream.
- When the client disconnects, their React tree is unmounted, and V8 garbage-collects their state, preventing cross-tenant data leaks and keeping memory overhead low.

### Secure Sandbox Gateway
The SSH daemon operates in a **zero-execution sandbox**:
- All authentication requests are automatically accepted (`ctx.accept()`) to allow public anonymous access.
- Subsystems like `exec` (command execution) and `sftp` (file transfer) are explicitly rejected.
- Clients are dropped straight into the TUI. Since no shell processes (`/bin/bash` or `sh`) are ever spawned, there is no command-injection surface.

---

## 3. Directory & File Structure

The workspace is organized into separate layers for daemon initialization, screens, components, and static visual assets:

```
portfolio-ssh/
├── local.js                   # Entry point for local development (runs in current PTY)
├── server.js                  # Entry point for SSH server (listens on port 2222)
├── env.js                     # Environment variable setup (forces Chalk colors)
├── keys/                      # Contains host keys for SSH encryption (git-ignored)
│   └── host_key               # Private key used for daemon handshake
├── ascii/                     # Raw text files containing ASCII assets
│   ├── banner.txt             # Logo header on the home screen
│   └── portrait.txt           # Braille-based ASCII face portrait
└── src/
    ├── App.js                 # App router, theme provider, and key watchers
    ├── components/
    │   └── Nav.js             # Horizontal directory navigation tabs
    └── screens/
        ├── Home.js            # Home screen displaying portrait, bio, and navigation
        ├── Projects.js        # Creations list with nested detail views
        ├── Reflections.js     # Thoughts directory with nested read views
        ├── Resume.js          # Structured resume detail view
        └── Contacts.js        # List of social links and email details
```

---

## 4. Feature Implementation Details

### A. Dynamic Client Color Depth Detection
Different SSH clients support different levels of color depth (from monochrome up to 24-bit Truecolor). Hardcoding a color depth causes terminal visual corruption or monochrome fallbacks.
- **Location**: [server.js](file:///c:/Users/Asus/projects/portfolio-ssh/server.js#L29-L36)
- **Mechanism**:
  1. The server reads the client's `term` environment variable (e.g., `xterm-256color`, `screen-256color`, `dumb`, `xterm-direct`) negotiated during the PTY handshake.
  2. The `getTerminalColorDepth(term)` helper maps this string to a numeric Chalk-compatible color depth:
     - `dumb` -> `1` (1-bit / monochrome)
     - `xterm`, `vt100`, `linux` -> `4` (4-bit / 16 colors)
     - `256color` -> `8` (8-bit / 256 colors)
     - `truecolor`, `direct` -> `24` (24-bit / Truecolor)
  3. The detected depth is injected onto the custom stream instance: `stream.getColorDepth = () => detectedDepth`. Chalk automatically checks this method to choose the best color resolution.

### B. Dynamic Theme Cycling
- **Location**: [App.js](file:///c:/Users/Asus/projects/portfolio-ssh/src/App.js) and detail screens.
- **Mechanism**:
  - The `App` component holds a `themeColor` state, initialized to the default brand color `#E0533C`.
  - When the user presses the `t` key, the `useInput` hook intercepts the keystroke and cycles through a list of 7 curated theme colors (Orange, Blue, Green, Purple, Yellow, Teal, Pink).
  - The updated `themeColor` is passed down to all nested components as a prop. The screens style their banners, selection cursors (`✦`), and footer highlights dynamically.

### C. Stream Sanitization
SSH streams format newline characters differently than local standard output streams.
- **Location**: [server.js](file:///c:/Users/Asus/projects/portfolio-ssh/server.js#L65-L75)
- **Mechanism**:
  - The socket stream's standard `.write()` method is intercepted.
  - All line feeds (`\n`) are replaced with carriage returns plus line feeds (`\r\n`). Without this transformation, lines step downward diagonally without returning to the left edge of the terminal.

---

## 5. Lifecycle of an SSH Connection

```
1. SSH Handshake
   - User runs: ssh -p 2222 localhost
   - Client negotiates encryption algorithms using keys/host_key.

2. PTY Negotiation
   - Client sends 'pty' request including initial columns, rows, and TERM variable.
   - server.js receives this and saves the dimensions onto the session object.

3. Shell Initialization
   - Client requests 'shell' execution.
   - server.js instantiates a custom socket stream, intercepts write formatting, and attaches color depth hooks.

4. React Rendering
   - server.js calls Ink's render() function, binding the React tree to the client stream.
   - The TUI displays the Home screen with navigation.

5. Key Event & State Changes
   - User inputs keys -> process.stdin/stream intercepts input -> react states update.
   - Rerenders update only changed parts of the CLI.
   - If 't' is pressed -> theme color updates -> banner changes color.

6. Session Termination
   - User presses 'q', Ctrl+C, or closes terminal window.
   - server.js handles the 'close' event, triggers unmount() to destroy the React reconciler, closes the socket stream, and cleans up memory.
```
