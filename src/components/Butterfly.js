import React, { useRef } from 'react';
import { Box, Text } from 'ink';

const h = React.createElement;

// Exact cubic Bezier path builder from butterfly.py
function path(start, segs, n = 16) {
  const pts = [start];
  let cur = start;
  for (const [c1, c2, e] of segs) {
    for (let i = 1; i <= n; i += 1) {
      const t = i / n;
      const m = 1 - t;
      pts.push([
        m ** 3 * cur[0] + 3 * m * m * t * c1[0] + 3 * m * t * t * c2[0] + t ** 3 * e[0],
        m ** 3 * cur[1] + 3 * m * m * t * c1[1] + 3 * m * t * t * c2[1] + t ** 3 * e[1],
      ]);
    }
    cur = e;
  }
  return pts;
}

const UPPER = path(
  [0.04, -0.06],
  [
    [[0.2, -0.5], [0.55, -0.95], [0.95, -0.8]],
    [[1.08, -0.6], [1.02, -0.25], [0.82, -0.08]],
    [[0.7, 0.02], [0.5, 0.08], [0.3, 0.08]],
  ],
);

const LOWER = path(
  [0.03, 0],
  [
    [[0.3, 0.02], [0.6, 0.05], [0.78, 0.22]],
    [[0.92, 0.5], [0.8, 0.85], [0.5, 0.88]],
    [[0.25, 0.88], [0.1, 0.55], [0.03, 0.2]],
  ],
);

const POLYS = [
  [LOWER, 1],
  [UPPER, 0],
]; // drawn in this order (upper on top)

const TRI = '◥◤◢◣▼◥◢';

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mix(c1, c2, t) {
  return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}

function blob(u, v, x, y, r) {
  return Math.max(0.0, 1 - Math.hypot(u - x, v - y) / r) ** 1.5;
}

function hsh(i, j, f) {
  return (((i * 73856093) ^ (j * 19349663) ^ (f * 83492791)) >>> 0) % 1000 / 1000.0;
}

function rgbToHex(r, g, b) {
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    clamp(r).toString(16).padStart(2, '0') +
    clamp(g).toString(16).padStart(2, '0') +
    clamp(b).toString(16).padStart(2, '0')
  );
}

