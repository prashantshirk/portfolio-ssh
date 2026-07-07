// Service to query Gemini and Groq APIs with timeout fallback and terminal escape sequence filtering.
// Dependency-free implementation using built-in fetch.

export const SCOPED_CONTEXT =
`You are an AI assistant representing Prashant Shirke. Use the following biography to answer questions about him:

Prashant Shirke is a B.Sc. Information Technology student at Mumbai University.
He is actively building his expertise towards software engineering and machine learning engineering roles.
For his personal infrastructure, he self-hosts a custom music streaming stack using Navidrome, Feishin, and Cloudflare Tunnels on an Azure VM.
During an ISRO hackathon, he worked on infrared image colorization using a Pix2Pix generative adversarial network.
His project portfolio includes Sage, an AI-powered productivity operations assistant, and MumbaiRain, a real-time flood-risk tracking application.

Instructions:
- Answer the user's question in 2-4 sentences.
- Respond in plain text only. Do not use any markdown formatting (like asterisks, hashtags, lists, bold text, or backticks), as the output renders directly in a terminal.
- Only answer questions about Prashant - his background, projects, and interests.
- If asked about anything unrelated, such as general knowledge, coding help, or unrelated topics, politely decline and redirect the user back to asking about Prashant instead of answering the query.
- If a question is related to Prashant but the answer is not found in this biography, say honestly that you do not have information on that topic instead of making up facts.`;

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

  // 1. Try Google Gemini API (gemini-3.1-flash-lite)
  if (process.env.GEMINI_API_KEY) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`;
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
        console.error(`Gemini API error: Status ${response.status}`);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      console.error(`Gemini API connection failed: ${err.message}`);
    }
  }

  // 2. Fall back to Groq API (llama-3.3-70b-versatile)
  if (process.env.GROQ_API_KEY) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    try {
      const url = 'https://api.groq.com/openai/v1/chat/completions';
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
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
        console.error(`Groq API error: Status ${response.status}`);
      }
    } catch (err) {
      clearTimeout(timeoutId);
      console.error(`Groq API connection failed: ${err.message}`);
    }
  }

  // 3. Fallback message on failure of both providers
  return 'Having trouble answering right now - try again in a bit';
}
