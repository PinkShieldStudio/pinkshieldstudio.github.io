// 코딩 던전 · 전투 무대의 도트 그림 데이터와 포즈 만들기
// ---------- 전투 연출 (설계: 「코드 던전 전투 피드백 설계안」) ----------
// 무대 위 그림은 모두 배경과 같은 칸(분홍방패 도트 3개)으로 그리고, 색은 아래 8색만 씁니다
const STAGE_PALETTE = { outline: '#0d1018', slate: '#5B7896', lightSlate: '#9AAEC2', white: '#F4F5F7', pink: '#E8479A', lightPink: '#ff8cc4', palePink: '#ffe3f1', deepPink: '#C02F76' };
// 칸 지도 글자: k 윤곽, b 몸, d 몸 그늘, h 몸 밝은 쪽, t 흰색(이·눈 반짝·칼날), p 분홍, P 밝은 분홍, q 연분홍, r 진분홍
const LIGHT_MONSTER_COLORS = { k: STAGE_PALETTE.outline, b: STAGE_PALETTE.lightSlate, d: STAGE_PALETTE.slate, h: STAGE_PALETTE.white, t: STAGE_PALETTE.white, p: STAGE_PALETTE.pink, P: STAGE_PALETTE.lightPink, q: STAGE_PALETTE.palePink, r: STAGE_PALETTE.deepPink };
const DARK_MONSTER_COLORS = { ...LIGHT_MONSTER_COLORS, b: STAGE_PALETTE.slate, d: STAGE_PALETTE.slate, h: STAGE_PALETTE.lightSlate };

// 분홍방패 스프라이트 시트: 한 칸 94×114도트를 가로로 10칸. Gemini 그림이 오면 같은 칸에 넣기만 하면 됩니다
const HERO_SHEET_FILE = 'hero-sheet.png';
const HERO_CELL_WIDTH = 94, HERO_CELL_HEIGHT = 114;
const HERO_FRAME = { idle: 0, swordDown: 1, shieldBlock: 2, shieldShine: 3, counterReady: 4, slash: 5, hurt: 6, kneel: 7, fallen: 8, victory: 9 };
// 장면별 프레임 표: [칸 번호, 길이(ms), 흰 번쩍 여부]
const HERO_SCENES = {
  attack: [[HERO_FRAME.swordDown, 80], [HERO_FRAME.shieldBlock, 150], [HERO_FRAME.shieldShine, 180], [HERO_FRAME.counterReady, 90], [HERO_FRAME.slash, 220], [HERO_FRAME.slash, 160]],
  critical: [[HERO_FRAME.swordDown, 80], [HERO_FRAME.shieldBlock, 120], [HERO_FRAME.shieldShine, 140], [HERO_FRAME.counterReady, 80], [HERO_FRAME.slash, 260], [HERO_FRAME.slash, 220]],
  block: [[HERO_FRAME.shieldBlock, 150], [HERO_FRAME.shieldShine, 180], [HERO_FRAME.shieldShine, 120]],
  hurt: [[HERO_FRAME.hurt, 80, true], [HERO_FRAME.hurt, 220], [HERO_FRAME.hurt, 400]],
  defeat: [[HERO_FRAME.hurt, 80, true], [HERO_FRAME.hurt, 300], [HERO_FRAME.kneel, 350], [HERO_FRAME.fallen, 350]]
};

