// 코딩 던전 · 하트 · 층 표시 · 몬스터 고르기 · 답에 따른 장면
// ---------- 하트 · 층 표시 ----------
const HEART_MAP = ['.pp.pp.', 'pqppppp', 'ppppppp', '.ppppp.', '..ppp..', '...p...'];
const HEART_CRACK = [[3, 1], [4, 2], [3, 3], [3, 4]];
function heartSvg(variant) {
  let cells = '';
  const add = (column, row, color) => { cells += `<rect x="${column}" y="${row}" width="1.02" height="1.02" fill="${color}"/>`; };
  HEART_MAP.forEach((line, row) => [...line].forEach((letter, column) => {
    if (letter === '.') return;
    if (variant === 'empty') { const edge = [[column - 1, row], [column + 1, row], [column, row - 1], [column, row + 1]].some(([nearColumn, nearRow]) => (HEART_MAP[nearRow]?.[nearColumn] || '.') === '.'); add(column, row, edge ? STAGE_PALETTE.slate : STAGE_PALETTE.outline); return; }
    if (variant === 'cracked' && HEART_CRACK.some(([crackColumn, crackRow]) => crackColumn === column && crackRow === row)) { add(column, row, STAGE_PALETTE.outline); return; }
    if (variant === 'split') { const leftHalf = column <= 3; add(column + (leftHalf ? -1 : 1), row + (leftHalf ? 1 : 2), letter === 'q' ? STAGE_PALETTE.palePink : STAGE_PALETTE.pink); return; }
    add(column, row, letter === 'q' ? STAGE_PALETTE.palePink : STAGE_PALETTE.pink);
  }));
  const label = { full: '하트', cracked: '금 간 하트', split: '쪼개진 하트', empty: '빈 하트' }[variant];
  return `<svg viewBox="0 0 7 6" overflow="visible" shape-rendering="crispEdges" role="img" aria-label="${label}">${cells}</svg>`;
}
function renderHearts() {
  const hearts = $('#hearts'); if (!hearts) return;
  const count = !run ? 3 : run.done ? run.hearts ?? 3 : run.hearts;
  const markup = [0, 1, 2].map(index => heartSvg(stageMotion.heartOverride[index] || (index < count ? 'full' : 'empty'))).join('');
  if (hearts.dataset.markup !== markup) { hearts.innerHTML = markup; hearts.dataset.markup = markup; }
  hearts.setAttribute('aria-label', `남은 하트 ${count}개`);
}
function renderFloors() {
  const floors = $('#floors'); if (!floors) return;
  const list = run?.floors; if (!list) { floors.innerHTML = ''; return; }
  const markup = list.map((floorItem, index) => {
    const logItem = run.log[index];
    const state = index < run.log.length ? (logItem.right ? 'done' : 'miss') : !run.done && index === run.i ? 'now' : '';
    return `<i class="${state}${floorItem.kind === 'boss' ? ' boss' : ''}${stageMotion.floorFlashIndex === index ? ' flash' : ''}" title="${index + 1}층"></i>`;
  }).join('');
  if (floors.dataset.markup !== markup) { floors.innerHTML = markup; floors.dataset.markup = markup; }
}

// 적 체력: 몹 · 정예는 1칸, 보스는 답과 이유 2칸. 맞는 순간(베기 장)에 줄어듭니다
function enemyHpNow() {
  if (!run) return { total: 1, left: 1 };
  if (run.done) return { total: 0, left: 0 };
  const total = floor().kind === 'boss' ? 2 : 1, afterAnswer = run.step === 2 ? 1 : total;
  if (run.phase !== 'feedback' || !run.r) return { total, left: afterAnswer };
  if (run.r.right) return { total, left: 0 };
  if (run.r.half) return { total, left: 1 };
  return { total, left: run.r.sos ? afterAnswer : total };
}
function renderEnemyHp() {
  const bar = $('#enemyHp'); if (!bar) return;
  const health = enemyHpNow(), left = stageMotion.enemyHpOverride ?? health.left;
  const markup = Array.from({ length: health.total }, (_, index) => `<i class="${index < left ? '' : 'empty'}"></i>`).join('');
  if (bar.dataset.markup !== markup) { bar.innerHTML = markup; bar.dataset.markup = markup; }
  bar.setAttribute('aria-label', `적 체력 ${left} / ${health.total}`); bar.hidden = !health.total;
}

