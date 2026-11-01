import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';

const h = React.createElement;

const SECTIONS = [
  {
    title: 'infrastructure',
    items: [
      {
        id: 'music-stack-streaming',
        title: 'Why I Moved My Music Stack Off Streaming Services',
        body: 'I built a self-hosted music setup — Navidrome running on an Azure VM, Feishin as the client on Vercel, a Cloudflare Tunnel in front of it so I\'m not exposing raw ports, and a couple of Telegram bots for adding tracks and control. None of it is faster or more convenient than Spotify. That was never the point. I wanted to actually understand what happens between "I want to play a song" and audio coming out of a speaker — DNS, tunneling, streaming protocols, auth, uptime. I added Uptime Kuma monitoring with a public status page after the first time something silently died for two days and I didn\'t notice. That\'s the real cost of self-hosting nobody tells you about upfront: you\'re not just the user anymore, you\'re also the ops team, and ops work doesn\'t announce itself, it just quietly becomes your problem at 1am.',
        readUrl: 'https://prashantshirke.me/server'
      }
    ]
  },
  {
    title: 'hardware / debugging',
    items: [
      {
        id: 'chip-level-fault',
        title: 'What a Chip-Level Fault Taught Me About Debugging Assumptions',
        body: 'My Vivobook Pro 15 OLED started dropping audio intermittently through its Realtek codec. Obvious first move: it\'s a driver issue. I reinstalled drivers, rolled back versions, dug into firmware updates, tried every combination Reddit and forums suggested. Nothing held — the disconnects kept coming back on their own schedule, not mine. It took actually isolating the problem methodically, not just throwing fixes at it, to land on the real answer: it wasn\'t software at all, it was a physical fault on the codec chip itself. The lesson wasn\'t really about audio drivers. It was about how much time gets burned treating "the fix people usually suggest" as "the actual diagnosis" — and how much faster you get to the truth once you stop trusting the popular answer and start trusting what the symptoms are actually telling you.',
        readUrl: 'https://prashantshirke.me/notes/realtek-codec'
      }
    ]
  },
  {
    title: 'career',
    items: [
      {
        id: 'portfolio-gap',
        title: 'The Gap Between My Portfolio and My Actual Work',
        body: 'I asked for an honest audit of my portfolio and GitHub, and got one. The branding said "aspiring ML engineer." The actual repos said otherwise — API integrations wired together, no models actually trained from scratch. It\'s an easy trap: you build something that uses AI and the label creeps up to "AI engineer" without the work backing it up. Instead of quietly hoping nobody checked, I went through the repos and cut what didn\'t earn its place, fixed a real security flaw I\'d been ignoring in one project, and started actually training something small just to close the gap between the claim and the evidence. The uncomfortable part wasn\'t the audit — it was admitting the branding was ahead of the work.',
        readUrl: 'https://github.com/prashantshirk'
      },
      {
        id: 'neetcode-150',
        title: 'Why I Picked NeetCode 150 Over Everything Else',
        body: 'I tried two other DSA plans before this one and dropped both — one was too unstructured (just grinding random LeetCode problems with no order), the other was too rigid for how I actually learn. What made NeetCode 150 stick wasn\'t the problems themselves, it was the structure: topics build on each other in a specific order, so pattern recognition compounds instead of resetting every day. I committed to Python specifically so the language never became the bottleneck — three months, one language, one ordered list, no more plan-shopping.',
        readUrl: 'https://neetcode.io/practice'
      },
      {
        id: 'building-in-public',
        title: 'Building in Public vs. Building for a Grade',
        body: 'Coursework projects are built to meet a rubric, where once the grade is in, the repo sits frozen. But hackathons and side projects (like MumbaiRain and Sage) change the dynamic completely. When there\'s a real deadline and an actual audience, you stop optimizing for checking off boxes and start optimizing for user retention and runtime stability. Building in public forced me to treat code not as a submission to be graded and forgotten, but as a living product that people actually interact with and scrutinize.',
        readUrl: 'https://github.com/prashantshirk/sage'
      }
    ]
  }
];

const ALL_ITEMS = SECTIONS.flatMap(s => s.items);

