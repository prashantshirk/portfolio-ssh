const ORANGE_PALETTE = {
  body: '#F26A1B',
  grain: '#D95710',
  rim: '#C2440A',
  shine: '#FFD9A0',
  ink: '#3B1206',
  hand: '#8E2C05',
  limb: '#F26A1B',
  leg: '#A8420F',
  cream: '#F3EBCB',
  shoe: '#F26A1B',
  sole: '#A8420F',
};

const BLUE_PALETTE = {
  body: '#38BDF8',
  grain: '#25A5E3',
  rim: '#1D6FB8',
  shine: '#E0F2FE',
  ink: '#0B1F45',
  hand: '#155A9C',
  limb: '#38BDF8',
  leg: '#2563A8',
  cream: '#EAF6FF',
  shoe: '#38BDF8',
  sole: '#2563A8',
};

const QUADRANTS = [' ', '▘', '▝', '▀', '▖', '▌', '▞', '▛', '▗', '▚', '▐', '▜', '▄', '▙', '▟', '█'];

const FACE = { x: 985, y: 380, rx: 275, ry: 328 };
const NOSE = { x: 1008, y: 392 };
const BODY_FRAME = { x: 1040, y: 512, width: 960, height: 950 };
const FACE_FRAME = { x: 964, y: 380, width: 640, height: 670 };