// ---------- 몬스터 고르기 ----------
function monsterKeyFor(floorItem, floorIndex) {
  if (floorItem.kind === 'review') return 'patchedBug';
  if (floorItem.kind === 'elite') return 'loopSnake';
  if (floorItem.kind === 'boss') return MONSTER_SPECS['boss' + run.unit] ? 'boss' + run.unit : 'bossA1';
  const mobOrder = run.floors.slice(0, floorIndex).filter(item => item.kind === 'mob').length; // 개념 몹 1~3층 버그, 4~5층 널 유령
  return mobOrder < 3 ? 'bug' : 'nullGhost';
}
function monsterName(specKey, unitId) { return MONSTER_SPECS[specKey].isBoss ? UNITS.find(unit => unit.id === unitId).boss : MONSTER_SPECS[specKey].name; }
function setMonster(specKey, unitId, label, withEntrance) {
  const monster = stageMotion.monster, spec = MONSTER_SPECS[specKey];
  monster.specKey = specKey; monster.unit = unitId; monster.gone = false; monster.clip = null; monster.beadsLeft = null;
  const foe = $('#foe'), isBoss = !!spec.isBoss;
  foe.className = 'foe' + (isBoss ? ' boss' : '');
  $('#hudEnemy').classList.toggle('boss', isBoss);
  foe.innerHTML = `<div class="foe-body" id="foeBody" role="img" aria-label="${esc(spec.description || spec.name)}"></div>`;
  $('#foeName').textContent = label;
  sizeFoe();
  if (withEntrance) {
    const now = performance.now();
    playMonster(makeClip([{ pose: 'idle', offsetY: -10, duration: 80 }, { pose: 'idle', offsetY: -4, duration: 80 }, { pose: 'squash', duration: 80 }, { pose: 'idle', duration: 80 }]), now);
    if (spec.greeting) schedule(320, () => popText(spec.greeting, 'talk', 900));
    ensureLoop();
  }
  drawActors(performance.now());
}

