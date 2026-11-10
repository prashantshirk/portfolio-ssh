/**
 * Wraps text in an OSC 8 terminal hyperlink escape sequence.
 * Modern terminal emulators (Windows Terminal, iTerm2, Alacritty, Kitty, WezTerm, VS Code, modern PuTTY)
 * render this as a native clickable link (Ctrl+Click / Cmd+Click).
 * Terminals without support safely display the plain text.
 * Uses BEL (\x07) string terminator for 100% accurate zero-width measurement in layout calculations.
 */
export function terminalLink(text, url) {
  if (!url) return text || '';
  return `\x1b]8;;${url}\x07${text}\x1b]8;;\x07`;
}
