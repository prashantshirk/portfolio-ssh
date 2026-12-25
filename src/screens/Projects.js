import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import AgentDemo from '../components/AgentDemo.js';
import RouterDemo from '../components/RouterDemo.js';
import SongDemo from '../components/SongDemo.js';

const h = React.createElement;

const SECTIONS = [
  {
    title: 'AI',
    projects: [
      {
        id: 'crm-agents',
        name: 'AI Agents for CRMs',
        demo: { view: AgentDemo, hint: 'watch an agent handle customers' },
        longDesc: 'Support agents that plug into a real CRM. They look up live orders and products, reply on WhatsApp, Instagram and web chat, and hand over to a human when they should. Built with Python, FastAPI, Celery, Redis and Supabase.',
      },
      {
        id: 'second-brain',
        name: 'Second Brain Telegram Agent',
        longDesc: 'My self-hosted assistant on Telegram. Send it a text, voice note or document and it becomes a reminder, a task or a searchable note. Reads English, Hindi and Marathi. Built in Go with Gemini and Groq.',
        githubUrl: 'https://github.com/prashantshirk/personal-agent',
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
    title: 'Backend',
    projects: [
      {
        id: 'event-router',
        name: 'WhatsApp Event Router',
        demo: { view: RouterDemo, hint: 'fire 25,000 messages' },
        longDesc: 'A Go service that keeps a CRM fast during huge broadcasts. One live blast of 25,000 messages brought nearly 80,000 events and cleared in 25 minutes instead of 2.5 hours, on under 0.5 vCPU and 70 MB of RAM. In load tests, that same half core kept up a pace of 900,000+ events an hour.',
      },
      {
        id: 'docentry',
        name: 'DocEntry: Multi-Tenant Clinic OS',
        longDesc: 'Every clinic gets its own SQLite database in WAL mode, so reads keep flowing while someone writes. One Go binary runs it all on a small server, reached through Cloudflare Tunnel and deployed over private Tailscale SSH. Role-based logins and backups included.',
        viewUrl: 'https://docentry.vercel.app',
        githubUrl: 'https://github.com/prashantshirk/docentry-git',
      },
      {
        id: 'music-search',
        name: 'Music Search Engine',
        demo: { view: SongDemo, hint: 'find songs that sound alike' },
        longDesc: 'Finds songs that sound alike by comparing the audio itself across thousands of tracks. New songs are processed on free GPUs every day, then matched in real time. Built with Python, MuQ, FastAPI and NumPy.',
      },
      {
        id: 'certgen',
        name: 'CertGen: Bulk Certificate Generator',
        longDesc: 'Upload a certificate design and a list of names, drop the fields where you want them, and download the whole batch at once. A single Go binary with HTMX.',
        viewUrl: 'https://certgen.prashantshirke.me/',
        githubUrl: 'https://github.com/prashantshirk/certificate-generator',
      },
    ],
  },
  {
    title: 'Cloud hosting & infra',
    projects: [
      {
        id: 'sitehost',
        name: 'SiteHost',
        longDesc: 'My own mini Vercel. Upload a ZIP or connect a GitHub repo and get a live site, with logs and rollback. Two servers with under 1 GB of RAM each do the hosting, GitHub runners do the heavy builds, and Cloudflare Tunnel sits in front.',
        viewUrl: 'https://app.prashantshirke.me',
      },
      {
        id: 'musico',
        name: 'Musico',
        longDesc: 'My private Spotify. Navidrome streams the library from a small Azure server, Nginx and Cloudflare Tunnel handle the networking, a Telegram bot takes uploads, and a mobile web app I built plays it all.',
        viewUrl: 'https://musico.prashantshirke.me',
        githubUrl: 'https://github.com/prashantshirk/musico',
      },
      {
        id: 'portfolio-ssh',
        name: 'Terminal Portfolio',
        longDesc: 'You are inside it. The app speaks SSH itself, so visitors never touch a shell or a file. It runs as a locked-down Linux service, limits connection floods, and skips frames when your network is slow. Built with Node.js, Ink and ssh2.',
        viewUrl: 'ssh ssh.prashantshirke.me',
      },
      {
        id: 'servers',
        name: 'What I Run',
        longDesc: 'Three small Linux servers, each with under 1 GB of RAM. Between them: a clinic backend, my AI assistant, a hosting platform, a music service, uptime monitoring and this terminal. Cloudflare Tunnel, Tailscale and Docker hold it together. One has been up for over six months.',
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

export default function Projects({ onBack, onProjectOpenChange, themeColor = '#E0533C', terminalWidth = 80, terminalHeight = 24, frame = 0 }) {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activeProject, setActiveProject] = useState(null);
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const width = Math.max(20, Math.min(isDemoOpen ? 80 : 55, terminalWidth - 2));
  const textWidth = width - 2;
  const tiny = terminalHeight < 24;
  const compact = terminalHeight < 27;
  const frameStyle = { flexDirection: 'column', paddingX: 1, paddingY: compact ? 0 : 1, width };
  const footerGap = tiny ? 0 : compact ? 1 : 2;

  useInput((input, key) => {
    if (activeProject) {
      const isBack = key.leftArrow || key.escape || input === 'b';
      if (isDemoOpen) {
        if (isBack) setIsDemoOpen(false);
      } else if (key.return && activeProject.demo) {
        setIsDemoOpen(true);
      } else if (isBack) {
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

  if (activeProject && isDemoOpen) {
    const demoGap = terminalHeight < 23 ? 0 : 1;
    return h(Box, { ...frameStyle, paddingY: 0 },
      h(Text, { bold: true, color: themeColor }, activeProject.name),
      h(Box, { marginTop: demoGap }, h(activeProject.demo.view, { frame, themeColor, width: textWidth })),
      h(Box, { marginTop: demoGap }, h(Text, { dimColor: true }, '[← / esc] back to description')));
  }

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
        activeProject.demo ? h(Box, { marginTop: 1 },
          h(Text, { color: themeColor, bold: true }, `▶ Press enter to ${activeProject.demo.hint}`)) : null,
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
      h(Box, { key: `sec-${sIdx}`, marginTop: tiny ? 0 : 1 },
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



