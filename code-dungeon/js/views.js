// 코딩 던전 · 화면 그리기: 첫 화면 · 문제 · 해설 · 정산 · 오답 상자 · 문제 보기
// ---------- 화면 ----------
let tab = 'home', listUnit = 'A1', rulesOpen = false;
// 사이트의 「A1부터 입장」(code-dungeon/?unit=A1)으로 들어오면 그 단원 판을 바로 엽니다. 이어 하던 판이 있으면 그 판이 먼저입니다
function startFromLink() {
  const params = new URLSearchParams(location.search), want = params.get('unit');
  if (!want) return;
  params.delete('unit'); history.replaceState(null, '', location.pathname + (params.size ? '?' + params : '') + location.hash); // 새로 고침하면 첫 화면
  if (run || !UNITS.some(u => u.id === want) || !Object.values(Q).some(q => q.unit === want)) return;
  tab = 'home'; startRun(want);
}
function render() {
  $$('nav button').forEach(b => b.dataset.go === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  const due = loaded ? dueList().length : 0, cnt = $('#boxCnt'); cnt.hidden = !due; cnt.textContent = due;
  drawStage();
  const v = $('#view');
  if (!loaded) { v.innerHTML = '<p class="muted">문제를 불러오는 중입니다…</p>'; return; }
  if (tab === 'box') { v.innerHTML = boxView(); return; }
  if (tab === 'list') { v.innerHTML = listView(); return; }
  if (run?.done) { v.innerHTML = resultView(); return; }
  if (run) { v.innerHTML = askView(); if (run.phase === 'ask' && run.step === 1 && !timerId) startTimer(); return; }
  v.innerHTML = homeView();
}
function homeView() {
  const due = dueList().length;
  const units = UNITS.map(u => {
    const tags = [...new Set(Object.values(Q).filter(q => q.unit === u.id).flatMap(q => q.tags))];
    const last = save.runs.find(r => r.unit === u.id);
    return `<section class="unit"><h2><small>${u.id}</small>${esc(u.name)}</h2>
      <div class="meta">${last ? `마지막 판 ${esc(last.date)} · ${last.clear ? '돌파' : '쓰러짐'} · ${last.right}/${last.total}` : '아직 들어가지 않았습니다'}</div>
      <button class="btn" data-start="${u.id}">입장</button>
      <div class="stars">${tags.map(t => `<span>${esc(t)} <b>${starStr(save.stars[t] || 0)}</b></span>`).join('')}</div></section>`;
  }).join('');
  return `<div class="intro"><div>
    <h1>오늘의 던전을 고르세요</h1>
    <p class="lede">한 판은 10분 안팎입니다. 개념을 아는지는 몹이, 코드를 따라 읽을 수 있는지는 정예가, 생각해서 고를 수 있는지는 보스가 묻습니다.</p>
    <p class="core">틀리면 하트가 줄고, 모르면 SOS를 누릅니다.</p>
    <details class="rulebox"${rulesOpen ? ' open' : ''}><summary>규칙 보기</summary><ul class="rules">
      <li><b>층</b><span>일반 몹 5 → 정예 2 → 보스 1. 오늘 복습할 오답이 있으면 맨 앞에 나타납니다.</span></li>
      <li><b>하트 3개</b><span>틀리면 하나씩 잃고, 다 잃으면 그 판은 끝납니다. 기록은 남습니다.</span></li>
      <li><b>치명타</b><span>보스는 답과 이유를 함께 고릅니다. 답만 맞으면 절반 점수입니다.</span></li>
      <li><b>SOS</b><span>모르는 문제는 찍지 말고 SOS를 누릅니다. 해설을 보여 주고, 하트는 그대로 둔 채 오답 상자에 넣습니다.</span></li>
      <li><b>해설</b><span>맞혀도 해설을 보여 줍니다. 틀린 보기가 왜 틀렸는지까지 적었습니다.</span></li>
      <li><b>오답 상자</b><span>틀린 문제는 1일, 3일, 7일 뒤 다시 나타나고, 세 번 이어서 맞히면 졸업합니다.</span></li>
    </ul></details>
    ${due ? `<div class="due">오늘 다시 나타날 오답이 <b>${due}</b>개 있습니다. 어느 단원에 들어가도 맨 앞에서 만납니다(한 판에 3개까지).</div>` : ''}
    <div class="opts"><label><input type="checkbox" id="optTimer" ${save.settings.timer ? 'checked' : ''}> 몹 문제에 ${MOB_SEC}초 타이머 쓰기</label></div>
  </div><div class="units">${units}</div></div>`;
}
function head(q, f) {
  return `<div class="qhead"><span class="tag">${esc(q.unit)}</span><span class="tag">${KIND[q.kind]}</span>${(q.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}<span class="tag draft">검토 전 초안</span>${timerId || (run.phase === 'ask' && save.settings.timer && (f.kind === 'mob' || f.kind === 'review') && run.step === 1) ? `<span class="timer" id="timer">${run.left ?? MOB_SEC}초</span>` : ''}</div>`;
}
function askView() {
  const q = cur(), f = floor(), fb = run.phase === 'feedback', r = run.r;
  let body = `<p class="q">${md(q.q)}</p>`;
  if (q.kind === 'bug') {
    const lines = q.code.split('\n');
    body += `<div class="lines" role="group" aria-label="코드 줄">${lines.map((l, i) => { const n = i + 1; let c = '';
      if (fb || run.step === 2) { if (n === q.answer) c = 'right'; else if ((run.step === 2 ? run.ans : r?.sel) === n) c = 'pick'; }
      else if (run.sel === n) c = 'pick';
      return `<button data-line="${n}" class="${c}" ${fb || run.step === 2 ? 'disabled' : ''}><span>${n}</span>${esc(l) || ' '}</button>`; }).join('')}</div>`;
  } else if (q.code) body += `<pre><code>${esc(q.code)}</code></pre>`;

  if (q.kind === 'order') {
    const left = q.cards || q.items;
    body += `<div class="seq" aria-live="polite">${run.seq.length ? run.seq.map((s, i) => `<span>${i + 1}. ${esc(s)}</span>`).join('') : '<em>아래 카드를 불리는 순서대로 누르세요</em>'}</div>
      <div class="choices">${left.map(s => `<button data-seqpick="${esc(s)}" ${fb || run.seq.includes(s) ? 'disabled' : ''}>${esc(s)}</button>`).join('')}</div>`;
    if (!fb) body += `<div class="row"><button class="btn" data-submit ${run.seq.length === q.items.length ? '' : 'disabled'}>확인</button><button class="btn ghost" data-reset>다시 놓기</button></div>`;
  } else if (q.kind !== 'bug' && q.choices) {
    const multi = q.kind === 'hypo', locked = fb || run.step === 2;
    const chosen = run.step === 2 ? run.ans : fb ? r.sel : run.sel;
    body += `<div class="choices${q.kind === 'ox' ? ' ox' : ''}">${q.choices.map((c, i) => { let cl = '';
      const isAns = multi ? q.answer.includes(i) : q.answer === i, picked = multi ? (chosen || []).includes(i) : chosen === i;
      if (locked) cl = isAns ? 'right' : picked ? 'wrong' : ''; else if (picked) cl = 'pick';
      return `<button data-choice="${i}" class="${cl}" ${locked ? 'disabled' : ''}>${esc(c)}</button>`; }).join('')}</div>`;
    if (!locked && multi) body += `<div class="row"><button class="btn" data-submit ${(run.sel || []).length === 2 ? '' : 'disabled'}>두 개 골랐어요</button></div>`;
  }
  if (q.tier === 'boss' && (run.step === 2 || (fb && r?.rsel != null))) {
    const rs = fb ? r.rsel : run.sel;
    body += `<p class="step">2단계 · 이유까지 맞히면 치명타</p><p class="q">${md(q.reason.q)}</p><div class="choices">${q.reason.choices.map((c, i) => { let cl = '';
      if (fb) cl = i === q.reason.answer ? 'right' : rs === i ? 'wrong' : ''; else if (rs === i) cl = 'pick';
      return `<button data-reason="${i}" class="${cl}" ${fb ? 'disabled' : ''}>${esc(c)}</button>`; }).join('')}</div>`;
  }
  if (q.tier === 'boss' && run.step === 1 && !fb) body = `<p class="step">1단계 · 답 고르기</p>` + body;
  if (!fb) body += `<div class="row sos"><button class="btn ghost" data-sos>SOS · 모르겠어요</button><span class="sosnote">해설을 보고, 이 문제는 오답 상자에 넣습니다. 하트는 잃지 않습니다.</span></div>`;
  if (fb) body += feedback(q, r);
  return `<div class="card">${head(q, f)}${body}</div>`;
}
// 해설 아래에 접혀 있는 「PinkShield 버그 기록」 카드(영어판: PinkShield Bug Log · Same cause / Similar cause · Symptom / Cause / How found / Fix). 기록에 없는 줄은 보여 주지 않습니다
function storyCard(question) {
  const storyItem = question.story && STORIES[question.story];
  if (!storyItem) return '';
  const [year, month] = String(storyItem.date || '').split('-');
  const dateText = year && month ? `${year}년 ${Number(month)}월` : '';
  const fitText = question.storyFit === 'same' ? '같은 원인' : '비슷한 원인';
  const rows = [['증상', storyItem.symptom], ['원인', storyItem.cause], ['발견', storyItem.found], ['해결', storyItem.fix]]
    .filter(([, text]) => text).map(([label, text]) => `<dt>${label}</dt><dd>${esc(text)}</dd>`).join('');
  const sceneLines = Array.isArray(storyItem.scene) ? storyItem.scene : [];
  const showDetail = sceneLines.length > 0 && save.settings.storyDetail === true;
  // 간단히 보기: 네 줄 요약 / 자세히 보기: 그때 상황을 순서대로 더 보여 줍니다
  const viewButtons = sceneLines.length ? `<div class="story-views" role="group" aria-label="보기 방식"><button data-storyview="simple" aria-pressed="${!showDetail}">간단히 보기</button><button data-storyview="detail" aria-pressed="${showDetail}">자세히 보기</button></div>` : '';
  const sceneList = sceneLines.length ? `<ol class="story-scene" aria-label="상황">${sceneLines.map(line => `<li>${esc(line)}</li>`).join('')}</ol>` : '';
  return `<details class="story${showDetail ? ' detailed' : ''}"><summary>PinkShield 버그 기록 · <span class="fit">${fitText}</span>${storyItem.reviewed ? '' : '<span class="tag draft">검토 전</span>'}</summary>
    <div class="story-body"><p class="story-meta">${esc(storyItem.project)}${dateText ? ' · ' + dateText : ''}</p>${viewButtons}${sceneList}<dl>${rows}</dl></div></details>`;
}
function feedback(q, r) {
  const cls = r.right ? '' : r.half ? ' half' : ' no';
  const title = r.sos ? 'SOS · 해설을 보고 이 문제는 오답으로 넣었습니다' : r.timeout ? '시간이 다 됐습니다' : r.right ? (q.tier === 'boss' ? '치명타! 보스를 쓰러뜨렸습니다' : '정답입니다') : r.half ? '답은 맞았지만 이유가 달라 절반만 들어갔습니다' : '빗나갔습니다';
  let ans = '';
  if (q.kind === 'order') ans = `정답 순서: <code>${q.items.map(esc).join(' → ')}</code>`;
  else if (q.kind === 'bug') ans = `문제가 있는 줄: <b>${q.answer}번 줄</b>${r.sel && r.sel !== q.answer ? ` · 고른 ${r.sel}번 줄은 ${esc(q.lineNote || '')}` : ''}`;
  else if (q.kind === 'hypo') ans = `원인 후보: <b>${q.answer.map(i => esc(q.choices[i])).join(' / ')}</b>`;
  else ans = `정답: <b>${esc(q.choices[q.answer])}</b>`;
  const notes = (list, answer) => list ? `<ul>${list.map((n, i) => { const ok = Array.isArray(answer) ? answer.includes(i) : answer === i; return `<li class="${ok ? 'ok' : ''}"><b>${ok ? '○' : '×'} ${esc((q.kind === 'hypo' || q.kind === 'choice' || q.kind === 'blank' || q.kind === 'output') && list === q.notes ? q.choices[i] : '')}</b>${list === q.notes ? ' — ' : ''}${esc(n)}</li>`; }).join('')}</ul>` : '';
  let reasonPart = '';
  if (q.reason && (r.rsel != null || r.right || r.sos)) reasonPart = `<p style="margin-top:12px">이유: <b>${esc(q.reason.choices[q.reason.answer])}</b></p><ul>${q.reason.notes.map((n, i) => `<li class="${i === q.reason.answer ? 'ok' : ''}"><b>${i === q.reason.answer ? '○' : '×'}</b> ${esc(n)}</li>`).join('')}</ul>`;
  const last = run.dead || run.i >= run.floors.length - 1;
  return `<div class="fb${cls}" role="status"><h3>${title}</h3><p>${ans}</p><p>${esc(q.explain || '')}</p>${notes(q.notes, q.answer)}${reasonPart}${storyCard(q)}
    ${run.dead ? '<p style="margin-top:12px"><b>하트를 모두 잃었습니다.</b> 이 판은 여기서 끝나고, 처음부터 다시 도전할 수 있습니다.</p>' : ''}</div>
    <div class="row"><button class="btn" data-next>${last ? '정산 보기' : '다음 층으로'}</button></div>`;
}
function resultView() {
  const u = UNITS.find(x => x.id === run.unit), right = run.log.filter(l => l.right).length, half = run.log.filter(l => l.half).length, sos = run.log.filter(l => l.sos).length;
  const wrong = run.log.filter(l => !l.right);
  return `<div class="card result"><h2>${run.dead ? '쓰러졌습니다' : '던전을 돌파했습니다'}</h2>
    <p class="sub">${u.id} ${esc(u.name)} · ${run.log.length}/${run.total}층까지 · 정답 ${right}${half ? ` · 절반 ${half}` : ''}${sos ? ` · SOS ${sos}` : ''}</p>
    <div class="bars">${Object.entries(run.per).map(([t, p]) => `<div class="bar"><span>${esc(t)}</span><span class="track"><i style="width:${Math.round(p.got / p.all * 100)}%"></i></span><b>${starStr(run.stars[t])}</b></div>`).join('')}</div>
    ${wrong.length ? `<p class="sub" style="margin-top:18px">틀린 ${wrong.length}문제는 오답 상자에 넣었습니다. 내일부터 다시 나타납니다.</p>` : '<p class="sub" style="margin-top:18px">틀린 문제가 없습니다.</p>'}
    <div class="row"><button class="btn" data-start="${run.unit}">${run.dead ? '처음부터 다시' : '한 판 더'}</button>${run.note ? `<button class="btn ghost" data-noteopen="${esc(run.note.id)}">오답 노트 다시 보기</button>` : ''}<button class="btn ghost" data-home>단원 고르기</button></div></div>`;
}
function boxView() {
  const items = Object.entries(save.box).filter(([id]) => Q[id]).sort((a, b) => a[1].due < b[1].due ? -1 : 1);
  return `<div class="card"><h2 style="font:700 24px/1.2 var(--pix)">오답 상자</h2>
    <p class="sub" style="color:var(--muted);margin-top:8px">틀린 문제는 1일 뒤 다시 나타나고, 맞히면 3일, 7일 뒤로 밀려납니다. 세 번 이어서 맞히면 졸업합니다.</p>
    ${WrongNote.pastNotesHtml(save.notes)}
    ${items.length ? `<ul class="list">${items.map(([id, b]) => `<li><div><div class="t">${esc(Q[id].q)}</div><div class="m">${esc(Q[id].unit)} · ${KIND[Q[id].kind]} · 틀린 횟수 ${b.miss || 1}</div></div><div class="r">${b.due <= today() ? '<b style="color:var(--pink)">오늘</b>' : esc(b.due)}<br>연속 ${b.streak}/3</div></li>`).join('')}</ul>` : '<p style="margin-top:16px">오답 상자가 비어 있습니다.</p>'}</div>`;
}
function listView() {
  const qs = Object.values(Q).filter(q => q.unit === listUnit);
  const ansText = q => q.kind === 'order' ? q.items.join(' → ') : q.kind === 'bug' ? q.answer + '번 줄' : q.kind === 'hypo' ? q.answer.map(i => q.choices[i]).join(' / ') : q.choices[q.answer];
  return `<div class="card"><h2 style="font:700 24px/1.2 var(--pix)">문제 보기</h2>
    <p style="color:var(--muted);margin-top:8px">검토용으로 모든 문제와 정답, 해설을 펼쳐 봅니다. 고칠 점은 채팅으로 알려 주시면 반영합니다.</p>
    <div class="filter">${UNITS.map(u => `<button data-lu="${u.id}" aria-pressed="${u.id === listUnit}">${u.id} ${esc(u.name)}</button>`).join('')}</div>
    ${qs.map(q => `<details class="qv"><summary><span class="tag">${esc(q.id)}</span><span class="tag">${KIND[q.kind]}</span><span>${esc(q.q)}</span></summary><div class="body">
      ${q.code ? `<pre><code>${esc(q.code)}</code></pre>` : ''}
      ${q.choices ? `<ol>${q.choices.map((c, i) => `<li class="${(Array.isArray(q.answer) ? q.answer.includes(i) : q.answer === i) ? 'ok' : ''}">${esc(c)}${q.notes ? ` — <span style="color:var(--muted)">${esc(q.notes[i])}</span>` : ''}</li>`).join('')}</ol>` : ''}
      <p style="margin-top:10px">정답: <b>${esc(ansText(q))}</b></p>
      ${q.reason ? `<p style="margin-top:10px">이유 단계: ${esc(q.reason.q)}</p><ol>${q.reason.choices.map((c, i) => `<li class="${i === q.reason.answer ? 'ok' : ''}">${esc(c)}</li>`).join('')}</ol>` : ''}
      <p style="margin-top:10px;color:var(--muted)">${esc(q.explain || '')}</p>${storyCard(q)}</div></details>`).join('')}</div>`;
}