// 몬스터: 코딩 버그 생물 (디지몬 다마고치처럼 굵은 실루엣 · 큰 눈 · 1칸 윤곽, 캐릭터 모양은 따라 그리지 않음)
// 칸 지도는 tools/gen_monsters.py로 만들었고, 모두 왼쪽(분홍방패 쪽)을 봅니다
const BUG_MAP = [
  '....pk.........kp...',
  '......k.kkkk..k.....',
  '......kkhhbdkk......',
  '.....khhbbbbbdk.....',
  '....khtkbbbbtkdk....',
  '....kbkkbbbbkkdk....',
  '....kbkkbbbbkkdk....',
  '...khbbbbbbbbbbdk...',
  '..khbbbbbkkbbbbbdk..',
  '.khbbbbbbbdbbbbbbdk.',
  '.kbbbbbbbbdbbbbbbdk.',
  '.kbbbbbbbbdbbbbbbdk.',
  '.kdbbbbbbbdbbbbbbdk.',
  '..kdbbbbbbdbbbbbdk..',
  '...kdddbbbdbbdddk...',
  '....kkkddddddkkk....',
  '..k...kkkkkkk.k...k.'
];
const GHOST_MAP = [
  '......kkkk......',
  '....kkhhbdkk....',
  '...khhbbbbbdk...',
  '..khbbbbbbbbdk..',
  '.khbbbbbbbbbbdk.',
  '.kbbkkkbbkkkbdk.',
  '.kbbkbkbbkbkbdk.',
  'kdbbkkkbbkkkbbdk',
  '.kbbbbbbbbbbbdk.',
  '.kbbbbbbbbbbbdk.',
  '.kbbbbbkkbbbbdk.',
  '.kbbbbbkkbbbbdk.',
  '.kbbbbbpppbbbdk.',
  '.kbbbbpbbppbbdk.',
  '.kbbbbpppbpbbdk.',
  '.kbbbbbpppbbbdk.',
  '.kbbddbbddbbddk.',
  '.kddkkddkkddkk..',
  '..kk..kk..kk....',
  '................'
];
const SNAKE_MAP = [
  '..........kkkkkk........',
  '........kkhhbbbdkk......',
  '...kkkkkhhbbbbbbbdkk....',
  '.kkhhhhhbbbbbbbbbbbdk...',
  'khhbbbbbbbdbbbbbdbbbdk..',
  'kbbtkbbtkbbdddddbbbbdk..',
  'kbbkkbbkkbbkkkkkdbbbbdk.',
  'kbbbbbbbbbbk....kdbbbdk.',
  'kbbbbbdbbbbk.....kbbdbdk',
  'kdkkkkkbbddk.....kbbbbdk',
  '.pkbbbbbdkd......kbbbbdk',
  'p.kbbbbbk........kbbbbdk',
  '..kbbbbbk........kbbbbdk',
  '..kdbbbbk........kbbbbdk',
  '...kbbdbhk......kbbbddk.',
  '...kdbbbbhkkkkkkbbbbbdk.',
  '....kbbbbbhhbbbbbbbbdk..',
  '....kdbbbbbbbbbbbbbbdk..',
  '.....kddbbdbbbbbdbddk...',
  '......kkddbbbbbbddkk....',
  '........kkddddddkk......',
  '..........kkkkkk........'
];
const SHADOW_MAP = [
  '.......k...........k......',
  '......khk.kkkkkk..kdk.....',
  '......kdkkhhhbbdkkkdk.....',
  '.......khhbbbbbbbdkk......',
  '......khbbbbbbbbbbdk......',
  '.....khbbbbbbbbbbbbdk.....',
  '.....kbbbbbbbbbbbbbdk.....',
  '....khbbbbbbbbbbbbbbdk....',
  '....kbbbbtkbbbbtkbbbdk....',
  '....kbbbbkpbbbbkpbbbdk....',
  '...khbbbbbbbbbbbbbbbbdk...',
  '...kbbbbbbbbbbbbbbbbbdk...',
  '...kbbbbbbbkkkkkbbbbbdk...',
  '...kbbbbbbbbbbbbbbbbbdk...',
  '..khbbbbbbbbbbbbbbbbbbdk..',
  '..kbbbbbbbpppppbbbbbbbdk..',
  '.khbbbbbbbpbbbpbbbbbbbbdk.',
  '.kbbbbbbbbpbPPPPPbbbbbbdk.',
  '.kbbbbbbbbppPbbbPbbbbbbdk.',
  '.kdbbbbbbbbbPbbbPbbbbbbdk.',
  '..kbbbbbbbbbPPPPPbbbbbdk..',
  '..kdbbbbbbbbbbbbbbbbbbdk..',
  '...kbbbbbbbbbbbbbbbbbdk...',
  '...kbbdbbbbbbbbbbbbdbdk...',
  '...kbbkdbbbbbbbbbbdkbdk...',
  '...kddkkddddddddddkkddk...',
  '....kk..kkkkkkkkkk..kk....',
  '..........................'
];
const WORM_MAP = [
  '..p.......p.................',
  '...k.....k..................',
  '....kkkkk...................',
  '..kkhhhhkk..................',
  '.khhbbbbhhk.................',
  '.kbbbbbbbbk.................',
  'khbtkbbtkbhk................',
  'kbbkkbbkkbbk................',
  'kbbbbbbbbbbk......kk........',
  'kdbbbbbbbbbhkkkkkkbdkk......',
  '.kbbbbbbbbbbhbbbbbbbbdkk....',
  '.kttkbbbbbbbbbbbbbbbbbbdkk..',
  '..kkbbbbbbbbbbbbbbbbbbbbbdk.',
  '...kbbbbbbbbbbbbbbbbbbbbbdk.',
  '...kddbbbbbbbbbbbbbbbbbbbbdk',
  '....kkddddbbbbbbbbbbbbbbbbdk',
  '......kkkkddkdbbdkddkbbbbdk.',
  '..........kkkkddkkkkddbbddk.',
  '..............kk....kkddkk..',
  '......................kk....',
  '............................',
  '............................'
];
const KNIGHT_MAP = [
  '..........kppk..........',
  '........kkhbbdkk........',
  '.......khhbbbbbdk.......',
  '......khbbbbbbbbdk......',
  '.....khbbbbbbbbbbdk.....',
  '.....kbbbbbbbbbbbdk.....',
  '.....kbkkpkkkkpkkdk.....',
  '.....kbkktkkkktkkdk.....',
  '.....kdbbbbbbbbbbdk.....',
  '......kdbbbbbbbbdk......',
  '......kkbbbbbbbdkk......',
  '.....khhbbbbbbbbbdk.....',
  '..kkkkbbbbbbbbbbbdkkkk..',
  '.khhhhbbbbppppbbbbbbbdk.',
  '.kbbbbbbbbbppbbbbbbbbdk.',
  '.kbbbbbbbbbkkbbbbbbbbdk.',
  '.kbbbbbbbbbppbbbbbbbbdk.',
  '.kbbbbbbbbppppbbbbbbbdk.',
  '.kddddbbbbbbbbbbbbddddk.',
  '..kkkkbbbbbbbbbbbdkkkk..',
  '.....kdbbbbbbbbbbdk.....',
  '......kbbbbddbbbdk......',
  '......kbbbbkkbbbdk......',
  '......kbbbbkkbbbdk......',
  '......kbbbbkkbbbdk......',
  '......kddddkkddddk......',
  '.......kkkk..kkkk.......',
  '........................'
];
const WORM_BEADS = [[23, 14], [19, 12], [15, 13], [11, 12], [7, 11]];
const PATCH_ON_SHELL = [[12, 10, 'q'], [13, 10, 'P'], [14, 10, 'P'], [15, 10, 'q'], [12, 11, 'q'], [13, 11, 'q'], [14, 11, 'q'], [15, 11, 'q']]; // 반창고
const SWORD_MAP = ['.k.', 'ktk', 'ktk', 'ktk', 'ktk', 'ktk', 'ktk', 'kpk', 'kdk', '.k.'];
const HOURGLASS_MAP = ['kkkkk', 'ktttk', '.kpk.', '..k..', '.kpk.', 'kpppk', 'kkkkk'];
const SWEAT_MAP = ['.t', 'th', 'kh'];

