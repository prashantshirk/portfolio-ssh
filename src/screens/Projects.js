import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';

const h = React.createElement;

const SECTIONS = [
  {
    title: 'AI & backend',
    projects: [
      {
        id: 'event-router',
        name: 'WhatsApp Event Router',
        longDesc: 'A Go service that sits in front of a CRM and catches every WhatsApp event. Customer messages jump the queue, broadcasts wait their turn and duplicates get dropped. Load-tested with 100,000 simulated events on half a CPU core and 256 MB of RAM: none lost, urgent ones through in under 0.2 seconds.',
      },
      {
        id: 'crm-agents',
        name: 'AI Agents for CRMs',
        longDesc: 'Support agents that plug into a real CRM. They look up live orders and products, reply on WhatsApp, Instagram and web chat, and hand over to a human when they should. Built with Python, FastAPI, Celery, Redis and Supabase.',
      },
      {
        id: 'second-brain',
        name: 'Second Brain Telegram Agent',
        longDesc: 'My self-hosted assistant on Telegram. Send it a text, voice note or document and it becomes a reminder, a task or a searchable note. Reads English, Hindi and Marathi. Built in Go with Gemini and Groq.',
        githubUrl: 'https://github.com/prashantshirk/personal-agent',
      },
      {
        id: 'music-recommender',
        name: 'Musico: AI Music Discovery',
        longDesc: 'A recommender that listens to the music itself, then finds songs that sound alike. New tracks are processed automatically every day. Built with Python, MuQ, Gemini and FastAPI.',
        viewUrl: 'https://musico.prashantshirke.me',
      },
      {
        id: 'brihanmumbai-fix',
        name: 'Brihanmumbai Fix',
        longDesc: 'Snap a photo of a broken road in Mumbai and get a formal complaint letter addressed to the right ward. AI vision reads the photo, you track the fix. Built with Gemini, Flask and Next.js.',
        viewUrl: 'https://brihanmumbai-fix.vercel.app',
        githubUrl: 'https://github.com/prashantshirk/brihanmumbai-fix',
      },
    ],
  },
  {
    title: 'Products & systems',
    projects: [
      {
        id: 'docentry',
        name: 'DocEntry: Multi-Tenant Clinic OS',
        longDesc: 'Software for running a clinic, where every clinic gets its own separate database. Logins for each role and automated backups included. Built with Go, SQLite and React.',
        viewUrl: 'https://docentry.vercel.app',
      },
      {
        id: 'termsprint',
        name: 'TermSprint',
        longDesc: 'Learn Linux on a real Linux machine that boots inside your browser. Try the commands, get hints, and it checks your work. Built with v86, React, Express and Postgres.',
      },
      {
        id: 'certgen',
        name: 'CertGen: Bulk Certificate Generator',
        longDesc: 'Upload a certificate design and a list of names, drop the fields where you want them, and download the whole batch at once. A single Go binary with HTMX.',
        viewUrl: 'https://certgen.prashantshirke.me/',
        githubUrl: 'https://github.com/prashantshirk/certificate-generator',
      },
      {
        id: 'musico-pwa',
        name: 'Musico PWA',
        longDesc: 'A mobile-first music player for my self-hosted library, tuned to stay fast on a phone.',
        githubUrl: 'https://github.com/prashantshirk/musico.git',
      },
      {
        id: 'portfolio-ssh',
        name: 'SSH Terminal Portfolio',
        longDesc: 'You are inside it. No browser, just a terminal app served over SSH, with an AI you can question, ASCII video and a mascot that changes at random. Built with Node.js, Ink and ssh2.',
        viewUrl: 'ssh ssh.prashantshirke.me',
      },
    ],
  },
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

export default function Projects({ onBack, onProjectOpenChange, themeColor = '#E0533C', terminalWidth = 80, terminalHeight = 24 }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeProject, setActiveProject] = useState(null);
  const width = Math.max(20, Math.min(55, terminalWidth - 2));
  const textWidth = width - 2;
  const compact = terminalHeight < 24;
  const frameStyle = { flexDirection: 'column', paddingX: 1, paddingY: compact ? 0 : 1, width };
  const footerGap = compact ? 1 : 2;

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
      Box, frameStyle,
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
      h(Box, { marginTop: footerGap },
        h(Text, { dimColor: true }, '[← / esc] back to projects')
      )
    );
  }

  // Render list of projects grouped by sections
  const elements = [];
  elements.push(h(Text, { bold: true, color: themeColor, key: 'title' }, 'Projects'));

  SECTIONS.forEach((section, sIdx) => {
    elements.push(
      h(Box, { key: `sec-${sIdx}`, marginTop: compact ? 0 : 1 },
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
    h(Box, { key: 'footer', marginTop: footerGap },
      h(Text, { dimColor: true }, '[↑ ↓ to select · enter to open · esc back]')
    )
  );

  return h(
    Box, frameStyle,
    ...elements
  );
}



