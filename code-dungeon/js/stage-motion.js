// 코딩 던전 · 연출 상태 · 그리기 · 효과
// ---------- 연출 상태 ----------
const stageMotion = {
  hero: { clip: null, startedAt: 0, restFrame: HERO_FRAME.idle, drawnKey: '' },
  monster: { specKey: 'bug', unit: 'A1', clip: null, startedAt: 0, gone: false, beadsLeft: null },
  effects: [], pendingActions: [], frameRequest: 0, ambientTick: 0,
  darkLevel: 0, bannerGlow: false, heartOverride: {}, floorFlashIndex: -1, shake: 0, domEffects: [], flashTimes: []
};
const heroSheet = new Image();
heroSheet.onload = () => { stageMotion.hero.drawnKey = ''; drawHero(performance.now()); };
heroSheet.src = HERO_SHEET_FILE;

function prefersReducedMotion() {
  if (save.settings.reduceMotion === true || save.settings.reduceMotion === false) return save.settings.reduceMotion;
  return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}
// 번쩍임은 1초에 3번을 넘지 않게 합니다 (WCAG 2.3.1)
function allowFlash(atTime) {
  if (prefersReducedMotion()) return false;
  stageMotion.flashTimes = stageMotion.flashTimes.filter(time => atTime - time < 1000);
  if (stageMotion.flashTimes.length >= 3) return false;
  stageMotion.flashTimes.push(atTime); return true;
}
// 장면 하나: steps는 { duration, ... } 목록. 동작 줄이기에서는 마지막 장 하나만 같은 시간 동안 보여 줍니다
function makeClip(steps, options = {}) {
  let list = steps.map(step => ({ ...step }));
  if (prefersReducedMotion()) {
    const total = list.reduce((sum, step) => sum + step.duration, 0), last = list[list.length - 1];
    list = [{ ...last, duration: total, flash: false, offsetX: 0, offsetY: 0, split: 0 }];
  }
  return { steps: list, total: list.reduce((sum, step) => sum + step.duration, 0), ...options };
}
function heroClip(sceneName, options = {}) {
  return makeClip(HERO_SCENES[sceneName].map(([frame, duration, flash]) => ({ frame, duration, flash: !!flash })), options);
}
function stepAt(clip, elapsed) {
  let passed = 0;
  for (const step of clip.steps) { passed += step.duration; if (elapsed < passed) return step; }
  return null;
}
function playHero(clip, atTime) {
  clip.steps.forEach((step, index) => { if (step.flash && !allowFlash(atTime + clip.steps.slice(0, index).reduce((sum, item) => sum + item.duration, 0))) step.flash = false; });
  stageMotion.hero.clip = clip; stageMotion.hero.startedAt = atTime;
}
function playMonster(clip, atTime) {
  clip.steps.forEach((step, index) => { if (step.flash && !allowFlash(atTime + clip.steps.slice(0, index).reduce((sum, item) => sum + item.duration, 0))) step.flash = false; });
  stageMotion.monster.clip = clip; stageMotion.monster.startedAt = atTime;
}
function schedule(delay, action) { stageMotion.pendingActions.push({ runAt: performance.now() + delay, action }); }
function addEffect(duration, draw) { if (!prefersReducedMotion()) stageMotion.effects.push({ startedAt: performance.now(), duration, draw }); }

