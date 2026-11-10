import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';

const h = React.createElement;

const SECTIONS = [
  {
    title: 'AI & Web Applications',
    projects: [
      {
        id: 'telegram-agent',
        name: 'Personal Telegram Agent',
        shortDesc: 'A self-hosted "second brain" bot on an Ubuntu VM turning messages into reminders, tasks, or notes with local OCR and Cloudflare R2.',
        longDesc: 'A self-hosted "second brain" bot on an Ubuntu VM. Natural-language and voice messages are turned into scheduled reminders, tasks, or stored notes by an LLM. Uploaded PDFs, photos and videos are kept in Cloudflare R2 and retrieved by keyword search over locally OCR\'d text, so files never reach an LLM. Must-not-miss reminders fire as alarm-style pushes through self-hosted ntfy.',
        githubUrl: 'https://github.com/prashantshirk/personal-agent'
      },
      {
        id: 'brihanmumbai-fix',
        name: 'Brihanmumbai Fix',
        shortDesc: 'AI-powered civic complaint platform for Mumbai citizens with multi-model vision pipeline and formal letter generation.',
        longDesc: 'An AI-powered civic complaint platform for Mumbai citizens. Users report infrastructure issues via photo, and the platform generates a formal complaint letter addressed and routed to the correct BMC ward and department, and tracks resolution status in real time. It uses a multi-model AI vision pipeline (Gemini 2.5 Flash, Gemini 2.5 Flash-Lite, and Gemini 3.1 Flash-Lite) with Groq Llama-4 fallback, and Groq Llama-3.3-70b for formal text generation. Backend built with Flask, JWT cookies auth, rate limiting, and Next.js App Router for frontend.',
        viewUrl: 'https://brihanmumbai-fix.vercel.app',
        githubUrl: 'https://github.com/prashantshirk/brihanmumbai-fix'
      },
      {
        id: 'certgen',
        name: 'CertGen — Bulk Certificate Generator',
        shortDesc: 'Web-based bulk certificate automation tool built as a single-binary Go application using HTMX and live previews.',
        longDesc: 'A web-based certificate automation tool for creating personalized certificates in bulk. Users upload a certificate template and recipient data from CSV, Excel, or Google Sheets, then visually place fields such as names, dates, and scores on the design. The platform provides live previews, custom fonts, filename patterns, and exports certificates as PNG, JPG, or PDF files packaged in a ZIP archive. Built as a lightweight single-binary Go application using HTMX, vanilla JavaScript, and JSON-based session persistence.',
        viewUrl: 'https://certgen.prashantshirke.me/',
        githubUrl: 'https://github.com/prashantshirk/certificate-generator'
      },
      {
        id: 'termsprint',
        name: 'TermSprint',
        shortDesc: 'Hands-on Linux learning platform with in-browser 32-bit VM via v86, xterm.js, automated grading and leaderboard.',
        longDesc: 'A hands-on Linux learning platform where students practice shell commands inside a real 32-bit Linux machine running directly in the browser. Each lesson combines guided concepts, practical terminal tasks, progressive hints, automated state-based grading, scoring, and chapter-based progression. It includes a browser-hosted VM powered by v86, xterm.js terminal emulation, responsive React/Vite UI, session-cookie authentication, Neon Postgres persistence, progress tracking, and a global leaderboard. Backend built with Express and TypeScript.',
        githubUrl: 'https://github.com/prashantshirk/termsprint'
      },
      {
        id: 'portfolio-web',
        name: 'Personal Portfolio Website',
        shortDesc: 'Personal site built with Next.js and deployed on Vercel, SEO-audited with tuned Cloudflare crawler settings.',
        longDesc: 'My personal site, built with Next.js and deployed on Vercel. SEO-audited with a corrected robots.ts and sitemap, and Cloudflare bot settings tuned so legitimate crawlers can index it while junk traffic is blocked.',
        viewUrl: 'https://prashantshirke.me'
      }
    ]
  },
  {
    title: 'Systems & Infra',
    projects: [
      {
        id: 'portfolio-ssh',
        name: 'SSH Terminal Portfolio',
        shortDesc: 'The portfolio you\'re reading right now. A terminal UI served over SSH on port 22, built with Node.js, Ink/React and ssh2.',
        longDesc: 'The portfolio you\'re reading right now. A terminal UI served over SSH on port 22, built with Node.js, Ink/React and ssh2. Includes an "Ask AI" assistant backed by Gemini and Groq, with rate limiting.',
        viewUrl: 'ssh ssh.prashantshirke.me',
        githubUrl: 'https://github.com/prashantshirk/portfolio-ssh'
      },
      {
        id: 'music-recommender',
        name: 'Music Recommendation Engine',
        shortDesc: 'Audio-based recommender using MuQ embeddings and Gemini metadata to score 2,200 songs with a FastAPI Subsonic proxy.',
        longDesc: 'An audio-based recommender for the self-hosted music platform. MuQ embeddings plus Gemini-generated metadata score about 2,200 songs by cosine similarity, with genre, mood and language bonuses. A FastAPI proxy intercepts Navidrome\'s Subsonic similar-songs endpoint. The embedding pipeline is fully automated through GitHub Actions, Kaggle and an Azure VM.'
      },
      {
        id: 'musico-pwa',
        name: 'Musico PWA',
        shortDesc: 'A mobile-first progressive web app for Navidrome/Subsonic with virtualized lists, LRU cache, and Howler.js codec fixes.',
        longDesc: 'A mobile-first progressive web app for the Navidrome/Subsonic backend. Went through a full performance audit: virtualized lists, lazy-loaded images, code splitting, a quota-aware LRU cache, and codec fixes for Howler.js.',
        githubUrl: 'https://github.com/prashantshirk/musico.git'
      }
    ]
  }
];

