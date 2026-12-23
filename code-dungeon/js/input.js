// 코딩 던전 · 입력(누르기)과 시작
// ---------- 입력 ----------
document.addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.id === 'motionToggle') { save.settings.reduceMotion = !prefersReducedMotion(); persist(); finishMotion(); startAmbient(); render(); return; }
  if (t.dataset.go) { tab = t.dataset.go; if (tab !== 'home') stopTimer(); render(); return; }
  if (t.dataset.lu) { listUnit = t.dataset.lu; render(); return; }
  if (t.dataset.storyview) { // 보기 방식은 모든 카드에 함께 적용하고 기억합니다. 다시 그리지 않아 펼친 카드는 그대로입니다
    const wantsDetail = t.dataset.storyview === 'detail';
    save.settings.storyDetail = wantsDetail; persist();
    $$('details.story').forEach(storyBox => { storyBox.classList.toggle('detailed', wantsDetail); storyBox.querySelectorAll('[data-storyview]').forEach(button => button.setAttribute('aria-pressed', String((button.dataset.storyview === 'detail') === wantsDetail))); });
    return;
  }
  if (t.dataset.start) { tab = 'home'; startRun(t.dataset.start); scrollTo({ top: 0 }); return; }
  if ('home' in t.dataset) { run = null; resetStageMotion(); render(); return; }
  if (!run || run.done) return;
  const q = cur();
  if ('next' in t.dataset) { next(); scrollTo({ top: 0 }); return; }
  if ('sos' in t.dataset) { stopTimer(); finish(q, floor(), { right: false, half: false, sos: true, sel: run.step === 2 ? run.ans : null }); return; }
  if (t.dataset.line) { judge(+t.dataset.line); return; }
  if (t.dataset.reason) { judge(+t.dataset.reason); return; }
  if (t.dataset.choice) {
    const i = +t.dataset.choice;
    if (q.kind === 'hypo') { const s = new Set(run.sel || []); s.has(i) ? s.delete(i) : s.size < 2 && s.add(i); run.sel = [...s]; render(); return; }
    judge(i); return;
  }
  if (t.dataset.seqpick) { run.seq.push(t.dataset.seqpick); render(); return; }
  if ('reset' in t.dataset) { run.seq = []; render(); return; }
  if ('submit' in t.dataset) { judge(q.kind === 'order' ? run.seq : run.sel); return; }
});
document.addEventListener('change', e => { if (e.target.id === 'optTimer') { save.settings.timer = e.target.checked; persist(); } });
// 첫 화면을 다시 그려도 펼친 규칙은 펼친 채로 둡니다
document.addEventListener('toggle', e => { if (e.target.classList?.contains('rulebox')) rulesOpen = e.target.open; }, true);

// 새 판이 올라와도 진행 중인 판이 이어지게 합니다
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ run: run && !run.done ? { ...run } : null, tab }));
const boot = async d => { await loadQuestions(); if (d?.run && d.run.floors?.every(f => Q[f.id])) { run = d.run; run.phase = run.phase === 'feedback' ? 'feedback' : 'ask';
    if (!run.runQuestions) { run.runQuestions = {}; if (run.phase === 'feedback' || run.step === 2) run.runQuestions[floor().id] = Q[floor().id]; } } if (d?.tab) tab = d.tab; render(); // 이전 판에서 이어 온 답은 기본 순서이므로, 사본이 없으면 그 층만 기본값으로 둡니다
  startFromLink(); };
render();
hot?.ready ? hot.ready(boot) : boot(hot?.data ?? {});
