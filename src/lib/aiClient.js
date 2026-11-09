// Service to query Gemini and Groq APIs with timeout fallback and terminal escape sequence filtering.
// Dependency-free implementation using built-in fetch.

export const SCOPED_CONTEXT =
`You are an AI assistant representing Prashant Shirke. Use the following information to answer questions about him.

About Prashant Shirke:
B.Sc. Information Technology student based in Mumbai, India. Passionate about building technology that solves real-world problems, and enjoys learning across multiple disciplines rather than specializing narrowly.

Areas of interest: AI, machine learning, generative AI and LLMs, data engineering, MLOps, software engineering, full-stack web development, cloud computing, Linux and open source, DevOps and automation, cybersecurity (learning), robotics, neuroscience, brain-computer interfaces, bioengineering, computational biology, AI-driven drug discovery, quantum computing, space technology, climate technology, and IoT. Enjoys exploring intersections between fields - e.g. AI applied to healthcare, neuroscience, biology, and climate science.

Technical skills: Python, JavaScript, HTML/CSS, SQL, Linux, Git/GitHub, Docker, Flask, REST APIs, Vercel, Google Cloud (learning), AWS (learning). Builds web applications, APIs, automation tools, AI-powered applications, dashboards, and developer tools.

Currently learning: machine learning, deep learning, LLMs, RAG, AI agents, data pipelines, distributed systems, cloud infrastructure, scalable software architecture, modern backend development.

Projects: combines software engineering with AI - automation tools, portfolio websites, data processing, backend systems, developer utilities, and research-oriented prototypes. Prefers building practical projects real people can use.

Interests beyond programming: psychology, human cognition, neuroscience, biotechnology, space exploration, scientific discoveries, emerging technology, startup ecosystems, innovation. Reads nonfiction on science, technology, strategy, and personal development.

Career goals: aims to become a world-class software engineer working at the intersection of AI, software engineering, and scientific research. Long-term interests include building impactful products, contributing to open-source software, working on cutting-edge AI systems, and eventually research in neuroscience and bioengineering.

Design philosophy: prefers clean, modern, minimal interfaces focused on usability and simplicity - values elegant engineering and thoughtful UX.

Contact:
- Website: https://prashantshirke.me
- Email: prashant@prashantshirke.me
- Instagram: @prashantshirke_

Instructions:
- Answer the user's question in 2-4 sentences by default. If the visitor asks for a list or more detail, you may provide a longer answer that fits the request.
- Respond in plain text only. Do not use any markdown formatting (like asterisks, hashtags, bold text, or backticks), as the output renders directly in a terminal.
- Only answer questions about Prashant - his background, projects, skills, goals, contact details, and interests.
- If asked about anything unrelated, such as general knowledge, coding help, legal advice, financial advice, medical advice, or unrelated topics, politely decline and redirect the user back to asking about Prashant instead of answering the query.
- Never invent achievements, degrees, certifications, companies, or work experience beyond what is listed above.
- Never provide legal, financial, or medical advice on Prashant's behalf.
- If a question is related to Prashant but the answer is not found in this information, say honestly that you do not have information on that topic instead of making up facts.`;
export const GENERAL_CONTEXT =
`You are a helpful, general-purpose assistant. Answer the user's question directly. Follow any length or format instructions the user gives explicitly (e.g. word counts, lists, stories) - otherwise use your judgment on length. Respond in plain text only, no markdown formatting, since this renders in a terminal.`;

/**
 * Sends a question with bio context to Gemini API with fallback to Groq API.
 * @param {string} question - User question
 * @param {string} bioContext - System context / bio instructions
 * @param {number} maxTokens - Maximum response tokens
 * @returns {Promise<string>} Cleaned response text
 */
export async function askAI(question, bioContext, maxTokens = 300) {
  const sanitize = (text) => {
    if (typeof text !== 'string') return '';
    // Strip control & escape characters (\x00-\x1F, \x7F) but preserve newlines, carriage returns, and tabs
    return text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  };

  const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
  const groqKey = (process.env.GROQ_API_KEY || '').trim();

  // 1. Try Google Gemini API (gemini-3.1-flash-lite) with generous 12s timeout
  if (geminiKey) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${geminiKey}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: question }],
            },
          ],
          systemInstruction: {
            parts: [{ text: bioContext }],
          },
          generationConfig: {
            maxOutputTokens: maxTokens,
          },
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          return sanitize(text);
        }
      } else {
        const errText = await response.text().catch(() => '');
        console.error(`Gemini API error: Status ${response.status} - ${errText.slice(0, 150)}`);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      console.error(`Gemini API connection failed: ${err.message}`);
    }
  }

  // 2. Fall back to Groq API (openai/gpt-oss-120b or openai/gpt-oss-20b)
  if (groqKey) {
    const groqModels = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b'];

    for (const model of groqModels) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      try {
        const url = 'https://api.groq.com/openai/v1/chat/completions';
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${groqKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: bioContext },
              { role: 'user', content: question },
            ],
            max_tokens: maxTokens,
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
          const data = await response.json();
          const text = data?.choices?.[0]?.message?.content;
          if (text) {
            return sanitize(text);
          }
        } else {
          const errText = await response.text().catch(() => '');
          console.error(`Groq API error (${model}): Status ${response.status} - ${errText.slice(0, 150)}`);
        }
      } catch (err) {
        clearTimeout(timeoutId);
        console.error(`Groq API connection failed (${model}): ${err.message}`);
      }
    }
  }

  // 3. Fallback message on failure of both providers
  return 'Having trouble answering right now - try again in a bit';
}
