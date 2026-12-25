const RELAXED_LEFT = [[650, 500], [640, 625]];
const RELAXED_RIGHT = [[1285, 540], [1310, 640]];
const PRESENT = [[1300, 560], [1365, 635]];
const STANDING = { x: 0, lift: 0 };
const TICKS_PER_STEP = 10;

export const REST = {
  leftFoot: STANDING,
  rightFoot: STANDING,
  leftArm: RELAXED_LEFT,
  rightArm: RELAXED_RIGHT,
  gaze: 0.3,
  blink: false,
  laugh: false,
};

export const lerp = (from, to, amount) => from + (to - from) * amount;
const ease = (amount) => amount * amount * (3 - 2 * amount);
const chance = (seed) => Math.abs(Math.sin(seed * 127.1 + 311.7) * 43758.5453) % 1;

export function walkPose(tick) {
  const swing = (tick / TICKS_PER_STEP) * Math.PI * 2;
  const stride = Math.sin(swing);
  const lift = Math.cos(swing);
  return {
    ...REST,
    leftFoot: { x: stride * 62, lift: Math.max(0, lift) * 48 },
    rightFoot: { x: -stride * 62, lift: Math.max(0, -lift) * 48 },
    leftArm: [[650, 500], [648 - stride * 58, 615]],
    rightArm: [[1290, 545], [1310 + stride * 58, 630]],
    gaze: 1,
  };
}

function wavePose(tick) {
  const sway = Math.sin(tick * 0.9) * 48;
  return { ...REST, rightArm: [[1320, 400], [1350 + sway, 285]], laugh: true };
}

const cheerPose = (tick) => {
  const sway = Math.sin(tick * 1.1) * 26;
  return {
    ...REST,
    leftArm: [[625, 380], [610 - sway, 265]],
    rightArm: [[1325, 400], [1350 + sway, 280]],
    laugh: true,
  };
};

const lookAround = (progress) => Math.sin(progress * Math.PI * 4);

function buildActs(spots) {
  const stand = (x, ticks, pose) => ({ ticks, play: () => ({ x, pose }) });
  const walk = (from, to, stride) => ({
    ticks: Math.max(8, Math.round(Math.abs(to - from) / stride)),
    play: (progress, tick) => ({
      x: lerp(from, to, progress),
      y: -Math.abs(Math.sin((tick / TICKS_PER_STEP) * Math.PI * 2)) * 0.5,
      facing: to >= from ? 1 : -1,
      pose: walkPose(tick),
    }),
  });
  const wave = (x) => ({ ticks: 26, play: (_, tick) => ({ x, pose: wavePose(tick) }) });
  const hop = (x, height) => ({
    ticks: 24,
    play: (progress, tick) => ({ x, y: -Math.abs(Math.sin(progress * Math.PI * 3)) * height, pose: cheerPose(tick) }),
  });
  const duck = (x, depth) => ({
    ticks: 52,
    play: (progress) => {
      const down = ease(Math.min(1, progress / 0.18, (1 - progress) / 0.1));
      return { x, y: depth * down, pose: { ...REST, gaze: lookAround(progress) } };
    },
  });
  const vanish = (from, to) => ({
    ticks: 34,
    play: (progress, tick) => ({
      x: progress < 0.5 ? from : to,
      presence: Math.max(0, Math.min(1, Math.abs(progress - 0.5) * 4 - 0.5)),
      pose: progress < 0.5 ? wavePose(tick) : cheerPose(tick),
    }),
  });
  const peek = (x, facing) => ({
    ticks: 34,
    play: (progress) => ({ x, facing, pose: { ...REST, gaze: lookAround(progress) } }),
  });
  const gone = (x) => ({ ticks: 10, play: () => ({ x, presence: 0, pose: REST }) });

  const { home, left, right, outLeft, outRight, peekLeft, peekRight, stride, hopHeight, duckDepth } = spots;
  const present = { ...REST, rightArm: PRESENT };
  const routines = [
    [walk(home, right, stride), stand(right, 24, present), wave(right), walk(right, home, stride)],
    [walk(home, outLeft, stride), gone(outLeft), walk(outLeft, peekLeft, stride), peek(peekLeft, 1), walk(peekLeft, home, stride), hop(home, hopHeight)],
    [duck(home, duckDepth), hop(home, hopHeight)],
    [vanish(home, left), wave(left), walk(left, home, stride)],
    [walk(home, outRight, stride), gone(outRight), walk(outRight, peekRight, stride), peek(peekRight, -1), walk(peekRight, home, stride), wave(home)],
    [walk(home, left, stride), duck(left, duckDepth), vanish(left, right), hop(right, hopHeight), walk(right, home, stride)],
  ];
  const intro = [walk(outLeft, home, stride), wave(home), stand(home, 30, present)];
  const loop = routines.flatMap((routine) => [...routine, stand(home, 30, present)]);
  return { intro, loop };
}

export function placeSpots({ cols, rows, spriteCols, spriteRows, faceOnly }) {
  const half = spriteCols / 2;
  const roam = Math.max(0, cols / 2 - half);
  const home = cols / 2;
  return {
    home,
    left: home - roam,
    right: home + roam,
    outLeft: -half - 1,
    outRight: cols + half + 1,
    peekLeft: half * 0.1,
    peekRight: cols - half * 0.1,
    stride: Math.max(0.5, spriteCols / 45),
    hopHeight: rows - spriteRows,
    duckDepth: spriteRows * (faceOnly ? 0.35 : 0.56),
  };
}

const totalTicks = (acts) => acts.reduce((total, act) => total + act.ticks, 0);

function visibleBounds(stage, x, y) {
  const reach = stage.spriteCols * 0.65;
  const left = Math.max(0, Math.floor(x - reach));
  const right = Math.min(stage.cols, Math.ceil(x + reach));
  const top = Math.max(0, Math.floor(stage.rows - stage.spriteRows + y));
  return left < right && top < stage.rows ? { left, right, top, bottom: stage.rows } : null;
}

export function playActs({ intro, loop }, frame, stage) {
  const introTicks = totalTicks(intro);
  const acts = frame < introTicks ? intro : loop;
  let tick = frame < introTicks ? frame : (frame - introTicks) % totalTicks(loop);
  let index = 0;
  while (tick >= acts[index].ticks) {
    tick -= acts[index].ticks;
    index += 1;
  }
  const act = acts[index];
  const { x, y = 0, facing = 1, presence = 1, pose, ...effects } = act.play(tick / act.ticks, tick);
  return {
    ...effects,
    x,
    y,
    facing,
    presence,
    tick: frame,
    seed: chance(frame),
    pose: { ...pose, blink: frame % 37 < 2 },
    bounds: presence > 0 ? visibleBounds(stage, x, y) : null,
  };
}

export const missMinutesScene = (frame, stage) => playActs(buildActs(placeSpots(stage)), frame, stage);
