import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInputModule from 'ink-text-input';
import { CONTACT_LIMIT, MESSAGE_LIMIT, sendMessage } from '../lib/sheetLog.js';

const h = React.createElement;
const TextInput = TextInputModule.default || TextInputModule;

const RESULTS = {
  sent: 'Sent. Thanks, I will get back to you.',
  limited: 'That is a lot of messages. Try again in an hour.',
  failed: 'That did not go through. Email prashant@prashantshirke.me instead.',
};

export default function MessageForm({ clientIP, onClose, themeColor, width }) {
  const [step, setStep] = useState('message');
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [result, setResult] = useState('');

  useInput((_, key) => {
    if (key.escape || (key.return && step === 'done')) onClose();
  });

  const submit = async () => {
    if (!contact.trim()) return;
    setStep('sending');
    setResult(await sendMessage(clientIP, contact, message));
    setStep('done');
  };

  const field = (label, value, active, onChange, limit, onSubmit) => h(Box, { marginTop: 1, flexDirection: 'column' },
    h(Text, { color: active ? '#F3EBDD' : '#77736F' }, label),
    h(Box, null,
      h(Text, { color: themeColor }, '> '),
      active
        ? h(TextInput, { value, onChange: (next) => onChange(next.slice(0, limit)), onSubmit })
        : h(Text, null, value)));

  return h(Box, { width, flexDirection: 'column' },
    h(Text, { bold: true, color: '#F3EBDD' }, 'Message me'),
    field('What are you building, or thinking about?', message, step === 'message', setMessage, MESSAGE_LIMIT,
      () => message.trim() && setStep('contact')),
    step === 'message' ? null : field('Your name and email, so I can reply', contact, step === 'contact', setContact, CONTACT_LIMIT, submit),
    step === 'sending' ? h(Box, { marginTop: 1 }, h(Text, { dimColor: true }, 'sending...')) : null,
    step === 'done' ? h(Box, { marginTop: 1 }, h(Text, { color: result === 'sent' ? 'green' : 'red', bold: true }, RESULTS[result])) : null);
}
