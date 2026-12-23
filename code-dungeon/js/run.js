// 코딩 던전 · 한 판 진행: 시작 · 타이머 · 채점 · 다음 층 · 정산
// ---------- 한 판 ----------
let run = null, timerId = null;
function startRun(unitId) {
  const pool = Object.values(Q).filter(q => q.unit === unitId);
  const pick = (tier, n) => shuffle(pool.filter(q => q.tier === tier)).slice(0, n).map(q => q.id);
  const mobs = pick('mob', 5), elites = pick('elite', 2), boss = pick('boss', 1);
  const today_ = new Set([...mobs, ...elites, ...boss]);
  const reviews = dueList().filter(id => !today_.has(id)).slice(0, 3);
  run = {
    unit: unitId, hearts: 3, i: 0, left: MOB_SEC, phase: 'ask', sel: null, seq: [], step: 1, hit: null,
    floors: [...reviews.map(id => ({ id, kind: 'review' })), ...mobs.map(id => ({ id, kind: 'mob' })), ...elites.map(id => ({ id, kind: 'elite' })), ...boss.map(id => ({ id, kind: 'boss' }))],
    log: [], dead: false
  };
  run.runQuestions = Object.fromEntries(run.floors.map(floorItem => [floorItem.id, makeRunQuestion(Q[floorItem.id])]));
  run.floorStartedAt = Date.now(); // 층마다 답하기까지 걸린 초를 재려고 둡니다(오답 노트)
  resetStageMotion(); render();
}
const floor = () => run.floors[run.i];
const cur = () => { // 이번 판 문제 사본(없으면 지금 만듭니다)
  const floorId = floor().id;
  run.runQuestions = run.runQuestions || {};
  return run.runQuestions[floorId] || (run.runQuestions[floorId] = makeRunQuestion(Q[floorId]));
};

function stopTimer() { clearInterval(timerId); timerId = null; }
function startTimer() {
  stopTimer();
  if (!save.settings.timer) return;
  const k = floor().kind; if (k !== 'mob' && k !== 'review') return;
  run.left = MOB_SEC;
  timerId = setInterval(() => {
    run.left--; const t = $('#timer'); if (t) t.textContent = run.left + '초';
    if (run.left <= 5) drawActors(performance.now()); // 남은 5초: 몬스터가 앞으로 기울고 땀
    if (run.left <= 0) { stopTimer(); judge(null, true); }
  }, 1000);
}