const ALL_PROJECTS = SECTIONS.flatMap(s => s.projects);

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
  const prefix = isSelected ? '  ' : '  ';
  const firstLineMax = maxLength - 2;
  const wrappedText = wordWrap(title, firstLineMax);
  const lines = wrappedText.split('\n');
  const indentedLines = lines.map((line, idx) => {
    if (idx === 0) {
      return prefix + line;
    } else {
      return '  ' + line;
    }
  });
  return indentedLines.join('\n');
};

export default function Projects({ onBack, onProjectOpenChange, themeColor = '#E0533C', terminalWidth = 80 }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeProject, setActiveProject] = useState(null);
  const width = Math.max(20, Math.min(55, terminalWidth - 2));
  const textWidth = width - 2;

  useInput((input, key) => {
    if (activeProject) {
      if (key.leftArrow || key.escape || input === 'b') {
        setActiveProject(null);
        if (onProjectOpenChange) onProjectOpenChange(false);
      }
    } else {
      if (key.upArrow) {
        setSelectedIndex((prev) => (prev - 1 + ALL_PROJECTS.length) % ALL_PROJECTS.length);
      } else if (key.downArrow) {
        setSelectedIndex((prev) => (prev + 1) % ALL_PROJECTS.length);
      } else if (key.return) {
        setActiveProject(ALL_PROJECTS[selectedIndex]);
        if (onProjectOpenChange) onProjectOpenChange(true);
      } else if (key.escape || input === 'b') {
        onBack();
      }
    }
  });

  if (activeProject) {
    const hasLinks = Boolean(activeProject.viewUrl || activeProject.githubUrl);
    return h(
      Box, { flexDirection: 'column', padding: 1, width },
      h(Text, { bold: true, color: themeColor }, 'Projects'),
      h(Box, { marginTop: 1, flexDirection: 'column' },
        h(Text, { bold: true }, activeProject.name),
        h(Box, { marginTop: 1 },
          h(Text, null, wordWrap(cleanText(activeProject.longDesc), textWidth))
        ),
        hasLinks ? h(Box, { marginTop: 1, flexDirection: 'column' },
          activeProject.viewUrl ? h(Text, { color: themeColor }, formatLink('View', activeProject.viewUrl, textWidth)) : null,
          activeProject.githubUrl ? h(Text, { color: themeColor }, formatLink('Code', activeProject.githubUrl, textWidth)) : null
        ) : null
      ),
      h(Box, { marginTop: 2 },
        h(Text, { dimColor: true }, '[← / esc] back to projects')
      )
    );
  }

  // Render list of projects grouped by sections
  const elements = [];
  elements.push(h(Text, { bold: true, color: themeColor, key: 'title' }, 'Projects'));

  SECTIONS.forEach((section, sIdx) => {
    elements.push(
      h(Box, { key: `sec-${sIdx}`, marginTop: 1 },
        h(Text, { dimColor: true }, section.title)
      )
    );

    section.projects.forEach((project) => {
      const isSelected = ALL_PROJECTS[selectedIndex].id === project.id;
      elements.push(
        h(Box, { key: project.id, marginTop: 0 },
          h(Text, { color: isSelected ? themeColor : 'white', bold: isSelected },
            wrapTitle(project.name, isSelected, textWidth)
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



