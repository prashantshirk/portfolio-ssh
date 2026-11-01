import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';

const h = React.createElement;

const SECTIONS = [
  {
    title: 'AI & Web Applications',
    projects: [
      {
        id: 'musico',
        name: 'Self-Hosted Spotify Alternative',
        shortDesc: 'A fully self-hosted music streaming ecosystem combining a Navidrome backend, a Feishin web player, and a custom 512-dimensional Vector AI recommendation engine.',
        longDesc: 'A fully self-hosted music streaming ecosystem combining a Navidrome backend, a Feishin web player, and a custom 512-dimensional Vector AI recommendation engine. It features seamless integration with Azure Blob Storage via blobfuse2 to bypass VM disk constraints, enabling infinite scaling. Uses a custom dual-bot Telegram architecture using Python and Telethon for automated Spotify playlist importing, and FastAPI middleware for Subsonic-compatible AI endpoint interception and dynamic AutoDJ curation. Secured with Cloudflare Tunnels and Docker.',
        viewUrl: 'https://listen.prashantshirke.me',
        githubUrl: 'https://github.com/prashantshirk/musico.git'
      },
      {
        id: 'brihanmumbai-fix',
        name: 'Brihanmumbai Fix',
        shortDesc: 'AI-powered civic complaint platform for Mumbai citizens — report infrastructure issues via photo and get auto-generated formal complaints.',
        longDesc: 'An AI-powered civic complaint platform for Mumbai citizens. Users report infrastructure issues via photo, and the platform generates a formal complaint letter addressed and routed to the correct BMC ward and department, and tracks resolution status in real time. It uses a multi-model AI vision pipeline (Gemini 2.5 Flash, Gemini 2.5 Flash-Lite, and Gemini 3.1 Flash-Lite) with Groq Llama-4 fallback, and Groq Llama-3.3-70b for formal text generation. Backend built with Flask, JWT cookies auth, rate limiting, and Next.js App Router for frontend.',
        viewUrl: 'https://brihanmumbai-fix.vercel.app',
        githubUrl: 'https://github.com/prashantshirk/brihanmumbai-fix'
      },
      {
        id: 'sage',
        name: 'Sage',
        shortDesc: 'A two-tier AI-powered productivity web app featuring Google OAuth, daily briefings powered by Gemini, and natural language command parsing.',
        longDesc: 'Sage is a two-tier AI-powered productivity web app with a Next.js frontend and a Flask backend. It features Google OAuth login, a daily AI briefing powered by Gemini that synthesizes calendar events, tasks, bills, and emails, a natural language command interface ("Ask Sage") that supports text and image/PDF input via Groq LLM, Google Calendar sync, task and expense CRUD, and a streak tracking system. Data is persisted in MongoDB across users, tasks, expenses, and streaks collections.',
        viewUrl: 'https://sage-dashboard-five.vercel.app/',
        githubUrl: 'https://github.com/prashantshirk/sage'
      }
    ]
  },
  {
    title: 'Systems & Infra',
    projects: [
      {
        id: 'server',
        name: 'Server Status Dashboard',
        shortDesc: 'Live status dashboard for all self-hosted services and infrastructure behind this site, pulling real-time data from Uptime Kuma.',
        longDesc: 'Live status dashboard for all self-hosted services and infrastructure behind this site. It fetches live monitor data from Uptime Kuma\'s public API endpoints, displaying real-time up/down status, response times, and 24h uptime percentages for every monitored service. Secured using Cloudflare Tunnels, it leverages Next.js ISR with 30s revalidation to cache and re-fetch status from the Azure VM.',
        viewUrl: 'https://prashantshirke.me/server'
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

export default function Projects({ onBack, themeColor = '#E0533C', terminalWidth = 80 }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeProject, setActiveProject] = useState(null);
  const width = Math.max(20, Math.min(55, terminalWidth - 2));
  const textWidth = width - 2;

  useInput((input, key) => {
    if (activeProject) {
      if (key.escape || input === 'b') {
        setActiveProject(null);
      }
    } else {
      if (key.upArrow) {
        setSelectedIndex((prev) => (prev - 1 + ALL_PROJECTS.length) % ALL_PROJECTS.length);
      } else if (key.downArrow) {
        setSelectedIndex((prev) => (prev + 1) % ALL_PROJECTS.length);
      } else if (key.return) {
        setActiveProject(ALL_PROJECTS[selectedIndex]);
      } else if (key.escape || input === 'b') {
        onBack();
      }
    }
  });

  if (activeProject) {
    return h(
      Box, { flexDirection: 'column', padding: 1, width },
      h(Text, { bold: true, color: themeColor }, 'Projects'),
      h(Box, { marginTop: 1, flexDirection: 'column' },
        h(Text, { bold: true }, activeProject.name),
        h(Box, { marginTop: 1 },
          h(Text, null, wordWrap(cleanText(activeProject.longDesc), textWidth))
        ),
        h(Box, { marginTop: 1, flexDirection: 'column' },
          h(Text, { color: themeColor }, formatLink('View', activeProject.viewUrl, textWidth)),
          activeProject.githubUrl ? h(Text, { color: themeColor }, formatLink('Code', activeProject.githubUrl, textWidth)) : null
        )
      ),
      h(Box, { marginTop: 2 },
        h(Text, { dimColor: true }, '[esc] back')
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



