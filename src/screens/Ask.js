import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInputModule from 'ink-text-input';

const h = React.createElement;
const TextInput = TextInputModule.default || TextInputModule;

const sanitizeText = (str) => {
  if (!str) return '';
  // Strip control & escape characters (\x00-\x1F, \x7F) but preserve newlines and tabs
  return str.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
};

export default function Ask({
  onBack,
  askAI,
  scopedContext,
  generalContext,
  rateLimiter,
  onBypassUnlocked,
  themeColor = '#E0533C',
  terminalWidth = 80,
  terminalHeight = 24,
}) {
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState([]);
  const [scrollOffset, setScrollOffset] = useState(0);
  const [isThinking, setIsThinking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusColor, setStatusColor] = useState('red');
  const [askCount, setAskCount] = useState(0);

  const width = Math.max(20, Math.min(64, terminalWidth - 4));
  const maxVisiblePairs = Math.max(2, Math.min(6, Math.floor((terminalHeight - 11) / 4)));
  const maxScroll = Math.max(0, history.length - maxVisiblePairs);

  useInput((input, key) => {
    if (key.escape) {
      onBack();
      return;
    }
    if (key.upArrow) {
      setScrollOffset((prev) => Math.min(maxScroll, prev + 1));
      return;
    }
    if (key.downArrow) {
      setScrollOffset((prev) => Math.max(0, prev - 1));
      return;
    }
    if (key.pageUp) {
      setScrollOffset((prev) => Math.min(maxScroll, prev + 2));
      return;
    }
    if (key.pageDown) {
      setScrollOffset((prev) => Math.max(0, prev - 2));
      return;
    }
  });

  const handleSubmit = async (value) => {
    const inputVal = value.trim();
    if (!inputVal) return;

    setQuery('');
    setStatusMsg('');
    setScrollOffset(0); // auto-scroll to latest response

    // 1. Check bypass code
    if (rateLimiter.tryBypass(inputVal)) {
      onBypassUnlocked();
      setStatusMsg('Unlocked - master access enabled (unlimited questions)');
      setStatusColor('green');
      return;
    }

    // 2. Check rate limit with clear actionable feedback
    const limitStatus = rateLimiter.checkLimit ? rateLimiter.checkLimit() : { allowed: rateLimiter.canAsk() };
    if (!limitStatus.allowed) {
      if (limitStatus.reason === 'COOLDOWN') {
        setStatusMsg(`Wait ${limitStatus.waitSec || 4}s between questions`);
      } else if (limitStatus.reason === 'HOURLY_LIMIT') {
        setStatusMsg(`Hourly IP limit reached (${limitStatus.count}/${limitStatus.max}). Resets in ${limitStatus.remainingMin}m. Enter master code to unlock.`);
      } else if (limitStatus.reason === 'GLOBAL_QUOTA') {
        setStatusMsg('Daily server AI limit reached. Enter master code to unlock.');
      } else {
        setStatusMsg('Rate limit active. Enter master code to unlock.');
      }
      setStatusColor('red');
      return;
    }

    // 3. Allowed: Record and perform query
    rateLimiter.recordAsk();
    setAskCount((prev) => prev + 1);
    setIsThinking(true);

    try {
      const context = rateLimiter.isBypassed() ? generalContext : scopedContext;
      const maxTokens = rateLimiter.isBypassed() ? 2000 : 300;
      const answer = await askAI(inputVal, context, maxTokens);
      setHistory((prev) => [
        ...prev,
        { question: inputVal, answer: sanitizeText(answer) },
      ]);
    } catch (err) {
      setHistory((prev) => [
        ...prev,
        { question: inputVal, answer: 'Error communicating with AI client' },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const endIdx = Math.max(0, history.length - scrollOffset);
  const startIdx = Math.max(0, endIdx - maxVisiblePairs);
  const visibleHistory = history.slice(startIdx, endIdx);

  return h(
    Box,
    { flexDirection: 'column', padding: 1, width },
    h(Text, { bold: true, color: '#F3EBDD' }, 'Ask'),
    h(Box, { marginTop: 1, flexDirection: 'column' },
      h(Text, null, rateLimiter.isBypassed() ? 'General assistant mode enabled for this session.' : 'Ask a question about Prashant, or enter the bypass code.')
    ),

    // Older messages scroll indicator
    startIdx > 0 &&
      h(Box, { marginTop: 1 },
        h(Text, { dimColor: true }, `▲ ${startIdx} older question${startIdx > 1 ? 's' : ''} above (use [↑] to scroll)`)
      ),

    // Scrollable chat history list
    ...visibleHistory.map((item, idx) =>
      h(
        Box,
        { key: `msg-${startIdx + idx}`, flexDirection: 'column', marginTop: 1 },
        h(Text, { color: themeColor, bold: true }, `Q: ${sanitizeText(item.question)}`),
        h(Text, null, item.answer)
      )
    ),

    // Newer messages scroll indicator
    scrollOffset > 0 &&
      h(Box, { marginTop: 1 },
        h(Text, { color: themeColor }, `▼ ${scrollOffset} newer question${scrollOffset > 1 ? 's' : ''} below (use [↓] to scroll)`)
      ),

    isThinking &&
      h(
        Box,
        { marginTop: 1 },
        h(Text, { dimColor: true }, 'thinking...')
      ),

    statusMsg &&
      h(
        Box,
        { marginTop: 1 },
        h(Text, { color: statusColor, bold: true }, statusMsg)
      ),

    // Text Input field (disabled/hidden prompt while thinking)
    !isThinking &&
      h(
        Box,
        { marginTop: 1 },
        h(Text, { color: themeColor }, '> '),
        h(TextInput, {
          value: query,
          onChange: (val) => {
            setQuery(val);
            if (statusMsg) setStatusMsg('');
          },
          onSubmit: handleSubmit,
        })
      ),

    h(
      Box,
      { marginTop: 2, flexDirection: 'row' },
      h(Text, { dimColor: true }, history.length > maxVisiblePairs ? '[↑/↓] scroll chat   [esc] back' : '[esc] back')
    )
  );
}
