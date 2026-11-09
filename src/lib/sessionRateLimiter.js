// IP-persisted + global circuit-breaker rate limiter for AI queries.
// Prevents attackers from spamming connections while giving real visitors clear, actionable status.

const IP_BUCKETS = new Map();
const MAX_TRACKED_IPS = 1000;
const WINDOW_MS = 60 * 60 * 1000; // 1 hour window per IP
const MAX_QUESTIONS_PER_IP = 15; // 15 questions per hour per IP
const COOLDOWN_MS = 4000; // 4 seconds between questions

// Global daily circuit breaker across all visitors
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_GLOBAL_DAILY_QUERIES = 300;
let globalDayStart = Date.now();
let globalDailyCount = 0;

function getIpBucket(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  let bucket = IP_BUCKETS.get(key);

  if (!bucket || now - bucket.windowStart >= WINDOW_MS) {
    if (!bucket && IP_BUCKETS.size >= MAX_TRACKED_IPS) {
      const oldestKey = IP_BUCKETS.keys().next().value;
      if (oldestKey !== undefined) IP_BUCKETS.delete(oldestKey);
    }
    bucket = { count: 0, lastAskTime: 0, windowStart: now };
    IP_BUCKETS.set(key, bucket);
  }
  return bucket;
}

function checkGlobalQuota() {
  const now = Date.now();
  if (now - globalDayStart >= DAY_MS) {
    globalDayStart = now;
    globalDailyCount = 0;
  }
  return globalDailyCount < MAX_GLOBAL_DAILY_QUERIES;
}

/**
 * Creates a rate limiter instance bound to the connecting client's IP.
 * @param {string} [clientIP] - Remote IP address of the SSH client
 * @returns {object} Rate limiter object
 */
export function createRateLimiter(clientIP = '') {
  const normalizedIP = String(clientIP || '').replace(/^::ffff:/i, '').split('%')[0].trim() || 'local';
  let bypassed = false;

  return {
    checkLimit() {
      if (bypassed) return { allowed: true, bypassed: true };
      if (!checkGlobalQuota()) {
        return { allowed: false, reason: 'GLOBAL_QUOTA' };
      }
      const bucket = getIpBucket(normalizedIP);
      const now = Date.now();
      const elapsedSinceLast = now - bucket.lastAskTime;

      if (elapsedSinceLast < COOLDOWN_MS) {
        const waitSec = Math.max(1, Math.ceil((COOLDOWN_MS - elapsedSinceLast) / 1000));
        return { allowed: false, reason: 'COOLDOWN', waitSec };
      }

      if (bucket.count >= MAX_QUESTIONS_PER_IP) {
        const remainingMs = Math.max(0, WINDOW_MS - (now - bucket.windowStart));
        const remainingMin = Math.max(1, Math.ceil(remainingMs / (60 * 1000)));
        return {
          allowed: false,
          reason: 'HOURLY_LIMIT',
          remainingMin,
          count: bucket.count,
          max: MAX_QUESTIONS_PER_IP,
        };
      }

      return {
        allowed: true,
        remainingQuestions: Math.max(0, MAX_QUESTIONS_PER_IP - bucket.count),
      };
    },

    canAsk() {
      return this.checkLimit().allowed;
    },

    recordAsk() {
      const now = Date.now();
      if (now - globalDayStart >= DAY_MS) {
        globalDayStart = now;
        globalDailyCount = 0;
      }
      globalDailyCount += 1;
      const bucket = getIpBucket(normalizedIP);
      bucket.count += 1;
      bucket.lastAskTime = now;
    },

    isBypassed() {
      return bypassed;
    },

    tryBypass(code) {
      const secret = (process.env.ASK_BYPASS_CODE || '').trim();
      if (secret && code && code.trim() === secret) {
        bypassed = true;
        return true;
      }
      return false;
    },
  };
}
