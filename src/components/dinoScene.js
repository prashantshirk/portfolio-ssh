import { REST, lerp, placeSpots, walkPose } from './missMinutesScene.js';

const ROUNDS = 24;
const THROW_TICKS = 13;
const STONES = 5;
const STONE_LIFE = 32;
const BEAT = 6;

const between = (min, max) => lerp(min, max, Math.random());
const oneOf = (items) => items[Math.floor(Math.random() * items.length)];

function flyStone({ cols, rows, spriteCols, spriteRows }, { x: startX, facing, speed, loft }, age) {
  const fullRadius = Math.max(1, spriteCols * 0.05);
  const radius = fullRadius * Math.min(1, (STONE_LIFE - age) / 6);
  const gravity = rows * 0.012;
  const floor = rows - fullRadius / 2;
  let x = startX + facing * spriteCols * 0.26;
  let y = rows - spriteRows * 0.5;
  let velocityX = facing * cols * speed;
  let velocityY = -rows * loft;
  for (let step = 0; step < age; step += 1) {
    velocityY += gravity;
    x += velocityX;
    y += velocityY;
    if (y > floor) {
      y = floor;
      velocityY *= -0.7;
    }
    if (x < fullRadius || x > cols - fullRadius) {
      x = Math.max(fullRadius, Math.min(cols - fullRadius, x));
      velocityX *= -0.8;
    }
  }
  return { x, y, radius };
}

function throwStones(stage, x) {
  const throws = Array.from({ length: STONES }, () => ({
    x,
    facing: oneOf([1, -1]),
    speed: between(0.025, 0.05),
    loft: between(0.03, 0.085),
  }));
  return {
    ticks: STONES * THROW_TICKS + STONE_LIFE,
    play: (_, tick) => {
      const current = Math.min(STONES - 1, Math.floor(tick / THROW_TICKS));
      const phase = tick - current * THROW_TICKS;
      const winding = phase < THROW_TICKS / 2;
      const done = phase >= THROW_TICKS;
      return {
        x,
        facing: throws[current].facing,
        spin: done ? 0 : winding ? 0.14 : -0.14,
        pose: { ...REST, arm: done ? 0 : winding ? -9 : 3, laugh: !winding },
        stones: throws.flatMap((stone, index) => {
          const age = tick - (index + 0.5) * THROW_TICKS;
          return age >= 0 && age < STONE_LIFE ? [flyStone(stage, stone, age)] : [];
        }),
      };
    },
  };
}

function backflip(x, hopHeight, turns) {
  return {
    ticks: 12 + turns * 14,
    play: (progress) => {
      const air = Math.max(0, Math.min(1, (progress - 0.15) / 0.7));
      const height = Math.sin(air * Math.PI);
      return {
        x,
        y: -height * hopHeight,
        spin: air * turns * Math.PI * 2,
        scale: 1 - Math.min(1, height * 2) * 0.28,
        pose: { ...REST, laugh: true },
      };
    },
  };
}

function dance(x, reach) {
  return {
    ticks: BEAT * 14,
    play: (_, tick) => {
      const beat = Math.floor(tick / BEAT);
      const swing = Math.sin((tick / BEAT) * Math.PI);
      const step = { x: 0, lift: Math.abs(swing) * 48 };
      return {
        x: x + Math.sin((tick / BEAT) * Math.PI / 2) * reach,
        facing: Math.floor(beat / 4) % 2 ? -1 : 1,
        spin: swing * 0.16,
        pose: {
          ...REST,
          leftFoot: beat % 2 ? step : REST.leftFoot,
          rightFoot: beat % 2 ? REST.rightFoot : step,
          arm: swing * 6 - 3,
          laugh: beat % 4 > 1,
        },
      };
    },
  };
}

function walk(from, to, stride, backwards = false) {
  const facing = (to >= from ? 1 : -1) * (backwards ? -1 : 1);
  return {
    ticks: Math.max(8, Math.round(Math.abs(to - from) / stride)),
    play: (progress, tick) => ({ x: lerp(from, to, progress), facing, pose: walkPose(backwards ? -tick : tick) }),
  };
}

function shuffledTricks(tricks, count) {
  const order = [];
  while (order.length < count) {
    const choices = tricks.filter((trick) => trick !== order[order.length - 1]);
    order.push(oneOf(choices));
  }
  return order;
}

export function dinoRoutine(stage) {
  const { home, left, right, outLeft, outRight, stride, hopHeight } = placeSpots(stage);
  const tricks = [
    () => throwStones(stage, home),
    () => backflip(home, hopHeight, oneOf([1, 2])),
    () => dance(home, Math.min(home - left, stage.spriteCols * 0.12)),
  ];
  const trips = [
    () => [walk(home, left, stride), walk(left, home, stride)],
    () => [walk(home, right, stride), walk(right, home, stride)],
    () => [walk(home, left, stride, true), walk(left, home, stride)],
    () => [walk(home, right, stride, true), walk(right, home, stride)],
    () => [walk(home, outRight, stride), walk(outLeft, home, stride)],
  ];
  const [opening, ...rest] = shuffledTricks(tricks, ROUNDS + 1);
  return {
    intro: [walk(outLeft, home, stride), opening()],
    loop: rest.flatMap((trick) => [...oneOf(trips)(), trick()]),
  };
}
