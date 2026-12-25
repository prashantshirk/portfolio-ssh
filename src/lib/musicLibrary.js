import { createHash, randomBytes } from 'node:crypto';

const LIBRARY_URL = 'http://127.0.0.1:4533';
const MATCHER_URL = 'http://127.0.0.1:8001';
const MAX_CACHED_MATCHES = 300;
const POOL_SIZE = 100;
const POOL_TTL_MS = 5 * 60 * 1000;
const MAX_LOOKUPS = 3;
const matchCache = new Map();
let pool = null;
let poolExpiresAt = 0;
let activeLookups = 0;

const clean = (value) => String(value || '').replace(/[\x00-\x1F\x7F-\x9F]/g, ' ').trim();

async function fetchSongs(serverUrl, endpoint, listKey, options) {
  const { MUSIC_URL = serverUrl, MUSIC_USER, MUSIC_PASSWORD } = process.env;
  if (!MUSIC_USER || !MUSIC_PASSWORD) return null;
  const salt = randomBytes(8).toString('hex');
  const token = createHash('md5').update(MUSIC_PASSWORD + salt).digest('hex');
  const query = new URLSearchParams({ u: MUSIC_USER, t: token, s: salt, v: '1.16.1', c: 'terminal-portfolio', f: 'json', ...options });
  try {
    const response = await fetch(`${MUSIC_URL}/rest/${endpoint}.view?${query}`, { signal: AbortSignal.timeout(6000) });
    const body = (await response.json())['subsonic-response'];
    if (body?.status !== 'ok') {
      console.error(`Music server refused ${endpoint}: ${body?.error?.message || response.status}`);
      return null;
    }
    return (body[listKey]?.song || []).map(({ id, title, artist }) => ({ id, title: clean(title), artist: clean(artist) }));
  } catch (err) {
    console.error(`Music server failed on ${endpoint}: ${err.name}`);
    return null;
  }
}

export async function randomSongs(count) {
  if (!pool || Date.now() > poolExpiresAt) {
    pool = fetchSongs(LIBRARY_URL, 'getRandomSongs', 'randomSongs', { size: POOL_SIZE });
    poolExpiresAt = Date.now() + POOL_TTL_MS;
  }
  const songs = await pool;
  if (!songs) {
    poolExpiresAt = Math.min(poolExpiresAt, Date.now() + 10000);
    return null;
  }
  const remaining = [...songs];
  return Array.from({ length: Math.min(count, remaining.length) }, () => (
    remaining.splice(Math.floor(Math.random() * remaining.length), 1)[0]));
}

export async function similarSongs(id, count) {
  if (matchCache.has(id)) return matchCache.get(id);
  if (activeLookups >= MAX_LOOKUPS) return null;
  activeLookups += 1;
  const songs = await fetchSongs(MATCHER_URL, 'getSimilarSongs', 'similarSongs', { id, count: count + 1 });
  activeLookups -= 1;
  if (!songs) return null;
  const matches = songs.filter((song) => song.id !== id).slice(0, count);
  if (matchCache.size >= MAX_CACHED_MATCHES) matchCache.delete(matchCache.keys().next().value);
  matchCache.set(id, matches);
  return matches;
}