function isRight(q, sel) {
  if (q.kind === 'order') return sel.join('|') === q.items.join('|');
  if (q.kind === 'hypo') return sel.length === 2 && [...sel].sort().join() === [...q.answer].sort().join();
  return sel === q.answer;
}
// 답을 냅니다. 보스는 답이 맞으면 이유 단계로 넘어갑니다
function judge(sel, timeout) {
  const q = cur(), f = floor();
  stopTimer();
  if (q.tier === 'boss' && run.step === 1) {
    if (!timeout && isRight(q, sel)) { run.ans = sel; run.step = 2; run.sel = null; render(); return; }
    finish(q, f, { right: false, half: false, sel, timeout });
    return;
  }
  if (q.tier === 'boss' && run.step === 2) {
    const crit = sel === q.reason.answer;
    finish(q, f, { right: crit, half: !crit, sel: run.ans, rsel: sel });
    return;
  }
  finish(q, f, { right: !timeout && isRight(q, sel), half: false, sel, timeout });
}
function finish(q, f, r) {
  run.phase = 'feedback'; run.r = r;
  const full = r.right, lost = !r.right && !r.half && !r.sos; // SOS는 하트를 잃지 않고 오답으로만 넣습니다
  boxMark(q.id, full, f.kind === 'review');
  run.log.push(logEntry(q, f, r));
  if (lost) run.hearts--;
  run.hit = lost ? 'hurt' : 'hit';
  if (run.hearts <= 0) run.dead = true;
  persist();
  playAnswerScene(q, f, r, lost); // 연출은 기다리지 않고, 피드백 카드는 바로 뜹니다
  render();
}
// 한 층 기록(오답 노트 재료). 고른 답은 모두 기본 순서 번호로 바꿔 둡니다: 보기를 섞어도 JSON의 보기 · 설명과 그대로 맞습니다
function toBaseIndex(part, shownIndex) { return part?.choiceOrder && typeof shownIndex === 'number' ? part.choiceOrder[shownIndex] : shownIndex; }
function logEntry(q, f, r) {
  const result = r.sos ? 'sos' : r.timeout ? 'timeout' : r.right ? 'right' : r.half ? 'half' : 'wrong';
  let picked = r.sel ?? null; // 버그 찾기는 줄 번호, 실행 순서는 카드 이름 목록이라 바꾸지 않습니다
  if (q.kind === 'hypo' && Array.isArray(picked)) picked = picked.map(index => toBaseIndex(q, index));
  else if (q.kind !== 'bug' && q.kind !== 'order') picked = toBaseIndex(q, picked);
  const entry = { id: q.id, unit: q.unit, floorKind: f.kind, questionKind: q.kind, tags: q.tags || [], result,
    right: !!r.right, half: !!r.half, sos: !!r.sos, picked, pickedReason: r.rsel != null ? toBaseIndex(q.reason, r.rsel) : null,
    numberMap: q.numberMap || null, seconds: run.floorStartedAt ? Math.round((Date.now() - run.floorStartedAt) / 1000) : null,
    boxMisses: save.box[q.id]?.miss || 0 }; // boxMisses: 오답 상자에서 틀린 횟수(이번 답 포함). 2 이상이면 「반복」
  console.info(`[오답 노트] 기록 ${entry.id} ${entry.floorKind}/${entry.questionKind} 결과 ${result} · 고른 답 ${JSON.stringify(picked)}${entry.numberMap ? ' · 숫자 ' + JSON.stringify(entry.numberMap) : ''}`);
  return entry;
}
function next() {
  finishMotion(); // 「다음」을 누르면 연출은 마지막 장으로 건너뜁니다
  if (run.dead || run.i >= run.floors.length - 1) { settle(); return; }
  run.i++; run.left = MOB_SEC; run.floorStartedAt = Date.now(); run.phase = 'ask'; run.sel = null; run.seq = []; run.step = 1; run.r = null; run.hit = null;
  stageMotion.hero.restFrame = HERO_FRAME.idle; stageMotion.hero.drawnKey = '';
  render();
}
function settle() {
  const per = {};
  run.log.forEach(l => (Q[l.id]?.tags || []).forEach(t => { const p = per[t] || (per[t] = { got: 0, all: 0 }); p.all++; p.got += l.right ? 1 : l.half ? .5 : 0; }));
  const stars = {};
  Object.entries(per).forEach(([t, p]) => { const r = p.got / p.all; stars[t] = r === 1 ? 3 : r >= .66 ? 2 : r > 0 ? 1 : 0; save.stars[t] = Math.max(save.stars[t] || 0, stars[t]); });
  const right = run.log.filter(l => l.right).length;
  save.runs.unshift({ date: today(), unit: run.unit, clear: !run.dead, right, total: run.floors.length, crit: run.log.some(l => l.floorKind === 'boss' && l.right) });
  save.runs = save.runs.slice(0, 60);
  const note = WrongNote.recordRun(run, save, { questionById: Q, units: UNITS, date: today() }); // 오답 노트 한 장을 만들고 save.notes · save.tagStats에 더합니다
  persist();
  run = { done: true, unit: run.unit, dead: run.dead, per, stars, log: run.log, total: run.floors.length, floors: run.floors, hearts: run.hearts, runQuestions: run.runQuestions, note };
  render();
  if (!run.dead) playClearScene();
  WrongNote.openAfterSettle(note, { waitForClearScene: !run.dead });
}

