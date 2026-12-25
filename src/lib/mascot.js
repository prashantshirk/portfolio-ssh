const MASCOTS = ['clock', 'dino'];

export function pickMascot() {
  if (MASCOTS.includes(process.env.MASCOT)) return process.env.MASCOT;
  return MASCOTS[Math.floor(Math.random() * MASCOTS.length)];
}
