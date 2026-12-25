import { ellipse, renderSprite, stroke } from './pixelSprite.js';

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

const FACE = { x: 985, y: 380, rx: 275, ry: 328 };
const NOSE = { x: 1008, y: 392 };
const BODY_FRAME = { x: 1040, y: 512, width: 960, height: 950 };
const FACE_FRAME = { x: 964, y: 380, width: 640, height: 670 };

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

export function renderMissMinutes(stage, time, isBlue, scene) {
  const palette = isBlue ? BLUE_PALETTE : ORANGE_PALETTE;
  return renderSprite(stage, scene, {
    palette,
    frame: stage.faceOnly ? FACE_FRAME : BODY_FRAME,
    shapesFor: (pixel) => [
      ...(stage.faceOnly ? [] : limbShapes(palette, pixel, scene.pose)),
      ...faceShapes(palette, pixel, time, scene),
    ],
  });
}