// Replicates shade() from butterfly.py, themed in Clock Orange by default and Dark/Light Blue when toggled
function shade(u, v, lower, i, j, f, isBlue) {
  const t = Math.min(1.0, Math.max(0.0, u));
  let base;

  if (isBlue) {
    // Dark & Light Blue palette from butterfly.py
    base =
      t < 0.5
        ? mix([120, 205, 240], [45, 110, 160], Math.min(1, t * 2))
        : mix([45, 110, 160], [14, 38, 70], (t - 0.5) * 2);
    if (!lower) {
      const ang = Math.atan2(v + 0.06, Math.max(u, 0.001));
      if (Math.abs(Math.sin(ang * 13)) > 0.94) base = mix(base, [5, 15, 35], 0.6);
      base = mix(base, [145, 225, 255], blob(u, v, 0.35, -0.1, 0.22) * 0.7);
    } else {
      base = mix(base, [130, 215, 255], blob(u, v, 0.2, 0.25, 0.22) * 0.8);
      base = mix(
        base,
        [30, 95, 210],
        Math.min(1, blob(u, v, 0.28, 0.45, 0.32) + blob(u, v, 0.5, 0.62, 0.24) * 0.8) * 0.9,
      );
      base = mix(base, [215, 242, 255], blob(u, v, 0.42, 0.4, 0.15) * 0.95);
    }
  } else {
    // Default Clock Orange & Warm Ivory palette (#FF5A00 + #F3EBDD + deep ember)
    base =
      t < 0.5
        ? mix([255, 180, 105], [225, 82, 10], Math.min(1, t * 2))
        : mix([225, 82, 10], [75, 22, 4], (t - 0.5) * 2);
    if (!lower) {
      const ang = Math.atan2(v + 0.06, Math.max(u, 0.001));
      if (Math.abs(Math.sin(ang * 13)) > 0.94) base = mix(base, [30, 8, 2], 0.6);
      base = mix(base, [243, 235, 221], blob(u, v, 0.35, -0.1, 0.22) * 0.7);
    } else {
      base = mix(base, [255, 195, 95], blob(u, v, 0.2, 0.25, 0.22) * 0.8);
      base = mix(
        base,
        [255, 90, 0],
        Math.min(1, blob(u, v, 0.28, 0.45, 0.32) + blob(u, v, 0.5, 0.62, 0.24) * 0.8) * 0.9,
      );
      base = mix(base, [243, 235, 221], blob(u, v, 0.42, 0.4, 0.15) * 0.95);
    }
  }

  const [r, g, b] = base;
  const mx = Math.max(r, g, b);
  const v_ = mx / 255;
  const sat = mx ? (mx - Math.min(r, g, b)) / mx : 0;
  const hVal = hsh(i, j, 0);
  const s = hsh(i, j, f);

  if (v_ > 0.8 && sat < 0.4) {
    return [TRI[Math.floor(hVal * 7)], isBlue ? '#E0F2FE' : '#F3EBDD'];
  }
  if (isBlue) {
    if (b > 170 && r < 90) return [hVal > 0.7 ? '*' : '+', '#38BDF8'];
    if (s > 0.97) return ['+', '#7DD3FC'];
    if (s < 0.025) return ['+', '#1D4ED8'];
  } else {
    if (r > 180 && g < 115) return [hVal > 0.7 ? '*' : '+', '#FF5A00'];
    if (s > 0.97) return ['+', '#FF7A20'];
    if (s < 0.025) return ['+', '#F3EBDD'];
  }

  const ch = v_ > 0.5 ? '•' : v_ > 0.3 ? (hVal > 0.5 ? '-' : '+') : v_ > 0.15 ? '-' : '·';
  const k = 1.35;
  return [
    ch,
    rgbToHex(
      Math.min(255, r * k + (isBlue ? 10 : 20)),
      Math.min(255, g * k + (isBlue ? 20 : 15)),
      Math.min(255, b * k + (isBlue ? 35 : 10)),
    ),
  ];
}

function getContentBounds(screen, containerW, containerH) {
  const cx = containerW / 2;
  const cy = containerH / 2;

  if (screen === 'about') {
    const wide = containerW + 2 >= 110 && containerH + 3 >= 32;
    const compact = containerW + 2 < 70 || containerH + 3 < 24;
    const small = containerW + 2 < 50 || containerH + 3 < 20;
    const clockCols = wide ? 31 : small ? 15 : compact ? 19 : 27;
    const clockRows = wide ? 15 : small ? 9 : compact ? 11 : 15;

    if (compact) {
      return {
        clock: null,
        rects: [{ left: cx - 23, right: cx + 23, top: cy - (clockRows / 2 + 4), bottom: cy + (clockRows / 2 + 4) }],
      };
    }

    const infoWidth = Math.max(22, Math.min(36, containerW - 6 - clockCols - 6));
    const totalW = clockCols + 4 + infoWidth;
    const startX = Math.floor((containerW - totalW) / 2);

    return {
      clock: {
        cx: startX + clockCols / 2,
        cy,
        rx: clockCols / 2 + 1.0,
        ry: clockRows / 2 + 0.6,
      },
      rects: [
        {
          left: startX + clockCols + 2,
          right: startX + totalW + 1,
          top: cy - 5,
          bottom: cy + 5,
        },
      ],
    };
  }

  if (screen === 'links') {
    return {
      clock: null,
      rects: [{ left: cx - 29, right: cx + 29, top: cy - 4.5, bottom: cy + 4.5 }],
    };
  }

  if (screen === 'projects') {
    return {
      clock: null,
      rects: [{ left: cx - 26, right: cx + 26, top: cy - 8.5, bottom: cy + 8.5 }],
    };
  }

  return {
    clock: null,
    rects: [{ left: cx - 27, right: cx + 27, top: cy - 7.5, bottom: cy + 7.5 }],
  };
}

