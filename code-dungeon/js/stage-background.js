// 코딩 던전 · 도트 배경: 벽돌 벽, 돌바닥, 분홍 깃발, 촛불
// ---------- 도트 배경: 벽돌 벽, 돌바닥, 분홍 깃발, 촛불 두 개 ----------
const U = () => ($('#hero')?.clientWidth || 188) / 94; // 전사 그림 한 도트의 화면 크기(원본 282px = 94도트)
const BAY = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
const FLAME = [
  ['..p..', '.pp..', '.pPp.', 'pPWPp', 'pPWPp', '.pWp.', '.ddd.'],
  ['.p...', '..pp.', '.pPp.', 'pPWPp', 'pWWPp', '.pWp.', '.ddd.'],
  ['...p.', '.pp..', '.pPpp', 'pPWPp', 'pPWWp', '.pWp.', '.ddd.']];
const SCONCE = ['kkkkk', 'kmhmk', '.kmk.', '..m..', '..m..', '.kmk.', 'kmmmk'];
const BANNER = ['kkkkkkkkkkkk', 'kddddddddddk', 'kppppppppppk', 'kppppppppppk', 'kppwwwwwwppk', 'kppwPPPPwppk', 'kppwPPPPwppk', 'kppwPPPPwppk', 'kpppwPPwpppk', 'kppppwwppppk', 'kppppppppppk', 'kppppppppppk', 'kpppp..ppppk', 'kppp....pppk', 'kpp......ppk'];
const FC = { p: '#E8479A', P: '#ff8cc4', W: '#ffe3f1', d: '#C02F76', k: '#0d1018', m: '#5B7896', h: '#9AAEC2', w: '#F4F5F7' };
let hudRows = 0, bgStatic = null, bgFrame = 0, bgTimer = null, bgW = 0, bgH = 0; // hudRows: 위쪽 띠 높이(칸)
function paintCells(ctx, map, x0, y0) { map.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') { ctx.fillStyle = FC[c]; ctx.fillRect(x0 + x, y0 + y, 1, 1); } })); }
function buildBg() {
  const st = $('.stage'), cv = $('#bg'); if (!st || !cv) return;
  const cell = 3 * U(), W = Math.ceil(st.clientWidth / cell), H = Math.ceil(st.clientHeight / cell);
  bgW = W; bgH = H;
  cv.width = W; cv.height = H; cv.style.width = W * cell + 'px'; cv.style.height = H * cell + 'px';
  const actorsCanvas = $('#actors');
  if (actorsCanvas) { actorsCanvas.width = W; actorsCanvas.height = H; actorsCanvas.style.width = W * cell + 'px'; actorsCanvas.style.height = H * cell + 'px'; }
  st.style.setProperty('--cell', cell + 'px');
  const off = document.createElement('canvas'); off.width = W; off.height = H; const c = off.getContext('2d'); if (!c) return;
  const floorY = Math.round(H * 0.74);
  for (let y = 0; y < floorY; y++) for (let x = 0; x < W; x++) { // 벽돌: 6칸 높이, 14칸 폭, 줄마다 반 칸씩 엇갈림
    const row = Math.floor(y / 6), yy = y % 6, xx = (x + (row % 2) * 7) % 14, b = BAY[y % 4][x % 4];
    let col = '#232B3A';
    if (yy === 5 || xx === 13) col = '#11151f';
    else if (yy === 0) col = '#2c3648';
    else if (yy === 4 || xx === 12) col = '#1b2230';
    else if (b < 2 && ((x * 7 + y * 13) % 5 === 0)) col = '#1b2230';
    c.fillStyle = col; c.fillRect(x, y, 1, 1);
  }
  for (let y = 0; y < floorY; y++) for (let x = 0; x < W; x++) if (BAY[y % 4][x % 4] < Math.max(0, 6 - y * 1.2)) /* 천장 쪽 그늘 */ { c.fillStyle = '#0b0e15'; c.fillRect(x, y, 1, 1); }
  c.fillStyle = '#5B7896'; c.fillRect(0, floorY, W, 1); c.fillStyle = '#0d1018'; c.fillRect(0, floorY + 1, W, 1);
  for (let y = floorY + 2; y < H; y++) for (let x = 0; x < W; x++) { // 돌바닥
    const row = Math.floor((y - floorY - 2) / 4), yy = (y - floorY - 2) % 4, xx = (x + row * 5) % 12, b = BAY[y % 4][x % 4];
    c.fillStyle = yy === 3 || xx === 11 ? '#161b27' : yy === 0 ? '#2a3446' : b < 3 ? '#1b2230' : '#1f2735'; c.fillRect(x, y, 1, 1);
  }
  hudRows = Math.ceil(($('.hud')?.offsetHeight || 0) / cell);
  const bx = Math.round(W / 2 - 6), by = hudRows + 1; c.fillStyle = '#5B7896'; c.fillRect(bx - 2, by - 1, 16, 1); // 깃발 막대와 분홍 방패 깃발
  if (W > 60) paintCells(c, BANNER, bx, by);
  bgStatic = off; drawBg();
}
function torchSpots() { const half = Math.min(bgW, 1000 / (3 * U())) * 0.27, mid = bgW / 2; return [[Math.round(mid - half) - 2, hudRows + 5], [Math.round(mid + half) - 2, hudRows + 5]]; } // 촛불은 전사와 마물 사이, 가운데 깃발 양옆
function drawBg() {
  const cv = $('#bg'); if (!cv || !bgStatic) return; const c = cv.getContext('2d'); if (!c) return;
  c.imageSmoothingEnabled = false; c.drawImage(bgStatic, 0, 0);
  const f = FLAME[bgFrame % 3], r = 10 + (bgFrame % 3 === 1 ? 1 : 0);
  const darkLevel = stageMotion.darkLevel; // 쓰러지면 촛불과 무대가 세 단계로 어두워집니다
  torchSpots().forEach(([tx, ty]) => {
    if (darkLevel) { paintCells(c, SCONCE, tx, ty + 7); if (darkLevel < 3) paintCells(c, FLAME[0].slice(4), tx, ty + 4); return; }
    const cx = tx + 2, cy = ty + 4;
    for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) { // 촛불 빛: 거리에 따라 점점 성기게 찍는 도트 빛
      const d = Math.hypot(x - cx, (y - cy) * 1.2) / r; if (d >= 1 || y < 0 || x < 0) continue;
      if (BAY[(y + 40) % 4][(x + 40) % 4] / 16 < (1 - d) * 0.75) { c.fillStyle = 'rgba(232,71,154,.3)'; c.fillRect(x, y, 1, 1); }
    }
    paintCells(c, f, tx, ty); paintCells(c, SCONCE, tx, ty + 7);
  });
  if (stageMotion.bannerGlow && bgW > 60) paintCells(c, BANNER_GLOW, Math.round(bgW / 2 - 6), hudRows + 1);
  if (darkLevel) {
    c.fillStyle = '#0d1018';
    for (let row = 0; row < bgH; row++) for (let column = 0; column < bgW; column++) if (BAY[row % 4][column % 4] < darkLevel * 3) c.fillRect(column, row, 1, 1);
  }
}
const BANNER_GLOW = BANNER.map(line => line.replace(/P/g, 'W').replace(/p/g, 'P')); // 클리어 때 깃발이 빛나는 장
function sizeFoe() { const body = $('#foeBody'); if (!body) return; const size = monsterSize(), cell = stageCell(); body.style.width = size.width * cell + 'px'; body.style.height = size.height * cell + 'px'; }
if (window.ResizeObserver) { const stageRO = new ResizeObserver(() => { buildBg(); sizeFoe(); drawActors(performance.now()); }); stageRO.observe($('.stage')); }
addEventListener('load', () => { buildBg(); sizeFoe(); });
// 촛불 · 몬스터 숨쉬기는 한 타이머(260ms)로 돌고, 탭이 안 보이거나 동작 줄이기면 멈춥니다
function startAmbient() {
  clearInterval(bgTimer); bgTimer = null;
  if (document.hidden || prefersReducedMotion()) { drawBg(); return; }
  bgTimer = setInterval(() => { bgFrame++; stageMotion.ambientTick++; drawBg(); if (!stageMotion.frameRequest) drawActors(performance.now()); }, 260);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInterval(bgTimer); bgTimer = null; finishMotion(); } else startAmbient(); });
window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', () => { startAmbient(); render(); });
startAmbient();