// ---------- 장면 ----------
function monsterAttackClip(spec, bounced) {
  const lunge = -spec.lungeCells;
  return makeClip([{ pose: 'windup', offsetX: 1, duration: 100 }, { pose: 'lunge', offsetX: lunge, duration: 100 }, { pose: bounced ? 'hurt' : 'idle', offsetX: bounced ? 3 : Math.round(lunge / 3), duration: 100 }]);
}
function playAnswerScene(questionItem, floorItem, result, lostHeart) {
  finishMotion();
  const now = performance.now(), monster = stageMotion.monster, spec = MONSTER_SPECS[monster.specKey], name = monsterName(monster.specKey, monster.unit);
  const lead = result.timeout ? 200 : 0;
  if (result.timeout) hourglassMark(200);
  if (result.sos) {
    playHero(heroClip('block'), now);
    schedule(0, () => playMonster(monsterAttackClip(spec, true), performance.now()));
    schedule(400, noteToBox);
    announce(`방패로 막았습니다. 하트는 그대로 ${run.hearts}개이고, 이 문제는 오답 상자에 넣었습니다.`);
  } else if (lostHeart) {
    const heartIndex = run.hearts; // 방금 잃은 하트 자리
    if (!prefersReducedMotion()) stageMotion.heartOverride[heartIndex] = 'full'; // 동작 줄이기면 빈 하트를 바로
    schedule(lead, () => playMonster(monsterAttackClip(spec, false), performance.now()));
    schedule(lead + 100, () => {
      if (run.dead) playHero(heroClip('defeat', { endFrame: HERO_FRAME.fallen }), performance.now());
      else playHero(heroClip('hurt'), performance.now());
      shakeStage();
    });
    if (!prefersReducedMotion()) {
      schedule(lead + 120, () => { stageMotion.heartOverride[heartIndex] = 'cracked'; renderHearts(); });
      schedule(lead + 240, () => { stageMotion.heartOverride[heartIndex] = 'split'; renderHearts(); });
    }
    schedule(lead + 360, () => { delete stageMotion.heartOverride[heartIndex]; renderHearts(); });
    if (run.dead) {
      schedule(lead + 450, () => playMonster(makeClip([{ pose: 'idle', offsetY: -2, duration: 130 }, { pose: 'squash', duration: 130 }, { pose: 'idle', offsetY: -2, duration: 130 }, { pose: 'idle', duration: 130 }]), performance.now()));
      [1, 2, 3].forEach(level => schedule(lead + 400 + level * 160, () => { stageMotion.darkLevel = level; drawBg(); }));
      announce(`${result.timeout ? '시간이 다 됐습니다. ' : ''}${name}에게 맞아 하트를 모두 잃고 쓰러졌습니다.`);
    } else {
      schedule(lead + 400, noteToBox);
      announce(`${result.timeout ? '시간이 다 됐습니다. ' : ''}${name}에게 맞았습니다. 하트 하나를 잃었습니다. 남은 하트 ${run.hearts}개.`);
    }
  } else if (result.half) {
    holdEnemyHpUntilHit();
    playHero(heroClip('attack'), now);
    schedule(500, () => {
      playMonster(makeClip([{ pose: 'hurt', flash: true, duration: 80 }, { pose: 'hurt', offsetX: 1, duration: 100 }, { pose: 'hurt', offsetX: 2, offsetY: 0, duration: 120 }, { pose: 'hurt', offsetX: 1, duration: 100 }]), performance.now());
      popText('절반', 'half');
    });
    schedule(500, noteToBox);
    announce(`${withParticle(name, ['이', '가'])} 휘청였습니다. 이유가 달라 절반 점수입니다.`);
  } else {
    const isBoss = floorItem.kind === 'boss';
    holdEnemyHpUntilHit();
    playHero(heroClip(isBoss ? 'critical' : 'attack'), now);
    schedule(500, () => {
      const hitTime = performance.now();
      if (isBoss) { pinkFlash(hitTime); doubleSlash(); popText('치명타!', 'critical'); playMonster(bossDefeatClip(monster.unit), hitTime); }
      else {
        popText('-1');
        playMonster(makeClip([{ pose: 'hurt', flash: true, duration: 80 }, { pose: 'hurt', offsetX: spec.pushCells, duration: 100 }, { pose: 'flat1', offsetX: spec.pushCells, duration: 100 }, { pose: 'flat2', offsetX: spec.pushCells, duration: 100 }, { pose: 'gone', duration: 300 }], { endGone: true }), hitTime);
        schedule(280, () => { burstFragments(spec.pushCells); flyingWeapon(); });
      }
    });
    announce(`${withParticle(name, ['을', '를'])} 쓰러뜨렸습니다.${isBoss ? ' 치명타입니다.' : ''}`);
  }
  ensureLoop();
}
function holdEnemyHpUntilHit() {
  if (prefersReducedMotion()) return;
  stageMotion.enemyHpOverride = 1; schedule(500, () => { stageMotion.enemyHpOverride = null; renderEnemyHp(); });
}
// 보스 전용 쓰러짐: A1 둘로 갈라짐, A2 목걸이 알이 하나씩 빠짐, A3 한 박자 늦게 무너짐
function bossDefeatClip(unitId) {
  const tail = [{ pose: 'flat1', duration: 100 }, { pose: 'flat2', duration: 100 }, { pose: 'gone', duration: 300 }];
  if (unitId === 'A1') {
    schedule(500, () => { burstFragments(-5); burstFragments(5); });
    return makeClip([{ pose: 'hurt', flash: true, duration: 80 }, { pose: 'hurt', duration: 120 }, { pose: 'hurt', split: 1, duration: 100 }, { pose: 'hurt', split: 3, duration: 100 }, { pose: 'hurt', split: 5, duration: 100 }, { pose: 'gone', duration: 300 }], { endGone: true });
  }
  if (unitId === 'A2') {
    const beads = MONSTER_SPECS.bossA2.beads, steps = [{ pose: 'hurt', flash: true, duration: 80, beadsLeft: beads.length }];
    for (let left = beads.length - 1; left >= 0; left--) {
      steps.push({ pose: 'hurt', beadsLeft: left, duration: 100 });
      const [column, row] = beads[left], delay = 80 + (beads.length - 1 - left) * 100;
      schedule(delay, () => fallingBead(column, row));
    }
    schedule(80 + beads.length * 100 + 200, () => burstFragments());
    return makeClip([...steps, ...tail], { endGone: true });
  }
  schedule(80 + 420 + 80 + 200, () => burstFragments());
  return makeClip([{ pose: 'hurt', flash: true, duration: 80 }, { pose: 'hurt', duration: 420 }, { pose: 'hurt', offsetX: 1, duration: 80 }, ...tail], { endGone: true });
}
function playClearScene() {
  finishMotion();
  stageMotion.hero.restFrame = HERO_FRAME.victory; stageMotion.hero.drawnKey = '';
  stageMotion.monster.gone = true;
  if (!prefersReducedMotion()) {
    (run.floors || []).forEach((_, index) => schedule(index * 90, () => { stageMotion.floorFlashIndex = index; renderFloors(); }));
    schedule((run.floors || []).length * 90, () => { stageMotion.floorFlashIndex = -1; renderFloors(); });
    [0, 200, 400, 600, 800, 1000].forEach((delay, index) => schedule(delay, () => { stageMotion.bannerGlow = index % 2 === 0; drawBg(); }));
    schedule(1200, () => { stageMotion.bannerGlow = false; drawBg(); });
    confetti();
  }
  announce('던전을 돌파했습니다. 분홍방패가 칼을 들어 올립니다.');
  ensureLoop(); drawHero(performance.now()); drawActors(performance.now());
}
function resetStageMotion() {
  finishMotion();
  stageMotion.hero.restFrame = HERO_FRAME.idle; stageMotion.hero.drawnKey = '';
  stageMotion.darkLevel = 0; stageMotion.monsterKey = '';
  drawHero(performance.now());
}

