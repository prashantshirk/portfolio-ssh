const QUADRANTS = [' ', '▘', '▝', '▀', '▖', '▌', '▞', '▛', '▗', '▚', '▐', '▜', '▄', '▙', '▟', '█'];

export const ellipse = (color, cx, cy, rx, ry) => ({
  color,
  box: [cx - rx, cy - ry, cx + rx, cy + ry],
  covers: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
});

export function stroke(color, points, width, pixel) {
  const segments = points.slice(1).map(([x2, y2], index) => {
    const [x1, y1] = points[index];
    const length = Math.hypot(x2 - x1, y2 - y1) || 1;
    const minWidth = (Math.abs(y2 - y1) * pixel.width + Math.abs(x2 - x1) * pixel.height) / length;
    return { x1, y1, dx: x2 - x1, dy: y2 - y1, length, reach: Math.max(width, minWidth) / 2 };
  });
  const widest = Math.max(...segments.map(({ reach }) => reach));
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    color,
    box: [Math.min(...xs) - widest, Math.min(...ys) - widest, Math.max(...xs) + widest, Math.max(...ys) + widest],
    covers: (x, y) => segments.some(({ x1, y1, dx, dy, length, reach }) => {
      const along = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / length ** 2));
      return Math.hypot(x - x1 - dx * along, y - y1 - dy * along) <= reach;
    }),
  };
}

function toCell(pixels, palette) {
  const counts = new Map();
  for (const color of pixels) counts.set(color, (counts.get(color) || 0) + 1);
  const ranked = [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a));
  if (ranked.length === 1) {
    if (ranked[0] === palette.body) return { text: '+', color: palette.grain, bg: palette.body };
    return { text: ' ', bg: ranked[0] };
  }
  const background = ranked.includes(undefined) ? undefined : ranked[0];
  const foreground = ranked.find((color) => color !== background);
  const mask = pixels.reduce((bits, color, index) => (color === background ? bits : bits | (1 << index)), 0);
  return { text: QUADRANTS[mask], color: foreground, bg: background };
}

const toRgb = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16)).join(';');

function toAnsi(cells) {
  let color;
  let background;
  let line = '';
  for (const cell of cells) {
    if (cell.bg !== background) {
      background = cell.bg;
      line += background ? `\x1b[48;2;${toRgb(background)}m` : '\x1b[49m';
    }
    if (cell.color && cell.color !== color) {
      color = cell.color;
      line += `\x1b[38;2;${toRgb(color)}m`;
    }
    line += cell.text;
  }
  return `${line}\x1b[39m\x1b[49m`;
}

const flicker = (row, seed) => Math.abs(Math.sin(row * 12.9898 + seed * 78.233) * 43758.5453) % 1;

function paintSprite(shapes, frame, pixel, halfWidth, halfHeight) {
  const width = halfWidth * 2;
  const pixels = new Array(width * halfHeight * 2);
  const toColumn = (x) => (x - frame.x) / pixel.width + halfWidth - 0.5;
  const toRow = (y) => (y - frame.y) / pixel.height + halfHeight - 0.5;
  for (const { color, box, covers } of shapes) {
    const lastRow = Math.min(halfHeight * 2 - 1, Math.floor(toRow(box[3])));
    const lastColumn = Math.min(width - 1, Math.floor(toColumn(box[2])));
    for (let row = Math.max(0, Math.ceil(toRow(box[1]))); row <= lastRow; row += 1) {
      const y = frame.y + (row + 0.5 - halfHeight) * pixel.height;
      for (let column = Math.max(0, Math.ceil(toColumn(box[0]))); column <= lastColumn; column += 1) {
        if (covers(frame.x + (column + 0.5 - halfWidth) * pixel.width, y)) pixels[row * width + column] = color;
      }
    }
  }
  return pixels;
}

export function renderSprite(stage, scene, { palette, frame, shapesFor }) {
  const { cols, rows, spriteCols, spriteRows } = stage;
  const { facing, presence, spin = 0, scale = 1, stones = [] } = scene;
  const cos = Math.cos(spin) / scale;
  const sin = Math.sin(spin) / scale;
  const unit = Math.max(frame.width / spriteCols, frame.height / (spriteRows * 2));
  const pixel = { width: unit / 2, height: unit };
  const halfWidth = Math.ceil(spriteCols * 1.3);
  const halfHeight = spriteRows + 4;
  const sprite = paintSprite(shapesFor(pixel), frame, pixel, halfWidth, halfHeight);
  const centerX = Math.round(scene.x * 2);
  const centerY = Math.round((rows - spriteRows / 2 + scene.y) * 2);
  const colorAt = (column, row) => {
    const stone = stones.find(({ x, y, radius }) => Math.hypot(column / 2 - x, row - y * 2) <= radius);
    if (stone) return row > stone.y * 2 + stone.radius * 0.3 ? palette.stoneShade : palette.stone;
    const glitch = presence < 1 ? flicker(row >> 1, scene.seed) : 0;
    if (presence < 1 && glitch >= presence) return undefined;
    const slip = Math.round((glitch - 0.5) * (1 - presence) * spriteCols * 0.6);
    const across = column - centerX - slip;
    const ahead = ((facing > 0 ? across : -across - 1) + 0.5) / 2;
    const down = row - centerY + 0.5;
    const spriteColumn = halfWidth + Math.floor((ahead * cos - down * sin) * 2);
    const spriteRow = halfHeight + Math.floor(ahead * sin + down * cos);
    if (spriteColumn < 0 || spriteColumn >= halfWidth * 2 || spriteRow < 0 || spriteRow >= halfHeight * 2) return undefined;
    return sprite[spriteRow * halfWidth * 2 + spriteColumn];
  };

  return Array.from({ length: rows }, (_, row) => toAnsi(
    Array.from({ length: cols }, (__, col) => toCell([
      colorAt(col * 2, row * 2),
      colorAt(col * 2 + 1, row * 2),
      colorAt(col * 2, row * 2 + 1),
      colorAt(col * 2 + 1, row * 2 + 1),
    ], palette)),
  ));
}
