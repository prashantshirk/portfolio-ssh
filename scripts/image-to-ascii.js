// Converts any image (jpg/png) into ASCII text and saves it to ascii/portrait.txt
//
// Usage:
//   node scripts/image-to-ascii.js path/to/photo.jpg
//   node scripts/image-to-ascii.js path/to/photo.jpg 60        (custom width in chars)
//
// Install first:  npm install asciify-image

import asciify from 'asciify-image';
import fs from 'fs';
import path from 'path';

const inputPath = process.argv[2];
const width = parseInt(process.argv[3] || '60', 10);

if (!inputPath) {
  console.error('Usage: node scripts/image-to-ascii.js <path-to-image> [width]');
  process.exit(1);
}

const options = {
  fit: 'box',      // 'box' | 'width' | 'height' | 'original'
  width,            // character width of the output
  height: Math.round(width * 0.5), // terminal chars are ~2x taller than wide, this keeps aspect roughly right
  color: false,     // true = ANSI color codes baked into output (bigger, but colorful)
  format: 'string',
};

asciify(inputPath, options, (err, converted) => {
  if (err) {
    console.error('Conversion failed:', err.message);
    process.exit(1);
  }

  const outPath = path.join('ascii', 'portrait.txt');
  fs.mkdirSync('ascii', { recursive: true });
  fs.writeFileSync(outPath, converted);
  console.log(`Saved ASCII art -> ${outPath}`);
  console.log('\nPreview:\n');
  console.log(converted);
});