const ellipse = (color, cx, cy, rx, ry) => ({
  color,
  box: [cx - rx, cy - ry, cx + rx, cy + ry],
  covers: (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1,
});

function stroke(color, points, width, pixel) {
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

const onDial = (turn, radius) => [
  FACE.x + Math.sin(turn * Math.PI * 2) * FACE.rx * radius,
  FACE.y - Math.cos(turn * Math.PI * 2) * FACE.ry * radius,
];

const fromNose = (turn, reach) => {
  const [x, y] = onDial(turn, 1);
  return [NOSE.x + (x - NOSE.x) * reach, NOSE.y + (y - NOSE.y) * reach];
};

const FLOOR = 990;
const HIP_Y = 690;

function legShapes(palette, line, hipX, foot) {
  const footX = hipX + foot.x;
  const ankleY = FLOOR - 85 - foot.lift;
  const kneeX = (hipX + footX) / 2 + foot.lift * 0.35;
  return [
    line(palette.leg, [[hipX, HIP_Y], [kneeX, (HIP_Y + ankleY) / 2], [footX, ankleY]], 24),
    ellipse(palette.shoe, footX - 8, ankleY + 7, 34, 32),
    ellipse(palette.shoe, footX + 14, ankleY + 40, 56, 34),
    line(palette.sole, [[footX - 30, ankleY + 67], [footX + 54, ankleY + 67]], 18),
  ];
}

function armShapes(palette, line, shoulder, elbow, wrist) {
  const reach = Math.hypot(wrist[0] - elbow[0], wrist[1] - elbow[1]) || 1;
  const forward = [(wrist[0] - elbow[0]) / reach, (wrist[1] - elbow[1]) / reach];
  const across = [-forward[1], forward[0]];
  const from = (ahead, aside) => [
    wrist[0] + forward[0] * ahead + across[0] * aside,
    wrist[1] + forward[1] * ahead + across[1] * aside,
  ];
  const fingers = [[-34, 118], [-8, 138], [20, 128]].map(([aside, ahead]) => (
    line(palette.cream, [from(50, aside * 0.7), from(ahead, aside * 1.5)], 28)
  ));
  return [
    line(palette.limb, [shoulder, elbow, wrist], 46),
    ellipse(palette.cream, ...from(46, 0), 50, 50),
    ...fingers,
    line(palette.cream, [from(40, -20), from(72, -72)], 26),
  ];
}

function limbShapes(palette, pixel, pose) {
  const line = (color, points, width) => stroke(color, points, width, pixel);
  return [
    ...legShapes(palette, line, 925, pose.leftFoot),
    ...legShapes(palette, line, 1035, pose.rightFoot),
    ...armShapes(palette, line, [715, 420], ...pose.leftArm),
    ...armShapes(palette, line, [1230, 460], ...pose.rightArm),
  ];
}

function faceShapes(palette, pixel, time, { pose, facing }) {
  const line = (color, points, width) => stroke(color, points, width, pixel);
  const fine = pixel.height <= 24;
  const shapes = [
    ellipse(palette.shine, FACE.x - 44, FACE.y - 6, FACE.rx, FACE.ry),
    ellipse(palette.rim, FACE.x - 32, FACE.y + 6, FACE.rx + 4, FACE.ry - 2),
    ellipse(palette.body, FACE.x, FACE.y, FACE.rx, FACE.ry),
  ];

  for (let hour = 0; hour < 12; hour += 1) {
    const major = hour % 3 === 0;
    if (!major && !fine) continue;
    shapes.push(line(palette.ink, [onDial(hour / 12, major ? 0.72 : 0.77), onDial(hour / 12, 0.89)], major ? 22 : 9));
  }

  if (fine) {
    const minuteTurn = (time.minute + time.second / 60) / 60;
    const hourTurn = ((time.hour % 12) + time.minute / 60) / 12;
    shapes.push(
      line(palette.hand, [[NOSE.x, NOSE.y], fromNose(minuteTurn * facing, 0.78)], 16),
      line(palette.hand, [[NOSE.x, NOSE.y], fromNose(hourTurn * facing, 0.52)], 32),
      ellipse(palette.cream, ...onDial((time.second / 60) * facing, 0.94), 15, 15),
    );
  }

  for (const eye of [{ x: 903, y: 325, rx: 60, ry: 108 }, { x: 1106, y: 345, rx: 52, ry: 102 }]) {
    if (fine) {
      for (const offset of [-28, -4, 20, 42]) {
        shapes.push(line(palette.ink, [[eye.x + offset, eye.y - eye.ry + 14], [eye.x + offset * 1.35 + 10, eye.y - eye.ry - 36]], 8));
      }
    }
    if (pose.blink) {
      shapes.push(line(palette.ink, [[eye.x - eye.rx, eye.y], [eye.x, eye.y + 26], [eye.x + eye.rx, eye.y]], 16));
      continue;
    }
    const pupilX = eye.x + pose.gaze * 24;
    if (fine) shapes.push(ellipse(palette.ink, eye.x, eye.y, eye.rx + 9, eye.ry + 9));
    shapes.push(
      ellipse(palette.cream, eye.x, eye.y, eye.rx, eye.ry),
      ellipse(palette.ink, pupilX, eye.y - 24, Math.max(32, pixel.width), eye.ry * 0.7),
    );
    if (fine) shapes.push(ellipse(palette.cream, pupilX + 13, eye.y - 62, 10, 22));
  }

  const smile = Array.from({ length: 9 }, (_, index) => {
    const across = index / 8;
    return [918 + across * 160, 480 + across * 12 + Math.sin(across * Math.PI) * 42];
  });
  shapes.push(
    ellipse(palette.ink, NOSE.x, NOSE.y, Math.max(15, pixel.width), Math.max(16, pixel.height * 0.6)),
    pose.laugh ? ellipse(palette.ink, 998, 505, 72, 44) : line(palette.ink, smile, 16),
  );
  return shapes;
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

export function renderMissMinutes(stage, time, isBlue, scene) {
  const { cols, rows, spriteCols, spriteRows, faceOnly } = stage;
  const { facing, presence } = scene;
  const palette = isBlue ? BLUE_PALETTE : ORANGE_PALETTE;
  const frame = faceOnly ? FACE_FRAME : BODY_FRAME;
  const unit = Math.max(frame.width / spriteCols, frame.height / (spriteRows * 2));
  const pixel = { width: unit / 2, height: unit };
  const halfWidth = Math.ceil(spriteCols * 1.3);
  const halfHeight = spriteRows + 4;
  const sprite = paintSprite([
    ...(faceOnly ? [] : limbShapes(palette, pixel, scene.pose)),
    ...faceShapes(palette, pixel, time, scene),
  ], frame, pixel, halfWidth, halfHeight);
  const centerX = Math.round(scene.x * 2);
  const centerY = Math.round((rows - spriteRows / 2 + scene.y) * 2);
  const colorAt = (column, row) => {
    const glitch = presence < 1 ? flicker(row >> 1, scene.seed) : 0;
    if (presence < 1 && glitch >= presence) return undefined;
    const slip = Math.round((glitch - 0.5) * (1 - presence) * spriteCols * 0.6);
    const across = column - centerX - slip;
    const spriteColumn = halfWidth + (facing > 0 ? across : -across - 1);
    const spriteRow = row - centerY + halfHeight;
    if (spriteColumn < 0 || spriteColumn >= halfWidth * 2 || spriteRow < 0) return undefined;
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