// eyes: [칸, 줄, 폭, 높이] 맞으면 위 줄은 eyeFill로 덮고 아래 줄은 감은 눈 선 · weapon 자리: idle 평소, raised 치켜듦, strike 휘두름
const MONSTER_SPECS = {
  bug: { name: '버그', description: '더듬이 끝이 분홍인 둥근 딱정벌레 버그', map: BUG_MAP, colors: LIGHT_MONSTER_COLORS, eyes: [[6, 4, 2, 3], [12, 4, 2, 3]], breathRow: 8, pushCells: 2, lungeCells: 10, sweat: [2, 2] },
  patchedBug: { name: '반창고 버그', description: '등딱지에 반창고를 붙인 버그', map: BUG_MAP, patch: PATCH_ON_SHELL, colors: LIGHT_MONSTER_COLORS, eyes: [[6, 4, 2, 3], [12, 4, 2, 3]], breathRow: 8, pushCells: 2, lungeCells: 10, sweat: [2, 2], greeting: '또 왔다' },
  nullGhost: { name: '널 유령', description: '눈이 텅 빈 고리이고 배에 빈 집합 표시가 있는 유령', map: GHOST_MAP, colors: LIGHT_MONSTER_COLORS, eyes: [[4, 5, 3, 3], [9, 5, 3, 3]], breathRow: 19, pushCells: 2, lungeCells: 10, sweat: [1, 3] },
  loopSnake: { name: '무한 루프 뱀', description: '제 꼬리를 물고 고리가 된 뱀', map: SNAKE_MAP, colors: LIGHT_MONSTER_COLORS, eyes: [[3, 5], [7, 5]], breathRow: 21, pushCells: 1, lungeCells: 7, sweat: [1, 1] },
  bossA1: { name: '그림자', description: '가슴에 겹친 네모 표시가 있는 어두운 그림자 덩어리', map: SHADOW_MAP, colors: DARK_MONSTER_COLORS, eyes: [[9, 8], [15, 8]], breathRow: 24, pushCells: 1, lungeCells: 6, sweat: [5, 4], isBoss: true },
  bossA2: { name: '벌레', description: '마디 다섯 개에 흰 번호 칸이 붙은 애벌레', map: WORM_MAP, colors: LIGHT_MONSTER_COLORS, eyes: [[3, 6], [7, 6]], breathRow: 18, pushCells: 1, lungeCells: 6, sweat: [1, 3], isBoss: true, beads: WORM_BEADS },
  bossA3: { name: '기사', description: '가슴에 모래시계가 그려진 투구 쓴 딱정벌레 기사', map: KNIGHT_MAP, colors: LIGHT_MONSTER_COLORS, eyes: [[9, 6, 1, 2], [14, 6, 1, 2]], eyeFill: 'k', breathRow: 21, pushCells: 1, lungeCells: 6, sweat: [5, 2], isBoss: true,
    weapon: { map: SWORD_MAP, idle: [2, 9], raised: [3, 5], strike: [-6, 16] } }
};
const POSE_MARGIN = 12; // 칸 지도 둘레 여백(칸). 휘두른 무기가 몸 밖으로 나가도 잘리지 않게
const poseCache = new Map();