// 「다음」을 누르면 남은 연출을 모두 마지막 장으로 건너뜁니다
function finishMotion() {
  let guard = 0;
  while (stageMotion.pendingActions.length && guard++ < 200) {
    stageMotion.pendingActions.sort((first, second) => first.runAt - second.runAt);
    stageMotion.pendingActions.shift().action();
  }
  const hero = stageMotion.hero, monster = stageMotion.monster;
  if (hero.clip) { if (hero.clip.endFrame != null) hero.restFrame = hero.clip.endFrame; hero.clip = null; }
  if (monster.clip) { if (monster.clip.endGone) monster.gone = true; monster.clip = null; }
  stageMotion.effects = []; stageMotion.enemyHpOverride = null; stageMotion.shake = 0; stageMotion.bannerGlow = false; stageMotion.floorFlashIndex = -1; stageMotion.heartOverride = {};
  stageMotion.domEffects.forEach(element => element.remove()); stageMotion.domEffects = [];
  cancelAnimationFrame(stageMotion.frameRequest); stageMotion.frameRequest = 0;
  applyShake(); drawHero(performance.now()); drawActors(performance.now());
}
function ensureLoop() { if (!stageMotion.frameRequest && !document.hidden) stageMotion.frameRequest = requestAnimationFrame(motionFrame); }
function motionFrame(now) {
  stageMotion.frameRequest = 0;
  stageMotion.pendingActions.sort((first, second) => first.runAt - second.runAt);
  while (stageMotion.pendingActions.length && stageMotion.pendingActions[0].runAt <= now) stageMotion.pendingActions.shift().action();
  const hero = stageMotion.hero, monster = stageMotion.monster;
  if (hero.clip && now - hero.startedAt >= hero.clip.total) { if (hero.clip.endFrame != null) hero.restFrame = hero.clip.endFrame; hero.clip = null; }
  if (monster.clip && now - monster.startedAt >= monster.clip.total) { if (monster.clip.endGone) monster.gone = true; monster.clip = null; }
  stageMotion.effects = stageMotion.effects.filter(effect => now - effect.startedAt < effect.duration);
  drawHero(now); drawActors(now); applyShake();
  if (stageMotion.pendingActions.length || hero.clip || monster.clip || stageMotion.effects.length) ensureLoop();
  else { drawStageLayers(); }
}

// ---------- 그리기 ----------
function stageCell() { return 3 * U(); }
function drawHero(now) {
  const canvas = $('#heroCanvas'); if (!canvas) return;
  const hero = stageMotion.hero, step = hero.clip ? stepAt(hero.clip, now - hero.startedAt) : null;
  const frame = step ? step.frame : hero.restFrame, flash = !!step?.flash;
  const key = frame + (flash ? 'f' : '') + (heroSheet.complete ? 'l' : '');
  if (key === hero.drawnKey) return;
  hero.drawnKey = key;
  const context = canvas.getContext('2d'); if (!context || !heroSheet.complete || !heroSheet.naturalWidth) return;
  context.clearRect(0, 0, HERO_CELL_WIDTH, HERO_CELL_HEIGHT);
  context.globalCompositeOperation = 'source-over';
  context.drawImage(heroSheet, frame * HERO_CELL_WIDTH, 0, HERO_CELL_WIDTH, HERO_CELL_HEIGHT, 0, 0, HERO_CELL_WIDTH, HERO_CELL_HEIGHT);
  if (flash) { context.globalCompositeOperation = 'source-atop'; context.fillStyle = STAGE_PALETTE.white; context.fillRect(0, 0, HERO_CELL_WIDTH, HERO_CELL_HEIGHT); context.globalCompositeOperation = 'source-over'; }
}
// 몬스터 자리(칸 좌표): 화면의 빈 자리 상자를 배경 칸에 맞춰 반올림합니다
function monsterOrigin() {
  const body = $('#foeBody'), stage = $('.stage'); if (!body || !stage) return null;
  const cell = stageCell(), bodyBox = body.getBoundingClientRect(), stageBox = stage.getBoundingClientRect();
  return { column: Math.round((bodyBox.left - stageBox.left) / cell), row: Math.round((bodyBox.top - stageBox.top) / cell), cell };
}
function ambientPose() {
  const nervous = run && !run.done && run.phase === 'ask' && timerId && run.left <= 5;
  if (prefersReducedMotion()) return nervous ? 'nervous1' : 'idle';
  if (nervous) return stageMotion.ambientTick % 2 ? 'nervous2' : 'nervous1';
  return Math.floor(stageMotion.ambientTick / 2) % 2 ? 'breathe' : 'idle';
}
function drawActors(now) {
  const canvas = $('#actors'); if (!canvas) return;
  const context = canvas.getContext('2d'); if (!context) return;
  context.clearRect(0, 0, canvas.width, canvas.height);
  const origin = monsterOrigin(), monster = stageMotion.monster;
  if (origin && monster.specKey) {
    const step = monster.clip ? stepAt(monster.clip, now - monster.startedAt) : null;
    const visible = step ? step.pose !== 'gone' : !monster.gone;
    if (visible) {
      const pose = step ? step.pose : ambientPose();
      const leanX = !step && (pose === 'nervous1' || pose === 'nervous2') ? -1 : 0;
      const options = { flash: !!step?.flash, unit: monster.unit, beadsLeft: step?.beadsLeft ?? monster.beadsLeft ?? undefined };
      const baseColumn = origin.column - POSE_MARGIN + (step?.offsetX || 0) + leanX, baseRow = origin.row - POSE_MARGIN + (step?.offsetY || 0);
      if (step?.split) {
        context.drawImage(buildPose(monster.specKey, pose, { ...options, half: 'left' }).canvas, baseColumn - step.split, baseRow);
        context.drawImage(buildPose(monster.specKey, pose, { ...options, half: 'right' }).canvas, baseColumn + step.split, baseRow);
      } else context.drawImage(buildPose(monster.specKey, pose, options).canvas, baseColumn, baseRow);
    }
  }
  stageMotion.effects.forEach(effect => effect.draw(context, now - effect.startedAt, origin));
}
function paintMap(context, map, colors, column, row) {
  map.forEach((line, lineIndex) => [...line].forEach((letter, letterIndex) => { if (letter !== '.') { context.fillStyle = colors[letter]; context.fillRect(column + letterIndex, row + lineIndex, 1, 1); } }));
}
function applyShake() { const stage = $('.stage'); if (stage) stage.style.setProperty('--shake', stageMotion.shake + 'px'); }
function drawStageLayers() { drawBg(); renderHearts(); renderFloors(); }

