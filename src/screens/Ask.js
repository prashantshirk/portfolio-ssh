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

const wrapText = (text, maxLength) => {
  if (!text) return '';
  const lines = [];
  for (const rawLine of text.split('\n')) {
    const words = rawLine.split(' ');
    let current = '';
    for (const w of words) {
      if (current && (current.length + w.length + 1) > maxLength) {
        lines.push(current);
        current = w;
      } else {
        current = current ? `${current} ${w}` : w;
      }
    }
    if (current) lines.push(current);
  }
  return lines.join('\n');
};

export default function Ask({
  onBack,
  askAI,
  askHistory,
  onAskHistoryChange,
  scopedContext,
  generalContext,
  rateLimiter,
  onBypassUnlocked,
  themeColor = '#E0533C',
  terminalWidth = 80,
}) {
  const [query, setQuery] = useState('');
  const [localHistory, setLocalHistory] = useState([]);
  const history = Array.isArray(askHistory) ? askHistory : localHistory;
  const setHistory = onAskHistoryChange || setLocalHistory;
  const [viewIndex, setViewIndex] = useState(() => Math.max(0, history.length - 1));
  const [isThinking, setIsThinking] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [statusColor, setStatusColor] = useState('red');

  const width = Math.max(20, Math.min(64, terminalWidth - 4));

  useInput((input, key) => {
    if (key.escape) {
      onBack();
      return;
    }

    // Left/Right arrow when query is empty, or Up/Down arrow anytime:
    const isNavLeft = (query.length === 0 && key.leftArrow) || key.upArrow || key.pageUp;
    const isNavRight = (query.length === 0 && key.rightArrow) || key.downArrow || key.pageDown;

    if (isNavLeft && history.length > 0) {
      setViewIndex((prev) => Math.max(0, prev - 1));
      return;
    }
    if (isNavRight && history.length > 0) {
      setViewIndex((prev) => Math.min(history.length - 1, prev + 1));
      return;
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
    setIsThinking(true);

    try {
      const context = rateLimiter.isBypassed() ? generalContext : scopedContext;
      const maxTokens = rateLimiter.isBypassed() ? 2000 : 300;
      const answer = await askAI(inputVal, context, maxTokens, history);
      const cleanAns = sanitizeText(answer);
      setHistory((prev) => {
        const next = [...prev, { question: inputVal, answer: cleanAns }];
        setViewIndex(next.length - 1);
        return next;
      });
    } catch (err) {
      setHistory((prev) => {
        const next = [...prev, { question: inputVal, answer: 'Error communicating with AI client' }];
        setViewIndex(next.length - 1);
        return next;
      });
    } finally {
      setIsThinking(false);
    }
  };

  const currentItem = history.length > 0 && history[viewIndex] ? history[viewIndex] : null;

  return h(
    Box,
    { flexDirection: 'column', padding: 1, width },
    h(Text, { bold: true, color: '#F3EBDD' }, 'Ask'),

    !currentItem &&
      h(
        Box,
        { marginTop: 1, flexDirection: 'column' },
        h(
          Text,
          null,
          rateLimiter.isBypassed()
            ? 'General assistant mode enabled for this session.'
            : "Talk to my AI. Work, projects, ideas, anything around them."
        )
      ),

    currentItem &&
      h(
        Box,
        { flexDirection: 'column', marginTop: 1 },
        h(
          Box,
          { flexDirection: 'row', justifyContent: 'space-between' },
          h(Text, { color: themeColor, bold: true }, `[Question ${viewIndex + 1} of ${history.length}]`),
          h(
            Text,
            { dimColor: true },
            `${viewIndex > 0 ? '← prev' : '      '}  ${viewIndex < history.length - 1 ? 'next →' : '      '}`
          )
        ),
        h(
          Box,
          { marginTop: 1 },
          h(Text, { color: themeColor, bold: true }, `Q: ${sanitizeText(currentItem.question)}`)
        ),
        h(
          Box,
          { marginTop: 1 },
          h(Text, null, wrapText(currentItem.answer, width - 2))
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
      h(
        Text,
        { dimColor: true },
        history.length > 1
          ? '[← / →] browse questions   [esc] back'
          : '[esc] back'
      )
    )
  );
}
