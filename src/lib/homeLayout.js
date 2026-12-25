const NAME = { kind: 'name', text: 'Prashant Shirke' };
const LOCATION = { kind: 'location', text: 'Mumbai, India' };
const SHORT_BIO = [NAME, { kind: 'intro', text: 'I build things that talk back.' }, { kind: 'invite', text: 'Got an idea? See Links.' }, LOCATION];
const FULL_BIO = [
  NAME,
  { kind: 'intro', text: 'I build things that talk back.' },
  { kind: 'work', text: 'AI agents, and services that stay calm under load. One handled 150,000+ live events in a day without losing a customer message. Currently an AI intern.' },
  { kind: 'invite', text: 'Got something to build? Find me in Links.' },
  LOCATION,
];

const TEXT_VARIANTS = [
  { bio: 'full', segments: FULL_BIO, spacing: 1, minWidth: 24, maxWidth: 36, weight: 1 },
  { bio: 'short', segments: SHORT_BIO, spacing: 1, minWidth: 18, maxWidth: 32, weight: 0.8 },
  { bio: 'short', segments: SHORT_BIO, spacing: 0, minWidth: 18, maxWidth: 32, weight: 0.65 },
  { bio: 'name', segments: [NAME], spacing: 0, minWidth: 15, maxWidth: 15, weight: 0.6 },
];

const MAX_ROWS = 28;
const MIN_BODY_ROWS = 12;
const MIN_FACE_ROWS = 5;
const MAX_HEADROOM = 2;
const BODY_ASPECT = 2.1;
const FACE_ASPECT = 2;
const ROAMING_ASPECT = 3;
const COLUMN_ROWS_KEPT = 0.85;
const TIME_BLOCK = { kind: 'time', text: '00:00:00' };

function wrap(value, limit) {
  const lines = [''];
  for (const word of value.split(' ')) {
    const line = lines[lines.length - 1];
    if (line && line.length + word.length + 1 > limit) lines.push(word);
    else lines[lines.length - 1] = line ? `${line} ${word}` : word;
  }
  return lines;
}

function layoutText({ segments, spacing }, limit, direction, showTime) {
  const timed = direction === 'column' ? [TIME_BLOCK, ...segments] : [...segments, TIME_BLOCK];
  let height = 0;
  let width = 0;
  const blocks = (showTime ? timed : segments).map(({ kind, text }, index) => {
    const lines = wrap(text, limit);
    const marginTop = index ? spacing : 0;
    height += marginTop + lines.length;
    width = Math.max(width, ...lines.map((line) => line.length));
    return { kind, text: lines.join('\n'), height: lines.length, marginTop };
  });
  return { blocks, width, height };
}

function fitSprite(availableCols, availableRows) {
  const fit = (aspect) => Math.min(MAX_ROWS, availableRows, Math.floor(availableCols / aspect));
  const bodyRows = fit(BODY_ASPECT);
  if (bodyRows >= MIN_BODY_ROWS) return { faceOnly: false, spriteRows: bodyRows, spriteCols: Math.round(bodyRows * BODY_ASPECT) };
  const faceRows = Math.min(MIN_BODY_ROWS - 1, fit(FACE_ASPECT));
  if (faceRows >= MIN_FACE_ROWS) return { faceOnly: true, spriteRows: faceRows, spriteCols: faceRows * FACE_ASPECT };
  return { faceOnly: true, spriteRows: 0, spriteCols: 0 };
}

function leaveRoom(sprite, stageCols, rowsKept) {
  if (sprite.faceOnly) return sprite;
  const roomyRows = Math.floor(stageCols / ROAMING_ASPECT);
  const spriteRows = Math.max(MIN_BODY_ROWS, Math.ceil(sprite.spriteRows * rowsKept), Math.min(sprite.spriteRows, roomyRows));
  return { faceOnly: false, spriteRows, spriteCols: Math.round(spriteRows * BODY_ASPECT) };
}

const spriteSize = ({ spriteRows, faceOnly }) => (spriteRows ? spriteRows * (faceOnly ? 0.5 : 1) : 0.1);

export function homeLayout(terminalWidth, terminalHeight) {
  const areaWidth = Math.max(1, terminalWidth - 2);
  const areaHeight = Math.max(1, terminalHeight - 3);
  const sideMargin = Math.round(areaWidth * (areaWidth >= 100 ? 0.07 : 0.03));
  const usableWidth = areaWidth - sideMargin;
  const usableHeight = areaHeight - Math.floor(areaHeight * 0.1);
  const rowGap = areaWidth >= 120 ? 6 : areaWidth >= 60 ? 4 : 2;
  const bestByDirection = {};
  let topScore = 0;
  let topDirection = null;

  for (const variant of TEXT_VARIANTS) {
    for (let limit = variant.maxWidth; limit >= variant.minWidth; limit -= 1) {
      for (const direction of ['row', 'column']) {
        for (const showTime of [true, false]) {
          const info = layoutText(variant, limit, direction, showTime);
          if (info.width > usableWidth || info.height > usableHeight) continue;
          const isRow = direction === 'row';
          const gap = isRow ? rowGap : variant.spacing;
          const stageCols = isRow ? usableWidth - info.width - gap : areaWidth;
          const largest = isRow ? fitSprite(stageCols, usableHeight) : fitSprite(usableWidth, usableHeight - info.height - gap);
          const sprite = leaveRoom(largest, stageCols, isRow ? 0 : COLUMN_ROWS_KEPT);
          const weight = variant.weight * (showTime ? 1 : 0.8);
          const roam = sprite.spriteRows ? Math.min(1, stageCols / (sprite.spriteRows * ROAMING_ASPECT)) : 1;
          const largestScore = spriteSize(largest) * weight;
          const score = isRow ? spriteSize(sprite) * roam ** 2 * weight : largestScore;
          const rival = bestByDirection[direction];
          if (!rival || score > rival.score) {
            bestByDirection[direction] = { score, direction, bio: variant.bio, showTime, info, gap: sprite.spriteRows ? gap : 0, sprite };
          }
          if (largestScore > topScore) {
            topScore = largestScore;
            topDirection = direction;
          }
        }
      }
    }
  }

  let best = bestByDirection[topDirection];
  if (!best) {
    const nameOnly = TEXT_VARIANTS[TEXT_VARIANTS.length - 1];
    best = { direction: 'column', bio: 'name', showTime: false, info: layoutText(nameOnly, 15, 'column', false), gap: 0, sprite: fitSprite(0, 0) };
  }

  const { direction, info, gap, sprite } = best;
  const center = (space, size) => Math.max(0, Math.floor((space - size) / 2));
  const besideStage = direction === 'row' && sprite.spriteRows > 0;
  const rowsLeft = areaHeight - sprite.spriteRows - (besideStage ? 0 : gap + info.height);
  const stageRows = sprite.spriteRows ? sprite.spriteRows + Math.max(0, Math.min(MAX_HEADROOM, rowsLeft)) : 0;
  const infoLeft = besideStage ? usableWidth - info.width : center(areaWidth, info.width);
  const stageTop = center(areaHeight, besideStage ? stageRows : stageRows + gap + info.height);
  const infoTop = besideStage ? center(areaHeight, info.height) : stageTop + stageRows + gap;

  return {
    direction,
    stage: { cols: besideStage ? infoLeft - gap : areaWidth, rows: stageRows, ...sprite },
    stageTop,
    info: { left: infoLeft, right: infoLeft + info.width, top: infoTop, bottom: infoTop + info.height },
    infoWidth: info.width,
    areaWidth,
    areaHeight,
    blocks: info.blocks,
  };
}