function rotateCounterClockwise(map) {
  const width = map[0].length, height = map.length, rows = [];
  for (let row = 0; row < width; row++) { let line = ''; for (let column = 0; column < height; column++) line += map[column][width - 1 - row]; rows.push(line); }
  return rows;
}
function stampCells(grid, map, originColumn, originRow) {
  map.forEach((line, row) => [...line].forEach((letter, column) => {
    if (letter === '.') return;
    const gridRow = grid[originRow + row + POSE_MARGIN];
    if (gridRow && originColumn + column + POSE_MARGIN >= 0 && originColumn + column + POSE_MARGIN < gridRow.length) gridRow[originColumn + column + POSE_MARGIN] = letter;
  }));
}
// 한 줄을 지우고 그 위를 아래로 내려 숨쉬기 · 납작해지기를 만듭니다
function sinkRows(lines, atRow, count) {
  const result = lines.map(line => [...line]);
  for (let step = 0; step < count; step++) { result.splice(atRow, 1); result.unshift([...'.'.repeat(result[0].length)]); }
  return result.map(letters => letters.join(''));
}
function stretchRows(lines, atRow) { const result = [...lines]; result.splice(atRow, 0, lines[atRow]); result.shift(); return result; }
function squashToHeight(lines, ratio) {
  const height = lines.length, keep = Math.max(2, Math.round(height * ratio)), result = [];
  for (let row = 0; row < height - keep; row++) result.push('.'.repeat(lines[0].length));
  for (let row = 0; row < keep; row++) result.push(lines[Math.min(height - 1, Math.floor(row * height / keep))]);
  return result;
}
// pose: idle, breathe, squash, windup, lunge, hurt, flat1, flat2, nervous1, nervous2 · options: flash, unit, beadsLeft, half
function buildPose(specKey, pose, options = {}) {
  const cacheKey = [specKey, pose, options.flash ? 1 : 0, options.unit || '', options.beadsLeft ?? '', options.half || ''].join('|');
  if (poseCache.has(cacheKey)) return poseCache.get(cacheKey);
  const spec = MONSTER_SPECS[specKey];
  let lines = [...spec.map];
  if (spec.patch) { lines = lines.map(line => [...line]); spec.patch.forEach(([column, row, letter]) => { lines[row][column] = letter; }); lines = lines.map(letters => letters.join('')); }
  const hurtLike = pose === 'hurt' || pose === 'flat1' || pose === 'flat2';
  if (hurtLike) {
    if (spec.foldedEars) lines = lines.map((line, row) => spec.foldedEars[row] || line);
    lines = lines.map(line => [...line]);
    spec.eyes.forEach(([column, row, width = 2, height = 2]) => {
      for (let offset = 0; offset < width; offset++) {
        for (let line = 0; line < height - 1; line++) lines[row + line][column + offset] = spec.eyeFill || 'b';
        lines[row + height - 1][column + offset] = 'k';
      }
    });
    lines = lines.map(letters => letters.join(''));
  }
  let sink = 0;
  if (pose === 'breathe') sink = 1;
  if (pose === 'squash' || (pose === 'windup' && !spec.weapon)) sink = 2;
  if (sink) lines = sinkRows(lines, spec.breathRow, sink);
  if (pose === 'lunge' && !spec.weapon) lines = stretchRows(lines, spec.breathRow);
  if (pose === 'flat1') lines = squashToHeight(lines, 0.6);
  if (pose === 'flat2') lines = squashToHeight(lines, 0.3);
  const width = lines[0].length + POSE_MARGIN * 2, height = lines.length + POSE_MARGIN * 2;
  const grid = Array.from({ length: height }, () => Array(width).fill('.'));
  const flat = pose === 'flat1' || pose === 'flat2';
  const weaponSpot = spec.weapon && !flat ? spec.weapon[pose === 'windup' ? 'raised' : pose === 'lunge' ? 'strike' : 'idle'] : null;
  const weaponMap = spec.weapon ? (pose === 'lunge' ? rotateCounterClockwise(spec.weapon.map) : spec.weapon.map) : null;
  const shiftFor = row => (sink && row < spec.breathRow ? sink : 0);
  if (weaponSpot && spec.weapon.layer === 'back') stampCells(grid, weaponMap, weaponSpot[0], weaponSpot[1] + shiftFor(weaponSpot[1]));
  stampCells(grid, lines, 0, 0);
  if (spec.beads && !flat) spec.beads.slice(0, options.beadsLeft ?? spec.beads.length).forEach(([column, row]) => stampCells(grid, ['tt'], column, row + shiftFor(row)));
  if (weaponSpot && spec.weapon.layer !== 'back') stampCells(grid, weaponMap, weaponSpot[0], weaponSpot[1] + shiftFor(weaponSpot[1]));
  if (pose === 'nervous1' || pose === 'nervous2') stampCells(grid, SWEAT_MAP, spec.sweat[0], spec.sweat[1] + (pose === 'nervous2' ? 1 : 0));
  if (options.half) { // A1 보스가 둘로 갈라질 때 반쪽만 남깁니다
    const middle = POSE_MARGIN + Math.floor(spec.map[0].length / 2);
    grid.forEach(row => row.forEach((letter, column) => { if (options.half === 'left' ? column >= middle : column < middle) row[column] = '.'; }));
  }
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) grid.forEach((row, rowIndex) => row.forEach((letter, column) => {
    if (letter === '.') return;
    context.fillStyle = options.flash && letter !== 'k' ? STAGE_PALETTE.white : spec.colors[letter];
    context.fillRect(column, rowIndex, 1, 1);
  }));
  const built = { canvas, grid };
  poseCache.set(cacheKey, built);
  return built;
}