function drawStage() {
  const tier = $('#tier');
  if (!run || run.done) {
    tier.textContent = run?.done ? (run.dead ? '쓰러졌습니다' : '던전을 나왔습니다') : '던전 입구';
    if (!run && stageMotion.monsterKey !== 'home') { stageMotion.monsterKey = 'home'; setMonster('bug', 'A1', '입장을 기다리는 버그', false); }
    if (run?.done && !run.dead) { stageMotion.monster.gone = true; $('#foeName').textContent = ''; }
  } else {
    tier.textContent = `${run.i + 1} / ${run.floors.length}층 · ${TIER[floor().kind]}`;
    const monsterKey = [run.unit, run.i, run.floors.length, floor().id].join(':');
    if (stageMotion.monsterKey !== monsterKey) {
      stageMotion.monsterKey = monsterKey;
      const specKey = monsterKeyFor(floor(), run.i), name = monsterName(specKey, run.unit);
      setMonster(specKey, run.unit, name, run.phase === 'ask');
      announce(`${run.i + 1}층. ${withParticle(name, ['이', '가'])} 나타났습니다.`);
    }
  }
  renderHearts(); renderFloors(); renderEnemyHp(); updateMotionToggle();
  if (!stageMotion.frameRequest) { drawHero(performance.now()); drawActors(performance.now()); }
}
function updateMotionToggle() {
  const button = $('#motionToggle'); if (!button) return;
  const reduced = prefersReducedMotion();
  button.setAttribute('aria-pressed', String(reduced)); button.textContent = '동작 줄이기 · ' + (reduced ? '켬' : '끔');
  button.title = save.settings.reduceMotion == null ? '지금은 기기 설정을 따릅니다' : '직접 고른 값입니다';
}

