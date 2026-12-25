const VISIT_GAP_MS = 10 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MAX_MESSAGES_PER_IP = 3;
const MAX_POSTS_PER_DAY = 1000;
const MAX_TRACKED_IPS = 1000;

const lastVisits = new Map();
const messageTimes = new Map();
let dayStart = 0;
let postsToday = 0;

export const CONTACT_LIMIT = 80;
export const MESSAGE_LIMIT = 500;

const clean = (value, limit) => String(value || '').replace(/[\x00-\x1F\x7F-\x9F]/g, ' ').trim().slice(0, limit);

function remember(map, ip, value) {
  map.delete(ip);
  if (map.size >= MAX_TRACKED_IPS) map.delete(map.keys().next().value);
  map.set(ip, value);
}

async function postToSheet(payload) {
  const { SHEET_URL, SHEET_SECRET } = process.env;
  if (!SHEET_URL || !SHEET_SECRET) return false;
  const now = Date.now();
  if (now - dayStart >= DAY_MS) {
    dayStart = now;
    postsToday = 0;
  }
  if (postsToday >= MAX_POSTS_PER_DAY) return false;
  postsToday += 1;
  try {
    const response = await fetch(SHEET_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, secret: SHEET_SECRET }),
      signal: AbortSignal.timeout(15000),
    });
    const result = await response.json();
    if (!result.ok) console.error(`Google Sheet rejected a ${payload.type}: ${result.error}`);
    return result.ok === true;
  } catch (err) {
    console.error(`Google Sheet request failed: ${err.message}`);
    return false;
  }
}

export function logVisit(ip) {
  const now = Date.now();
  if (now - (lastVisits.get(ip) || 0) < VISIT_GAP_MS) return;
  remember(lastVisits, ip, now);
  postToSheet({ type: 'visit', ip });
}

export async function sendMessage(ip, contact, message) {
  const now = Date.now();
  const recent = (messageTimes.get(ip) || []).filter((time) => now - time < HOUR_MS);
  if (recent.length >= MAX_MESSAGES_PER_IP) return 'limited';
  const sent = await postToSheet({
    type: 'message',
    ip,
    contact: clean(contact, CONTACT_LIMIT),
    message: clean(message, MESSAGE_LIMIT),
  });
  if (!sent) return 'failed';
  remember(messageTimes, ip, [...recent, now]);
  return 'sent';
}
