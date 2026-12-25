import { ellipse, renderSprite, stroke } from './pixelSprite.js';

const ORANGE_PALETTE = { body: '#F26A1B', grain: '#D95710', shade: '#A8420F', cream: '#F3EBCB', ink: '#3B1206', stone: '#A39A8E', stoneShade: '#6F675E' };
const BLUE_PALETTE = { body: '#38BDF8', grain: '#25A5E3', shade: '#2563A8', cream: '#EAF6FF', ink: '#0B1F45', stone: '#A39A8E', stoneShade: '#6F675E' };

const BODY_FRAME = { x: 34, y: 29, width: 66, height: 58 };
const HEAD_FRAME = { x: 51, y: 18, width: 30, height: 30 };
const STRIDE = 62;
const LIFT = 48;
const TAPER_STEPS = 10;

function taper(color, points, from, to) {
  const spans = points.length - 1;
  return points.slice(1).flatMap(([x2, y2], span) => {
    const [x1, y1] = points[span];
    return Array.from({ length: TAPER_STEPS + 1 }, (_, step) => {
      const along = step / TAPER_STEPS;
      const radius = from + (to - from) * ((span + along) / spans);
      return ellipse(color, x1 + (x2 - x1) * along, y1 + (y2 - y1) * along, radius, radius);
    });
  });
}

function legShapes(color, hipX, foot) {
  const swing = (foot.x / STRIDE) * 7;
  const lift = (foot.lift / LIFT) * 5;
  const footX = hipX + swing;
  return [
    ...taper(color, [[hipX, 42], [hipX + 4 + swing / 2, 49 - lift], [footX, 57 - lift]], 5.5, 2.5),
    ...taper(color, [[footX, 58 - lift], [footX + 6, 58 - lift]], 2, 2),
  ];
}

function bodyShapes(palette, pose, tick, bob) {
  const wag = Math.sin(tick * 0.3) * 3;
  const armSway = pose.arm ?? (pose.laugh ? Math.sin(tick * 0.9) * 3 - 3 : Math.sin(tick * 0.5));
  return [
    ...legShapes(palette.shade, 35, pose.leftFoot),
    ...taper(palette.body, [[28, 37 - bob], [17, 41 - bob], [9, 37 + wag], [3, 31 + wag * 1.6]], 8, 1),
    ellipse(palette.body, 31, 36 - bob, 12, 11),
    ...taper(palette.body, [[36, 32 - bob], [43, 20 - bob]], 8, 7),
    ellipse(palette.cream, 38, 39 - bob, 6, 8),
    ...[0, 1, 2, 3].map((spot) => ellipse(palette.shade, 20 + spot * 4, 31 - bob - Math.max(0, spot - 2) * 4, 1.6, 1.6)),
    ...taper(palette.shade, [[42, 31 - bob], [50, 34 - bob + armSway]], 2, 1.5),
    ...legShapes(palette.body, 28, pose.rightFoot),
  ];
}

function headShapes(palette, pixel, pose, tick, bob) {
  const roar = pose.laugh ? 7 + Math.sin(tick * 0.8) * 1.5 : 3;
  const y = (value) => value - bob;
  const teeth = [51, 54, 57, 60].map((x) => stroke(palette.cream, [[x, y(20)], [x, y(22)]], 1, pixel));
  const eye = pose.blink
    ? [stroke(palette.ink, [[46, y(12)], [51, y(12)]], 1, pixel)]
    : [
      ellipse(palette.cream, 48.5, y(12), 3, 3),
      ellipse(palette.ink, 48.5 + pose.gaze * 1.3, y(12), Math.max(1.2, pixel.width), Math.max(1.4, pixel.height * 0.6)),
    ];
  return [
    ...taper(palette.body, [[41, y(26)], [45, y(17)]], 7, 7),
    ...taper(palette.ink, [[50, y(21)], [59, y(21 + roar / 2)]], roar / 2, roar / 2),
    ...taper(palette.body, [[46, y(22)], [60, y(22 + roar)]], 2.8, 2),
    ellipse(palette.body, 47, y(14), 10, 7.5),
    ellipse(palette.body, 57, y(16), 9, 5),
    ...teeth,
    ...eye,
    ellipse(palette.ink, 63, y(14), Math.max(0.7, pixel.width / 2), Math.max(0.7, pixel.height / 2)),
  ];
}

export function renderDino(stage, isBlue, scene) {
  const palette = isBlue ? BLUE_PALETTE : ORANGE_PALETTE;
  const { pose, tick } = scene;
  const bob = Math.abs(pose.leftFoot.x) / STRIDE;
  return renderSprite(stage, scene, {
    palette,
    frame: stage.faceOnly ? HEAD_FRAME : BODY_FRAME,
    shapesFor: (pixel) => [
      ...(stage.faceOnly ? [] : bodyShapes(palette, pose, tick, bob)),
      ...headShapes(palette, pixel, pose, tick, bob),
    ],
  });
}
