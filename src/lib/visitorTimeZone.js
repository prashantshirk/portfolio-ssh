import net from 'node:net';

export async function lookupVisitorTimeZone(address) {
  const ip = String(address || '').replace(/^::ffff:/i, '').split('%')[0];
  if (!net.isIP(ip) || net.isIPv4(ip) && ip.startsWith('127.')) return null;

  try {
    const response = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,timezone`, {
      signal: AbortSignal.timeout(2500),
    });
    if (!response.ok) return null;
    const result = await response.json();
    const zone = result?.success ? result?.timezone?.id : null;
    if (typeof zone !== 'string') return null;
    // Validate the IANA time zone before passing it into Intl.
    new Intl.DateTimeFormat('en', { timeZone: zone });
    return zone;
  } catch {
    return null;
  }
}
