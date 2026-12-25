import { createHash } from 'node:crypto';

const MASCOTS = ['clock', 'dino'];
const DINO_ONE_IN = 3;

export function mascotFor(ip) {
  if (MASCOTS.includes(process.env.MASCOT)) return process.env.MASCOT;
  if (!ip || ip === 'unknown') return 'clock';
  return createHash('sha256').update(ip).digest().readUInt32BE(0) % DINO_ONE_IN === 0 ? 'dino' : 'clock';
}
