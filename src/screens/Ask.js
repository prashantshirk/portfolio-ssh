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

export default function Ask({ onBack, askAI, scopedContext, generalContext, rateLimiter, onBypassUnlocked, themeColor = '#E0533C', terminalWidth = 80 }) {
  const [query, setQuery] = useState('');
  const [history, setHistory] = useState([]);
  const [isThinking, setIsThinking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusColor, setStatusColor] = useState('red');
  const [askCount, setAskCount] = useState(0);
  const width = Math.max(20, Math.min(55, terminalWidth - 2));

  useInput((input, key) => {
    if (key.escape) {
      onBack();
    }
  });

  const handleSubmit = async (value) => {
    const inputVal = value.trim();
    if (!inputVal) return;

    setQuery('');
    setStatusMsg('');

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

  return h(
    Box,
    { flexDirection: 'column', padding: 1, width },
    h(Text, { bold: true, color: '#F3EBDD' }, 'Ask'),
    h(Box, { marginTop: 1, flexDirection: 'column' },
      h(Text, null, rateLimiter.isBypassed() ? 'General assistant mode enabled for this session.' : 'Ask a question about Prashant, or enter the bypass code.')
    ),

    // Scrollable-feeling history list (shows last 3 Q&A pairs)
    ...history.slice(-3).map((item, idx) =>
      h(
        Box,
        { key: idx, flexDirection: 'column', marginTop: 1 },
        h(Text, { color: themeColor, bold: true }, `Q: ${sanitizeText(item.question)}`),
        h(Text, null, item.answer)
      )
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
      { marginTop: 2 },
      h(Text, { dimColor: true }, '[esc] back')
    )
  );
}