// ---------- 효과 ----------
function monsterSize() { const map = MONSTER_SPECS[stageMotion.monster.specKey]?.map; return map ? { width: map[0].length, height: map.length } : { width: 20, height: 16 }; }
// 처치: 도트 조각 6~8개가 칸 단위로 튀었다가 사라집니다
function burstFragments(extraOffsetX = 0) {
  const size = monsterSize(), colors = MONSTER_SPECS[stageMotion.monster.specKey].colors;
  const directions = [[-3, -2], [-1, -3], [1, -3], [3, -2], [-3, 0], [3, 0], [-2, 1], [2, 1]];
  addEffect(300, (context, elapsed, origin) => {
    if (!origin) return;
    const stepIndex = Math.min(2, Math.floor(elapsed / 100)), centerColumn = origin.column + Math.floor(size.width / 2) + extraOffsetX, centerRow = origin.row + size.height - 4;
    directions.forEach(([moveColumn, moveRow], index) => {
      if (stepIndex === 2 && index % 2) return; // 마지막 장은 조각 절반만
      const distance = stepIndex + 1, column = centerColumn + moveColumn * distance, row = centerRow + moveRow * distance + stepIndex * stepIndex;
      context.fillStyle = colors.k; context.fillRect(column - 1, row - 1, 4, 4);
      context.fillStyle = index % 3 === 0 ? colors.h : index % 3 === 1 ? colors.b : colors.d; context.fillRect(column, row, 2, 2);
    });
  });
}
function flyingWeapon() {
  const spec = MONSTER_SPECS[stageMotion.monster.specKey]; if (!spec.weapon) return;
  addEffect(300, (context, elapsed, origin) => {
    if (!origin) return;
    const stepIndex = Math.min(2, Math.floor(elapsed / 100)), path = [[2, -4], [5, -7], [8, -6]];
    paintMap(context, spec.weapon.map, spec.colors, origin.column + spec.weapon.idle[0] + path[stepIndex][0], origin.row + spec.weapon.idle[1] + path[stepIndex][1]);
  });
}
function fallingBead(column, row) {
  addEffect(300, (context, elapsed, origin) => {
    if (!origin) return;
    const stepIndex = Math.min(2, Math.floor(elapsed / 100));
    context.fillStyle = STAGE_PALETTE.white; context.fillRect(origin.column + column - stepIndex, origin.row + row + [2, 5, 9][stepIndex], 1, 1);
  });
}
function hourglassMark(duration) {
  addEffect(duration, (context, elapsed, origin) => { if (origin) paintMap(context, HOURGLASS_MAP, LIGHT_MONSTER_COLORS, origin.column + Math.floor(monsterSize().width / 2) - 2, origin.row - 9); });
}
// 치명타: 화면 분홍 번쩍 1장(4칸에 1칸만 찍어 약하게)과 두 배 궤적
function pinkFlash(atTime) {
  if (!allowFlash(atTime)) return;
  addEffect(80, context => { const canvas = context.canvas; context.fillStyle = STAGE_PALETTE.lightPink; for (let row = 0; row < canvas.height; row += 2) for (let column = (row % 4) ? 1 : 0; column < canvas.width; column += 2) context.fillRect(column, row, 1, 1); });
}
function doubleSlash() {
  addEffect(240, (context, elapsed, origin) => {
    if (!origin) return;
    const size = monsterSize(), stepIndex = Math.floor(elapsed / 80), length = Math.min(size.height + 4, (stepIndex + 1) * 12);
    for (let line = 0; line < 2; line++) for (let distance = 0; distance < length; distance++) {
      const column = origin.column + size.width - 2 - distance + line * 3, row = origin.row - 2 + distance;
      context.fillStyle = distance % 4 === 0 ? STAGE_PALETTE.lightPink : STAGE_PALETTE.white; context.fillRect(column, row, 2, 1);
    }
  });
}
// 클리어: 분홍 도트 꽃가루
function confetti() {
  const canvas = $('#actors'); if (!canvas) return;
  const pieces = Array.from({ length: 44 }, (_, index) => ({ column: Math.floor((index * 37) % canvas.width), row: -((index * 11) % 14), color: [STAGE_PALETTE.pink, STAGE_PALETTE.lightPink, STAGE_PALETTE.palePink, STAGE_PALETTE.white][index % 4], speed: 2 + (index % 3) }));
  addEffect(1200, (context, elapsed) => {
    const stepIndex = Math.floor(elapsed / 100);
    pieces.forEach((piece, index) => { context.fillStyle = piece.color; context.fillRect(piece.column + ((stepIndex + index) % 4 < 2 ? 0 : 1), piece.row + stepIndex * piece.speed, 1, index % 2 ? 2 : 1); });
  });
}
function shakeStage() {
  if (prefersReducedMotion()) return;
  stageMotion.shake = 2; schedule(60, () => { stageMotion.shake = -2; }); schedule(120, () => { stageMotion.shake = 0; });
}
// 도트 글자: 지금 쓰는 픽셀 글꼴 + 1칸 윤곽, 칸 단위로 떠오름
function popText(text, kind, holdMs = 400) {
  const foe = $('#foe'); if (!foe) return;
  const element = document.createElement('div');
  element.className = 'pop' + (kind ? ' ' + kind : ''); element.textContent = text; element.setAttribute('aria-hidden', 'true');
  foe.appendChild(element); stageMotion.domEffects.push(element);
  if (!prefersReducedMotion() && element.animate) {
    const cell = stageCell();
    element.animate([{ transform: 'translate(-50%, 0)' }, { transform: `translate(-50%, ${-4 * cell}px)` }], { duration: Math.min(holdMs, 400), easing: 'steps(4, end)', fill: 'forwards' });
  }
  schedule(holdMs + 200, () => { element.remove(); stageMotion.domEffects = stageMotion.domEffects.filter(item => item !== element); });
}
// 오답 상자에 넣음: 작은 쪽지가 위쪽 「오답 상자」로 날아갑니다
function noteToBox() {
  if (prefersReducedMotion()) return;
  const target = document.querySelector('nav [data-go="box"]'), body = $('#foeBody');
  if (!target || !body || !document.body.animate) return;
  const from = body.getBoundingClientRect(), to = target.getBoundingClientRect(), cell = stageCell();
  const note = document.createElement('div'); note.className = 'note-fly'; note.setAttribute('aria-hidden', 'true');
  note.style.width = 4 * cell + 'px'; note.style.height = 3 * cell + 'px'; note.style.boxShadow = `0 0 0 ${cell}px ${STAGE_PALETTE.outline}`;
  note.style.left = from.left + from.width / 2 + 'px'; note.style.top = from.top + 'px';
  document.body.appendChild(note); stageMotion.domEffects.push(note);
  const moveX = to.left + to.width / 2 - (from.left + from.width / 2), moveY = to.top + to.height / 2 - from.top;
  note.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${moveX}px, ${moveY}px)` }], { duration: 400, easing: 'steps(4, end)', fill: 'forwards' });
  schedule(420, () => { note.remove(); stageMotion.domEffects = stageMotion.domEffects.filter(item => item !== note); });
}
// 무대 화면 읽기 문구 (aria-live polite)
function announce(message) { const live = $('#stageLive'); if (!live) return; live.textContent = ''; setTimeout(() => { live.textContent = message; }, 30); }
function withParticle(word, pair) { const code = word.charCodeAt(word.length - 1) - 0xAC00; const hasFinal = code >= 0 && code <= 11171 && code % 28 !== 0; return word + (hasFinal ? pair[0] : pair[1]); }