const formatUrl = (url) => {
  if (!url) return '';
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '');
};

const formatLink = (label, url, maxWidth) => {
  const prefix = label + ' → ';
  const value = formatUrl(url);
  const chunkWidth = Math.max(8, maxWidth - prefix.length);
  const chunks = value.match(new RegExp('.{1,' + chunkWidth + '}', 'g')) || [''];
  return prefix + chunks[0] + chunks.slice(1).map((chunk) => '\n  ' + chunk).join('');
};

const cleanText = (str) => {
  if (!str) return '';
  return str.replace(/\s+/g, ' ').trim();
};

const wordWrap = (text, maxLength) => {
  const words = text.split(' ');
  let lines = [];
  let currentLine = '';

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    if (!word) continue;
    
    if (currentLine.length + word.length + 1 <= maxLength) {
      if (currentLine.length > 0) {
        currentLine += ' ' + word;
      } else {
        currentLine = word;
      }
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  if (currentLine.length > 0) {
    lines.push(currentLine);
  }
  return lines.join('\n');
};

const wrapTitle = (title, isSelected, maxLength) => {
  const prefix = isSelected ? '  ✦ ' : '    ';
  const firstLineMax = maxLength - 4;
  const wrappedText = wordWrap(title, firstLineMax);
  const lines = wrappedText.split('\n');
  const indentedLines = lines.map((line, idx) => {
    if (idx === 0) {
      return prefix + line;
    } else {
      return '    ' + line;
    }
  });
  return indentedLines.join('\n');
};

export default function Reflections({ onBack, themeColor = '#E0533C', terminalWidth = 80 }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeItem, setActiveItem] = useState(null);
  const width = Math.max(20, Math.min(55, terminalWidth - 2));
  const textWidth = width - 2;

  useInput((input, key) => {
    if (activeItem) {
      if (key.escape || input === 'b' || input === 'q') {
        setActiveItem(null);
      }
    } else {
      if (key.upArrow) {
        setSelectedIndex((prev) => (prev - 1 + ALL_ITEMS.length) % ALL_ITEMS.length);
      } else if (key.downArrow) {
        setSelectedIndex((prev) => (prev + 1) % ALL_ITEMS.length);
      } else if (key.return) {
        setActiveItem(ALL_ITEMS[selectedIndex]);
      } else if (key.escape || input === 'b' || input === 'q') {
        onBack();
      }
    }
  });

  if (activeItem) {
    return h(
      Box, { flexDirection: 'column', padding: 1, width },
      h(Text, { bold: true, color: themeColor }, 'Reflections\n──────────────────'),
      h(Box, { marginTop: 1, flexDirection: 'column' },
        h(Text, { bold: true }, activeItem.title),
        h(Box, { marginTop: 1 },
          h(Text, null, wordWrap(cleanText(activeItem.body), textWidth))
        ),
        h(Box, { marginTop: 1 },
          h(Text, { color: themeColor }, formatLink('Read', activeItem.readUrl, textWidth))
        )
      ),
      h(Box, { marginTop: 2 },
        h(Text, { dimColor: true }, '[esc] back')
      )
    );
  }

  // Render list of reflections grouped by sections
  const elements = [];
  elements.push(h(Text, { bold: true, color: themeColor, key: 'title' }, 'Reflections\n──────────────────'));

  SECTIONS.forEach((section, sIdx) => {
    elements.push(
      h(Box, { key: `sec-${sIdx}`, marginTop: 1 },
        h(Text, { dimColor: true }, section.title)
      )
    );

    section.items.forEach((item) => {
      const isSelected = ALL_ITEMS[selectedIndex].id === item.id;
      elements.push(
        h(Box, { key: item.id, marginTop: 0 },
          h(Text, { color: isSelected ? themeColor : 'white', bold: isSelected },
            wrapTitle(item.title, isSelected, textWidth)
          )
        )
      );
    });
  });


  elements.push(
    h(Box, { key: 'footer', marginTop: 2 },
      h(Text, { dimColor: true }, '[↑ ↓ to select · enter to open · esc back]')
    )
  );

  return h(
    Box, { flexDirection: 'column', padding: 1, width },
    ...elements
  );
}

