// 코딩 던전 · 오답 노트 팝업: <dialog> 세 탭(요약 · 틀린 문제 · 공부할 곳), md 내려받기 · 휴대폰 공유 · 복사, 지난 노트 다시 열기 · 지우기
// 계산은 wrong-note.js가 하고, 이 파일은 그 결과(buildView)를 화면에 그립니다. 전역 이름은 WrongNote 하나에 붙입니다
(() => {
  const OPEN_DELAY_AFTER_CLEAR = 1500; // 돌파 연출(약 1.2초)이 끝난 뒤 팝업을 엽니다
  const TABS = [['summary', '요약'], ['problems', '틀린 문제'], ['study', '공부할 곳']];
  let dialog = null, shownNote = null, shownView = null, currentTab = 'summary', opener = null;

  // 계산에 넘길 데이터: 던전의 문제 · 이야기 · 단원 · 문제 종류 이름과, 그 판의 숫자로 문제를 다시 쓰는 함수
  const noteContext = () => ({ questionById: Q, storyById: STORIES, units: UNITS, kindNames: KIND, rebuildQuestion: questionWithNumbers });
  const findNote = noteId => (save.notes || []).find(note => note.id === noteId) || (run?.note?.id === noteId ? run.note : null);

  function ensureDialog() {
    if (dialog) return dialog;
    dialog = document.createElement('dialog');
    dialog.className = 'wrong-note';
    dialog.setAttribute('aria-labelledby', 'wrongNoteTitle');
    dialog.innerHTML = `<header class="wn-head"><h2 id="wrongNoteTitle" tabindex="-1"></h2><button class="wn-close" data-wnclose aria-label="오답 노트 닫기">×</button></header>
      <div class="wn-tabs" role="group" aria-label="오답 노트 보기">${TABS.map(([key, label]) => `<button data-wntab="${key}" aria-pressed="false">${label}</button>`).join('')}</div>
      <div class="wn-body"></div>
      <footer class="wn-foot"><div class="wn-actions"><button class="btn" data-wnsave></button><button class="btn ghost" data-wncopy>복사</button></div>
        <p class="wn-privacy">이 노트는 이 기기의 브라우저에만 남습니다.</p></footer>`;
    document.body.appendChild(dialog);
    dialog.addEventListener('click', onDialogClick);
    dialog.addEventListener('close', () => { console.info(`[오답 노트] 닫음 ${shownNote?.id}`); if (opener?.isConnected) opener.focus(); });
    return dialog;
  }

  function summaryHtml(view) {
    let html = `<p class="wn-headline">${esc(view.headline)}</p>`;
    if (view.weak.length) {
      html += `<h3>이번 판에서 약했던 개념</h3><ol class="wn-weak">${view.weak.map(item => `<li><b>${esc(item.tag)}</b><span class="wn-meta">${esc(item.rightText)}${item.mistakes.map(mistake => ` · ${esc(mistake.name)} ${mistake.count}`).join('')}</span>
        ${item.mistakes.map(mistake => `<p class="wn-advice">${esc(mistake.name)}: ${esc(mistake.advice)}</p>`).join('')}</li>`).join('')}</ol>`;
    } else {
      html += `<h3>틀린 문제 없음</h3>${view.strong.length ? `<p>잘한 개념: ${view.strong.map(esc).join(', ')}</p>` : ''}${view.nextUnit ? `<p>다음에 들어갈 단원: <b>${esc(view.nextUnit)}</b></p>` : ''}`;
    }
    return html;
  }
  function problemsHtml(view) {
    if (!view.problems.length) return '<p>이번 판에 틀린 문제가 없습니다.</p>';
    return view.problems.map((problem, index) => `<details class="wn-problem"${index === 0 ? ' open' : ''}><summary><span class="wn-num">${problem.number}</span><span class="wn-q">${esc(problem.question)}</span><small>${esc([problem.tierName, problem.kindName, problem.mistakeName].filter(Boolean).join(' · '))}</small></summary>
      ${problem.code ? `<pre><code>${esc(problem.code)}</code></pre>` : ''}<dl>
      ${problem.myAnswer ? `<dt class="wn-no">× 내 답</dt><dd>${esc(problem.myAnswer)}</dd>` : ''}<dt class="wn-ok">○ 정답</dt><dd>${esc(problem.correctAnswer)}</dd>
      ${problem.reasonAnswer ? `<dt class="wn-ok">○ 이유</dt><dd>${esc(problem.reasonAnswer)}</dd>` : ''}${problem.pickedReasonNote ? `<dt>내가 고른 이유</dt><dd>${esc(problem.pickedReasonNote)}</dd>` : ''}
      ${problem.pickedNote ? `<dt>내가 고른 보기</dt><dd>${esc(problem.pickedNote)}</dd>` : ''}${problem.explain ? `<dt>해설</dt><dd>${esc(problem.explain)}</dd>` : ''}
      ${problem.reviewPoint ? `<dt>다시 볼 점</dt><dd>${esc(problem.reviewPoint)}</dd>` : ''}</dl>
      ${problem.story ? `<div class="wn-story"><p><b>PinkShield 버그 기록</b> · ${esc(problem.story.fit)} · ${esc(problem.story.project)}${problem.story.month ? ' · ' + esc(problem.story.month) : ''}</p><dl>${problem.story.lines.map(([label, text]) => `<dt>${label}</dt><dd>${esc(text)}</dd>`).join('')}</dl></div>` : ''}</details>`).join('');
  }
  function studyHtml(view) {
    let html = '';
    if (view.weak.length) html += view.weak.map(item => `<section class="wn-study"><h3>${esc(item.tag)}</h3>
      <p><a href="../#study-${esc(item.studyUnitId)}">PinkShield Study › ${esc(item.studyUnitId)} ${esc(item.studyUnitName)}</a></p>
      ${item.story ? `<p class="wn-meta">실제 버그: 「${esc(item.story.project)}」 ${esc(item.story.month)}${item.story.problemNumber ? ` · 틀린 문제 ${item.story.problemNumber}번에 기록이 있습니다` : ''}</p>` : ''}</section>`).join('');
    else if (view.nextUnit) html += `<p>다음에 들어갈 단원: <b>${esc(view.nextUnit)}</b></p>`;
    view.abilityTips.forEach(tip => { html += `<p class="wn-advice">${esc(tip)}</p>`; });
    if (view.todo.length) html += `<h3>다음에 할 것</h3><ul class="wn-todo">${view.todo.map(item => `<li>${esc(item)}</li>`).join('')}</ul>`;
    return html;
  }
  function drawTab() {
    dialog.querySelectorAll('[data-wntab]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.wntab === currentTab)));
    const body = dialog.querySelector('.wn-body');
    body.innerHTML = currentTab === 'problems' ? problemsHtml(shownView) : currentTab === 'study' ? studyHtml(shownView) : summaryHtml(shownView);
    body.scrollTop = 0;
  }

  const markdownFile = () => new File([WrongNote.buildMarkdown(shownView)], shownView.fileName, { type: 'text/markdown' });
  const canShareFile = () => { try { return !!navigator.canShare && navigator.canShare({ files: [markdownFile()] }); } catch { return false; } };
  function downloadMarkdown() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(markdownFile()); link.download = shownView.fileName;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    console.info(`[오답 노트] 내려받기 ${shownView.fileName}`);
  }
  async function saveOrShare() {
    if (canShareFile()) {
      try { await navigator.share({ files: [markdownFile()], title: shownView.title }); console.info(`[오답 노트] 공유 ${shownView.fileName}`); return; }
      catch (error) { if (error?.name === 'AbortError') return; console.info('[오답 노트] 공유가 안 돼 내려받기로 바꿉니다', error); }
    }
    downloadMarkdown();
  }
  async function copyMarkdown(button) {
    const text = WrongNote.buildMarkdown(shownView);
    try { await navigator.clipboard.writeText(text); button.textContent = '복사했습니다'; console.info(`[오답 노트] 복사 ${text.length}자`); }
    catch { // 복사가 막힌 곳: 글을 펼쳐 선택해 두고 직접 복사하게 합니다(사이트 도구함 복사와 같은 방식)
      let area = dialog.querySelector('.wn-copyarea');
      if (!area) { area = document.createElement('textarea'); area.className = 'wn-copyarea'; area.readOnly = true; dialog.querySelector('.wn-foot').prepend(area); }
      area.value = text; area.focus(); area.select(); button.textContent = 'Ctrl+C를 누르세요';
      console.info('[오답 노트] 클립보드가 막혀 글을 선택해 두었습니다');
    }
    setTimeout(() => { button.textContent = '복사'; }, 1800);
  }

  function onDialogClick(event) {
    if (event.target === dialog) { dialog.close(); return; } // 바깥(배경)을 누르면 닫습니다
    const button = event.target.closest('button'); if (!button) return;
    if ('wnclose' in button.dataset) dialog.close();
    else if (button.dataset.wntab) { currentTab = button.dataset.wntab; drawTab(); }
    else if ('wnsave' in button.dataset) saveOrShare();
    else if ('wncopy' in button.dataset) copyMarkdown(button);
  }

  function open(note, openerButton) {
    if (!note) return;
    ensureDialog();
    shownNote = note; shownView = WrongNote.buildView(note, noteContext()); currentTab = 'summary'; opener = openerButton || document.activeElement;
    dialog.querySelector('#wrongNoteTitle').textContent = shownView.shortTitle;
    dialog.querySelector('[data-wnsave]').textContent = canShareFile() ? '저장·공유' : 'md 내려받기';
    dialog.classList.toggle('still', prefersReducedMotion()); // 동작 줄이기: 움직임 없이 바로 나타납니다
    dialog.querySelector('.wn-copyarea')?.remove();
    drawTab();
    if (!dialog.open) dialog.showModal();
    dialog.querySelector('#wrongNoteTitle').focus();
    console.info(`[오답 노트] 엶 ${note.id} · 틀린 문제 ${shownView.problems.length} · 약한 개념 ${shownView.weak.length}`);
  }
  // 정산 직후: 돌파면 연출이 끝난 뒤, 쓰러짐이나 동작 줄이기면 바로. 그사이 다른 화면으로 가면 열지 않습니다
  function openAfterSettle(note, options = {}) {
    const delay = options.waitForClearScene && !prefersReducedMotion() ? OPEN_DELAY_AFTER_CLEAR : 0;
    setTimeout(() => {
      if (!(run?.done && run.note?.id === note.id && tab === 'home') || dialog?.open) { console.info(`[오답 노트] 화면이 바뀌어 ${note.id}를 자동으로 열지 않았습니다`); return; }
      open(note, document.querySelector('[data-noteopen]'));
    }, delay);
  }
  // 오답 상자 탭 위쪽: 지난 오답 노트(최근 5장)와 기록 지우기
  function pastNotesHtml(notes) {
    if (!notes?.length) return '';
    const unitName = unitId => UNITS.find(unit => unit.id === unitId)?.name || '';
    return `<section class="wn-past"><h3>지난 오답 노트</h3><ul>${notes.map(note => `<li><button data-noteopen="${esc(note.id)}">${esc(note.date)} · ${esc(note.unit)} ${esc(unitName(note.unit))} · ${note.clear ? '돌파' : '쓰러짐'} · 정답 ${note.right}/${note.total}</button></li>`).join('')}</ul>
      <button class="btn ghost" data-noteclear>오답 노트 기록 지우기</button></section>`;
  }
  function clearNotes() {
    const count = (save.notes || []).length;
    if (!confirm(`이 기기에 남은 오답 노트 ${count}장과 개념별 기록을 지울까요? 되돌릴 수 없습니다.`)) return;
    save.notes = []; save.tagStats = {}; persist(); render();
    console.info(`[오답 노트] 기록 지움 ${count}장`);
  }

  // 정산 카드 · 오답 상자의 단추(던전 입력 처리와 따로 받습니다)
  document.addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || dialog?.contains(button)) return;
    if (button.dataset.noteopen) open(findNote(button.dataset.noteopen), button);
    else if ('noteclear' in button.dataset) clearNotes();
  });

  Object.assign(WrongNote, { open, openAfterSettle, pastNotesHtml });
})();
