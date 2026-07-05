// Generates a FIGlet ASCII text banner (like the "moriliu" logo in the reference site)
// and saves it to ascii/banner.txt
//
// Usage:
//   node scripts/generate-name-banner.js "Prashant"
//   node scripts/generate-name-banner.js "Prashant" "Small Slant"
//
// Browse fonts at figlet.org, or list installed ones with: node -e "console.log(require('figlet').fontsSync())"
// Install first: npm install figlet

import figlet from 'figlet';
import fs from 'fs';
import path from 'path';

const text = process.argv[2] || 'Prashant';
const font = process.argv[3] || 'Standard';

figlet.text(text, { font }, (err, data) => {
  if (err) {
    console.error('Figlet error:', err);
    process.exit(1);
  }
  const outPath = path.join('ascii', 'banner.txt');
  fs.mkdirSync('ascii', { recursive: true });
  fs.writeFileSync(outPath, data);
  console.log(`Saved banner -> ${outPath}\n`);
  console.log(data);
});
