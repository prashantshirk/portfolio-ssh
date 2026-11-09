import net from 'node:net';

export const DEFAULT_TIME_ZONE = 'Asia/Kolkata';

// In-memory LRU cache so repeat connections from the same IP resolve instantly
const ZONE_CACHE = new Map();
const MAX_CACHE_SIZE = 500;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

function isPrivateOrLoopbackIP(ip) {
  if (!net.isIP(ip)) return true;
  if (ip === '::1' || ip === '0.0.0.0') return true;
  if (net.isIPv4(ip)) {
    if (ip.startsWith('127.') || ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) {
      return true;
    }
    const parts = ip.split('.').map(Number);
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  } else {
    const lower = ip.toLowerCase();
    if (lower.startsWith('fe80:') || lower.startsWith('fc00:') || lower.startsWith('fd00:')) return true;
  }
  return false;
}

function isValidTimeZone(zone) {
  if (typeof zone !== 'string' || !zone.trim()) return false;
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone: zone.trim() });
    return true;
  } catch {
    return false;
  }
}

function cacheSet(ip, zone) {
  if (ZONE_CACHE.size >= MAX_CACHE_SIZE) {
    const oldestKey = ZONE_CACHE.keys().next().value;
    if (oldestKey !== undefined) ZONE_CACHE.delete(oldestKey);
  }
  ZONE_CACHE.set(ip, { zone, expiresAt: Date.now() + CACHE_TTL_MS });
}

export async function lookupVisitorTimeZone(address) {
  const ip = String(address || '').replace(/^::ffff:/i, '').split('%')[0].trim();
  if (!ip || isPrivateOrLoopbackIP(ip)) {
    return DEFAULT_TIME_ZONE;
  }

  const cached = ZONE_CACHE.get(ip);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.zone;
  }

  const providers = [
    async () => {
      const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,timezone`, {
        signal: AbortSignal.timeout(2200),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.success ? data?.timezone?.id : null;
    },
    async () => {
      const res = await fetch(`https://ipapi.co/${encodeURIComponent(ip)}/timezone/`, {
        signal: AbortSignal.timeout(2200),
      });
      if (!res.ok) return null;
      const text = (await res.text()).trim();
      return text && !text.includes(' ') ? text : null;
    },
    async () => {
      const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=status,timezone`, {
        signal: AbortSignal.timeout(2200),
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data?.status === 'success' ? data?.timezone : null;
    },
  ];

  for (const probe of providers) {
    try {
      const candidate = await probe();
      if (isValidTimeZone(candidate)) {
        const cleanZone = candidate.trim();
        cacheSet(ip, cleanZone);
        return cleanZone;
      }
    } catch {
      // Try next provider
    }
  }

  return DEFAULT_TIME_ZONE;
}
