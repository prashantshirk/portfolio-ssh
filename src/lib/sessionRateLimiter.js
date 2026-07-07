// Factory to create a session-scoped rate limiter for AI queries.
// Keeps all state localized and garbage-collects automatically when the connection drops.

/**
 * Creates a fresh, isolated rate limiter instance for a single SSH connection.
 * @returns {object} Rate limiter object containing session-scoped checks
 */
export function createRateLimiter() {
  let questionCount = 0;
  let lastAskTime = 0;
  let bypassed = false;

  return {
    /**
     * Checks if the client is allowed to ask a question.
     * @returns {boolean} True if allowed, false if rate-limited
     */
    canAsk() {
      if (bypassed) {
        return true;
      }
      if (questionCount >= 8 || Date.now() - lastAskTime < 5000) {
        return false;
      }
      return true;
    },

    /**
     * Increments the count and updates the timestamp of the last query.
     */
    recordAsk() {
      questionCount += 1;
      lastAskTime = Date.now();
    },

    /**
     * Checks if the rate limiter has been bypassed.
     * @returns {boolean} True if bypassed, false otherwise
     */
    isBypassed() {
      return bypassed;
    },

    /**
     * Validates a secret bypass code to disable rate limits for this session.
     * @param {string} code - Code submitted by the user
     * @returns {boolean} True if matches and bypass enabled, false otherwise
     */
    tryBypass(code) {
      const secret = process.env.ASK_BYPASS_CODE;
      if (secret && code === secret) {
        bypassed = true;
        return true;
      }
      return false;
    },
  };
}