function isCellOccupied(c, r, bounds) {
  if (bounds.clock) {
    const { cx, cy, rx, ry } = bounds.clock;
    if (((c - cx) / rx) ** 2 + ((r - cy) / ry) ** 2 <= 1) return true;
  }
  for (const rect of bounds.rects) {
    if (c >= rect.left && c <= rect.right && r >= rect.top && r <= rect.bottom) return true;
  }
  return false;
}

export default function Butterfly({ width: cols, height: rows, screen, frame = 0, themeColor = '#FF5A00' }) {
  const stateRef = useRef(null);

  if (cols < 44 || rows < 12) return null;

  const isBlue = themeColor === '#38BDF8' || themeColor === '#3498DB';
  const W = cols;
  const H = rows * 2.0; // square units (1 cell wide x 2 tall, matching butterfly.py)
  const bounds = getContentBounds(screen, cols, rows);

  // Initialize or step computationally random criss-cross flight + boundary bump physics
  if (!stateRef.current || stateRef.current.lastCols !== cols || stateRef.current.lastRows !== rows) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.6 + Math.random() * 1.4;
    stateRef.current = {
      cx: Math.random() < 0.5 ? W * 0.14 : W * 0.86,
      cy: Math.random() < 0.5 ? H * 0.18 : H * 0.82,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      z: 0.9 + Math.random() * 0.25, // front/back 3D depth scale
      vz: (Math.random() - 0.5) * 0.06,
      flapPhase: Math.random() * Math.PI * 2,
      bumpSquish: 0,
      lastFrame: frame,
      lastCols: cols,
      lastRows: rows,
    };
  }

  const st = stateRef.current;
  if (st.lastFrame !== frame) {
    st.lastFrame = frame;

    // 1. Random RNG turbulence & sudden criss-cross direction shifts
    st.vx += (Math.random() - 0.5) * 0.75;
    st.vy += (Math.random() - 0.5) * 0.75;
    st.vz += (Math.random() - 0.5) * 0.05;

    // Occasional sudden random dart in a totally new diagonal/up/down/front/back direction
    if (Math.random() < 0.08) {
      const randAngle = Math.random() * Math.PI * 2;
      const randSpeed = 1.8 + Math.random() * 1.8;
      st.vx = Math.cos(randAngle) * randSpeed;
      st.vy = Math.sin(randAngle) * randSpeed;
      st.vz = (Math.random() - 0.5) * 0.12;
    }

    // Clamp velocity so it always keeps moving crisply without stalling
    const spd = Math.hypot(st.vx, st.vy) || 1;
    const targetSpd = Math.max(1.2, Math.min(3.2, spd));
    st.vx = (st.vx / spd) * targetSpd;
    st.vy = (st.vy / spd) * targetSpd;

    // Front-and-back depth oscillation (random 3D zoom in/out)
    st.vz = Math.max(-0.09, Math.min(0.09, st.vz));
    st.z += st.vz;
    if (st.z < 0.68) {
      st.z = 0.68;
      st.vz = Math.abs(st.vz) + Math.random() * 0.04;
    } else if (st.z > 1.22) {
      st.z = 1.22;
      st.vz = -Math.abs(st.vz) - Math.random() * 0.04;
    }

    let nextX = st.cx + st.vx;
    let nextY = st.cy + st.vy;
    let bumped = false;

    // 2. Bounce off outer screen walls with random scatter
    const padX = 4;
    const padY = 4;
    if (nextX < padX) {
      nextX = padX;
      st.vx = Math.abs(st.vx) * (0.85 + Math.random() * 0.35);
      st.vy += (Math.random() - 0.5) * 1.5;
      bumped = true;
    } else if (nextX > W - padX) {
      nextX = W - padX;
      st.vx = -Math.abs(st.vx) * (0.85 + Math.random() * 0.35);
      st.vy += (Math.random() - 0.5) * 1.5;
      bumped = true;
    }
    if (nextY < padY) {
      nextY = padY;
      st.vy = Math.abs(st.vy) * (0.85 + Math.random() * 0.35);
      st.vx += (Math.random() - 0.5) * 1.5;
      bumped = true;
    } else if (nextY > H - padY) {
      nextY = H - padY;
      st.vy = -Math.abs(st.vy) * (0.85 + Math.random() * 0.35);
      st.vx += (Math.random() - 0.5) * 1.5;
      bumped = true;
    }

    // 3. Bump & collapse against text/clock boundaries and turn back randomly
    const allRects = bounds.clock
      ? [
          ...bounds.rects,
          {
            left: bounds.clock.cx - bounds.clock.rx,
            right: bounds.clock.cx + bounds.clock.rx,
            top: bounds.clock.cy - bounds.clock.ry,
            bottom: bounds.clock.cy + bounds.clock.ry,
          },
        ]
      : bounds.rects;

    const wingBufferX = 3.5;
    const wingBufferY = 3.5;
    for (const r of allRects) {
      const rLeft = r.left - wingBufferX;
      const rRight = r.right + wingBufferX;
      const rTop = r.top * 2 - wingBufferY;
      const rBottom = r.bottom * 2 + wingBufferY;

      if (nextX >= rLeft && nextX <= rRight && nextY >= rTop && nextY <= rBottom) {
        const dLeft = Math.abs(nextX - rLeft);
        const dRight = Math.abs(rRight - nextX);
        const dTop = Math.abs(nextY - rTop);
        const dBottom = Math.abs(rBottom - nextY);
        const minD = Math.min(dLeft, dRight, dTop, dBottom);

        // Reflect off the boundary surface + random scatter so it turns back like a physical bump
        if (minD === dLeft) {
          nextX = rLeft - 0.5;
          st.vx = -Math.abs(st.vx) * (0.9 + Math.random() * 0.4);
          st.vy += (Math.random() - 0.5) * 2.0;
        } else if (minD === dRight) {
          nextX = rRight + 0.5;
          st.vx = Math.abs(st.vx) * (0.9 + Math.random() * 0.4);
          st.vy += (Math.random() - 0.5) * 2.0;
        } else if (minD === dTop) {
          nextY = rTop - 0.5;
          st.vy = -Math.abs(st.vy) * (0.9 + Math.random() * 0.4);
          st.vx += (Math.random() - 0.5) * 2.0;
        } else {
          nextY = rBottom + 0.5;
          st.vy = Math.abs(st.vy) * (0.9 + Math.random() * 0.4);
          st.vx += (Math.random() - 0.5) * 2.0;
        }
        bumped = true;
      }
    }

    st.cx = nextX;
    st.cy = nextY;
    st.flapPhase += 0.55 + Math.random() * 0.25;
    if (bumped) {
      // Collapse wings inward briefly on bump impact
      st.bumpSquish = 1.0;
    } else {
      st.bumpSquish = Math.max(0, st.bumpSquish - 0.35);
    }
  }

  const cx = st.cx;
  const cy = st.cy;
  const rot = Math.max(-0.35, Math.min(0.35, st.vx * 0.11)) + Math.sin(frame * 0.2) * 0.06;
  const baseSize = Math.min(W * 0.14, H * 0.26);
  const size = Math.max(6.5, Math.min(13.5, baseSize * st.z));
  const rawFlap = 0.4 + 0.6 * Math.abs(Math.cos(st.flapPhase));
  // When bumping into a boundary, wings collapse/fold inward before springing back
  const flap = rawFlap * (1 - 0.55 * st.bumpSquish);
  const cr = Math.cos(rot);
  const sr = Math.sin(rot);

  const grid = Array.from({ length: rows }, () => Array(cols).fill(null));

  // Scanline Bezier polygon rasterizer (exact algorithm from butterfly.py)
  for (const [pts, lower] of POLYS) {
    for (const side of [1, -1]) {
      const sp = [];
      for (const [u, v] of pts) {
        const X = side * flap * u * size;
        const Y = v * size;
        sp.push([cx + X * cr - Y * sr, cy + X * sr + Y * cr]);
      }
      for (let r = 0; r < rows; r += 1) {
        const ys = (r + 0.5) * 2;
        const xs = [];
        for (let k = 0; k < sp.length; k += 1) {
          const [x1, y1] = sp[k];
          const [x2, y2] = sp[(k + 1) % sp.length];
          if ((y1 <= ys && ys < y2) || (y2 <= ys && ys < y1)) {
            xs.push(x1 + ((ys - y1) * (x2 - x1)) / (y2 - y1));
          }
        }
        xs.sort((a, b) => a - b);
        for (let a = 0; a < xs.length - 1; a += 2) {
          const cStart = Math.max(0, Math.ceil(xs[a] - 0.5));
          const cEnd = Math.min(cols - 1, Math.floor(xs[a + 1] - 0.5));
          for (let c = cStart; c <= cEnd; c += 1) {
            const dx = c + 0.5 - cx;
            const dy = ys - cy;
            const X = dx * cr + dy * sr;
            const Y = -dx * sr + dy * cr;
            const u = (side * X) / (size * flap);
            const v = Y / size;
            const [ch, color] = shade(u, v, lower, c, r, frame, isBlue);
            grid[r][c] = { ch, color };
          }
        }
      }
    }
  }

  // Body (#), head (@), and antennae (·) from butterfly.py
  const minR = Math.max(0, Math.floor((cy - size * 0.6) / 2));
  const maxR = Math.min(rows - 1, Math.ceil((cy + size * 0.6) / 2));
  const minC = Math.max(0, Math.floor(cx - size * 0.5));
  const maxC = Math.min(cols - 1, Math.ceil(cx + size * 0.5));

  for (let r = minR; r <= maxR; r += 1) {
    const ys = (r + 0.5) * 2;
    for (let c = minC; c <= maxC; c += 1) {
      const dx = c + 0.5 - cx;
      const dy = ys - cy;
      const X = (dx * cr + dy * sr) / size;
      const Y = (-dx * sr + dy * cr) / size;
      if ((X / 0.06) ** 2 + ((Y - 0.08) / 0.32) ** 2 < 1) {
        grid[r][c] = { ch: '#', color: isBlue ? '#4696EB' : '#FF5A00' };
      } else if ((X / 0.05) ** 2 + ((Y + 0.12) / 0.08) ** 2 < 1) {
        grid[r][c] = { ch: '@', color: isBlue ? '#AAE6FF' : '#F3EBDD' };
      }
    }
  }

  for (const s of [1, -1]) {
    for (let i = 0; i < 14; i += 1) {
      const q = i / 13;
      const X = s * (0.01 + 0.17 * q) * size;
      const Y = (-0.16 - 0.18 * q + 0.1 * q * (1 - q)) * size;
      const c = Math.floor(cx + X * cr - Y * sr);
      const r = Math.floor((cy + X * sr + Y * cr) / 2);
      if (c >= 0 && c < cols && r >= 0 && r < rows) {
        grid[r][c] = { ch: '·', color: isBlue ? '#78DCFF' : '#FFA652' };
      }
    }
  }

  // Emit only non-empty segments outside occupied content boundaries
  const rowBoxes = [];
  for (let r = 0; r < rows; r += 1) {
    let segStart = -1;
    let segCells = [];

    const flushSegment = () => {
      if (segCells.length === 0) return;
      const runs = [];
      for (const cell of segCells) {
        const prev = runs[runs.length - 1];
        if (prev && prev.color === cell.color) prev.text += cell.ch;
        else runs.push({ text: cell.ch, color: cell.color });
      }
      rowBoxes.push(
        h(
          Box,
          {
            key: `bf-${r}-${segStart}`,
            position: 'absolute',
            marginLeft: segStart,
            marginTop: r,
          },
          h(
            Text,
            null,
            ...runs.map((run, idx) => h(Text, { key: idx, color: run.color }, run.text)),
          ),
        ),
      );
      segCells = [];
      segStart = -1;
    };

    for (let c = 0; c < cols; c += 1) {
      const cell = grid[r][c];
      if (cell && !isCellOccupied(c, r, bounds)) {
        if (segStart === -1) segStart = c;
        segCells.push(cell);
      } else {
        flushSegment();
      }
    }
    flushSegment();
  }

  return h(React.Fragment, null, ...rowBoxes);
}
