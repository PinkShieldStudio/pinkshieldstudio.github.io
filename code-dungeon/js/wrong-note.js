// 코딩 던전 · 오답 노트 계산: 한 판 기록 → 약점 분석 → 보여 줄 내용 → md 글 (설계: Claude Doc 「코딩 던전 오답 노트 기능 설계」)
// 화면(DOM)은 만지지 않고, 필요한 데이터는 모두 인자(context)로 받습니다. 팝업 · 내려받기 · 복사는 wrong-note-popup.js
// 이 파일과 wrong-note-popup.js는 전역 이름 WrongNote 하나만 씁니다(다른 파일의 이름과 부딪히지 않게)
const WrongNote = (() => {
  const SITE_URL = 'https://pinkshieldstudio.github.io/';
  const DUNGEON_NAME = { korean: '코딩 던전', english: 'Coding Dungeon', fileSlug: 'coding-dungeon' }; // 팝업 · md 제목 · 파일 이름이 여기서 읽습니다
  const KEEP_NOTES = 5;            // 이 기기에 남기는 노트 수(오래된 것부터 지움)
  const WEAK_SCORE = 0.67;         // 이번 판 개념 평균이 이보다 낮으면 약한 개념(별점 2개 기준과 같음)
  const WEAK_TOTAL_RATE = 0.6;     // 누적 정답률이 이보다 낮으면 이번 판에 괜찮았어도 함께 보여 줌
  const MAX_WEAK = 3;              // 노트에 적는 약한 개념 수

  // 공부할 Study 단원. onSite: 사이트 Study 화면에 그 단원이 지금 있는지. 없으면 링크 대신 문제가 나온 던전 단원으로 보냅니다
  const STUDY_UNITS = {
    A1: { name: '값과 참조', onSite: true }, A2: { name: '컬렉션과 반복', onSite: true }, A3: { name: 'Unity 실행 순서', onSite: true },
    B1: { name: '쪼개기', onSite: true }, B2: { name: '상태로 생각하기', onSite: true }, B3: { name: '가설로 버그 잡기', onSite: true }, C1: { name: '책임 나누기', onSite: true }, C2: { name: '이벤트와 의존 방향', onSite: true }, C3: { name: '인터페이스와 다형성', onSite: true }, C4: { name: '데이터와 로직 나누기', onSite: true }, D1: { name: '플레이 테스트', onSite: true }, D2: { name: '디버그 로그', onSite: true }, D3: { name: '코드 분석', onSite: true }
  };
  // 개념(태그) → Study 단원. 새 단원을 열 때 줄만 더합니다
  const STUDY_LINKS = {
    '값 형식과 참조 형식': 'A1', 'Unity의 struct': 'A1', 'null': 'A1', '매개변수 전달': 'A1', '정수 나눗셈': 'A1',
    '배열과 List': 'A2', 'Dictionary': 'A2', '도는 중에 지우기': 'A2',
    'Awake와 Start': 'A3', '매 프레임 함수': 'A3', '코루틴': 'A3', '파괴 시점': 'A3',
    '가설 세우기': 'B3', '증상 적기': 'B3', '재현 조건': 'B3', '가르는 실험': 'B3', '반씩 좁히기': 'B3',
    '문제 나누기': 'B1', '패턴 찾기': 'B1', '핵심만 남기기': 'B1', '순서 세우기': 'B1', '의사코드': 'B1',
    'enum 상태': 'B2', 'switch 분기': 'B2', '상태 전환': 'B2', '상태 가드': 'B2', '상태 패턴': 'B2',
    '단일 책임': 'C1', '응집도': 'C1', '결합도': 'C1', '거대 클래스': 'C1',
    'event와 Action': 'C2', '옵저버 패턴': 'C2', '의존 방향': 'C2', '구독 해제': 'C2',
    'interface': 'C3', '다형성': 'C3', '전략 패턴': 'C3', '추상 클래스': 'C3',
    'ScriptableObject': 'C4', '표 데이터': 'C4', '하드코딩': 'C4', '데이터 검증': 'C4',
    '재현 절차': 'D1', '테스트 시나리오': 'D1', '경계 상황': 'D1', '확인 목록': 'D1',
    '무엇을 찍을지': 'D2', '조건 로그': 'D2', '로그 단계': 'D2', '상태 변화 로그': 'D2',
    '코드 읽기': 'D3', '리뷰 체크리스트': 'D3', '느린 코드': 'D3', 'EditMode 테스트': 'D3'
  };
  // 문제 형태 8개 → 능력 세 가지. 약한 능력은 함께 권할 단원으로 이어 줍니다
  const ABILITY_OF_KIND = { ox: 'concept', choice: 'concept', blank: 'concept', output: 'trace', order: 'trace', bug: 'judgment', hypo: 'judgment', design: 'judgment' };
  const ABILITY = { concept: { name: '개념 알기' }, trace: { name: '코드 따라 읽기', studyUnit: 'D3' }, judgment: { name: '생각해서 고르기', studyUnit: 'B3' } };
  // 틀린 방식 다섯 가지와 권하는 말
  const MISTAKE = {
    mistaken: { name: '착각', advice: '고른 보기의 설명을 먼저 읽어 보세요.' },
    unknown: { name: '모름(SOS)', advice: '해설과 Study 단원의 「배우는 것」부터 읽어 보세요.' },
    timeout: { name: '시간 부족', advice: '다음 판은 타이머를 끄고 풀어 보세요.' },
    reason: { name: '이유 틀림', advice: '이유 보기 설명을 읽고, 왜 그 줄인지 한 줄로 써 보세요.' },
    repeated: { name: '반복', advice: '같은 개념의 다른 문제를 오답 상자로 다시 풀어 보세요.' }
  };
  const TIER_SHORT = { review: '다시 나타난 몹', mob: '일반 몹', elite: '정예', boss: '보스' };
  // 보기 설명(notes)이 없는 문제에서만 쓰는 「다시 볼 점」 기본 문장
  const REVIEW_POINT = {
    ox: '문장의 어느 낱말 때문에 참과 거짓이 갈리는지 찾아 보세요.', choice: '정답이 아닌 보기가 왜 틀렸는지 한 줄씩 말해 보세요.',
    blank: '빈칸에 들어갈 말이 왜 그것이어야 하는지 말해 보세요.', output: '코드를 한 줄씩 따라가며 변수 값을 적어 보세요.',
    order: '함수마다 언제 불리는지 표로 적어 보세요.', bug: '고른 줄과 정답 줄이 각각 무엇을 하는지 적어 보세요.',
    hypo: '후보마다 확인하는 방법을 하나씩 적어 보세요.', design: '고른 설계가 어떤 변화에 약한지 적어 보세요.'
  };

  const scoreOf = entry => entry.result === 'right' ? 1 : entry.result === 'half' ? 0.5 : 0;
  function mistakeOf(entry) {
    if (entry.result === 'sos') return 'unknown';
    if (entry.result === 'timeout') return 'timeout';
    if (entry.result === 'half') return 'reason';
    if (entry.result === 'wrong') return entry.floorKind === 'review' && entry.boxMisses >= 2 ? 'repeated' : 'mistaken';
    return null;
  }
  // 공부할 단원: 사이트에 없는 단원이면 그 문제가 나온 던전 단원(사이트 Study에 있음)으로 보냅니다
  function studyUnitFor(tag, runUnit) {
    const unitId = STUDY_LINKS[tag];
    return STUDY_UNITS[unitId]?.onSite ? unitId : runUnit;
  }

  // 한글 끝 글자에 받침이 있으면 「이」, 없으면 「가」(예: 개념 알기가 · 코드 따라 읽기가)
  function subjectParticle(word) {
    const code = word.charCodeAt(word.length - 1) - 0xAC00;
    return code >= 0 && code <= 11171 && code % 28 !== 0 ? '이' : '가';
  }

  // 약점 분석: 개념(무엇을) · 형태(어떤 문제에서) · 방식(어떻게 틀렸나)
  function analyze(entries, context) {
    const { tagStats = {}, questionById = {}, units = [], runs = [], runUnit } = context;
    const byTag = {};
    entries.forEach(entry => entry.tags.forEach(tag => {
      const item = byTag[tag] || (byTag[tag] = { tag, total: 0, score: 0, rightCount: 0, halfCount: 0, wrongCount: 0, mistakes: {}, boxMisses: 0, storyQuestionId: null });
      item.total++; item.score += scoreOf(entry);
      if (entry.result === 'right') { item.rightCount++; return; }
      if (entry.result === 'half') item.halfCount++;
      item.wrongCount++;
      const mistake = mistakeOf(entry); item.mistakes[mistake] = (item.mistakes[mistake] || 0) + 1;
      item.boxMisses = Math.max(item.boxMisses, entry.boxMisses || 0);
      if (!item.storyQuestionId && questionById[entry.id]?.story) item.storyQuestionId = entry.id;
    }));
    const totalRate = tag => { const stat = tagStats[tag]; return stat && stat.seen ? stat.right / stat.seen : 1; };
    const weak = Object.values(byTag)
      .filter(item => item.score / item.total < WEAK_SCORE || totalRate(item.tag) < WEAK_TOTAL_RATE)
      .sort((first, second) => second.wrongCount - first.wrongCount || second.boxMisses - first.boxMisses || totalRate(first.tag) - totalRate(second.tag))
      .slice(0, MAX_WEAK)
      .map(item => ({ ...item, totalRate: Math.round(totalRate(item.tag) * 100) / 100, studyUnit: studyUnitFor(item.tag, runUnit) }));
    const strong = Object.values(byTag).filter(item => item.rightCount === item.total).map(item => item.tag);
    // 능력: 형태별 평균이 낮으면 권할 단원(사이트에 있는 단원만)
    const byAbility = {};
    entries.forEach(entry => { const ability = ABILITY_OF_KIND[entry.questionKind]; if (!ability) return; const item = byAbility[ability] || (byAbility[ability] = { total: 0, score: 0 }); item.total++; item.score += scoreOf(entry); });
    const weakAbilities = Object.entries(byAbility).filter(([, item]) => item.score / item.total < WEAK_SCORE).map(([ability]) => ability);
    // 다음 단원: 아직 들어가지 않은 단원, 없으면 이번 단원 다음 단원
    const entered = new Set(runs.map(record => record.unit));
    const unitIndex = units.findIndex(unit => unit.id === runUnit);
    const nextUnit = (units.find(unit => !entered.has(unit.id)) || units[(unitIndex + 1) % units.length] || {}).id || null;
    return { weak, strong, weakAbilities, nextUnit };
  }

  // 정산 때 부릅니다: 개념별 누적을 더하고, 노트 한 장을 만들어 save.notes 맨 앞에 넣습니다(5장까지)
  function recordRun(finishedRun, saveData, context) {
    const entries = finishedRun.log.map(entry => ({ ...entry }));
    entries.forEach(entry => entry.tags.forEach(tag => { const stat = saveData.tagStats[tag] || (saveData.tagStats[tag] = { seen: 0, right: 0 }); stat.seen++; stat.right += scoreOf(entry); }));
    const count = result => entries.filter(entry => entry.result === result).length;
    const missedIds = entries.filter(entry => entry.result !== 'right').map(entry => entry.id);
    const dueDates = missedIds.map(id => saveData.box[id]?.due).filter(Boolean).sort();
    const reviewDue = dueDates.length ? { date: dueDates[0], count: dueDates.filter(date => date === dueDates[0]).length } : null;
    const note = {
      id: Date.now().toString(36), date: context.date, unit: finishedRun.unit, clear: !finishedRun.dead,
      right: count('right'), half: count('half'), wrong: count('wrong'), sos: count('sos'), timeout: count('timeout'),
      total: finishedRun.floors.length, reached: entries.length, entries, reviewDue,
      analysis: analyze(entries, { tagStats: saveData.tagStats, questionById: context.questionById, units: context.units, runs: saveData.runs, runUnit: finishedRun.unit })
    };
    saveData.notes = [note, ...(saveData.notes || [])].slice(0, KEEP_NOTES);
    console.info(`[오답 노트] 노트 ${note.id} 만듦 · ${note.unit} ${note.clear ? '돌파' : '쓰러짐'} · 정답 ${note.right}/${note.total} · 약한 개념 ${note.analysis.weak.map(item => item.tag).join(', ') || '없음'} · 보관 ${saveData.notes.length}장`);
    return note;
  }

  // 답을 글로: 실행 순서는 카드 이름, 버그 찾기는 줄 번호, 가설은 보기 둘, 나머지는 보기 하나
  function answerText(question, answer) {
    if (answer == null) return '';
    if (question.kind === 'order') return answer.join(' → ');
    if (question.kind === 'bug') return `${answer}번 줄`;
    if (question.kind === 'hypo') return answer.map(index => question.choices[index]).join(' / ');
    return question.choices?.[answer] ?? '';
  }
  // 내가 고른 보기의 설명(보기를 섞기 전 번호라 JSON의 notes와 그대로 맞습니다)
  function pickedNoteText(question, picked) {
    if (picked == null) return '';
    if (question.kind === 'bug') return picked !== question.answer ? question.lineNote || '' : '';
    if (!question.notes) return '';
    if (question.kind === 'hypo') return picked.filter(index => !question.answer.includes(index)).map(index => question.notes[index]).join(' ');
    return question.notes[picked] || '';
  }
  const monthText = date => { const [year, month] = String(date || '').split('-'); return year && month ? `${year}년 ${Number(month)}월` : ''; };

  // 팝업과 md가 함께 쓰는 「보여 줄 내용」. context: { questionById, storyById, units, kindNames, rebuildQuestion }
  function buildView(note, context) {
    const unit = context.units.find(item => item.id === note.unit) || { id: note.unit, name: '' };
    const unitTitle = `${unit.id} ${unit.name}`.trim();
    const problems = [];
    note.entries.forEach(entry => {
      if (entry.result === 'right') return;
      const baseQuestion = context.questionById[entry.id]; if (!baseQuestion) return; // 문제가 빠진 예전 기록은 건너뜁니다
      const question = context.rebuildQuestion(baseQuestion, entry.numberMap); // 그 판에 본 숫자로 다시 씁니다(보기 순서는 기본)
      const story = question.story && context.storyById[question.story];
      const mistake = mistakeOf(entry);
      problems.push({
        number: problems.length + 1, id: entry.id, result: entry.result, question: question.q, code: question.code || '',
        tierName: TIER_SHORT[entry.floorKind] || '', kindName: context.kindNames[question.kind] || '', mistakeName: MISTAKE[mistake]?.name || '',
        myAnswer: entry.result === 'sos' ? '' : entry.result === 'timeout' && entry.picked == null ? '시간이 다 됨' : answerText(question, entry.picked),
        correctAnswer: answerText(question, question.answer),
        pickedNote: entry.result === 'sos' ? '' : pickedNoteText(question, entry.picked),
        reasonAnswer: question.reason && (entry.result === 'half' || entry.pickedReason != null) ? question.reason.choices[question.reason.answer] : '',
        pickedReasonNote: question.reason && entry.result === 'half' && entry.pickedReason != null ? question.reason.notes?.[entry.pickedReason] || '' : '',
        explain: question.explain || '',
        reviewPoint: !question.notes && !(question.kind === 'bug' && question.lineNote) ? REVIEW_POINT[question.kind] || '' : '',
        story: story ? { project: story.project, month: monthText(story.date), fit: question.storyFit === 'same' ? '같은 원인' : '비슷한 원인',
          lines: [['증상', story.symptom], ['원인', story.cause], ['발견', story.found], ['해결', story.fix]].filter(([, text]) => text) } : null
      });
    });
    const problemNumberOf = id => problems.find(problem => problem.id === id)?.number;
    const weak = note.analysis.weak.map(item => {
      const studyUnit = context.units.find(unitItem => unitItem.id === item.studyUnit) || STUDY_UNITS[item.studyUnit] && { id: item.studyUnit, ...STUDY_UNITS[item.studyUnit] };
      const storyQuestion = item.storyQuestionId && context.questionById[item.storyQuestionId];
      const story = storyQuestion && context.storyById[storyQuestion.story];
      const onlyByTotal = item.score / item.total >= WEAK_SCORE; // 이번 판은 괜찮았지만 누적 정답률이 낮아 들어온 개념
      const rightText = `${item.total}문제 중 ${item.rightCount}문제 맞음${item.halfCount ? ` · 절반 ${item.halfCount}` : ''}${onlyByTotal ? ` · 누적 정답률 ${Math.round(item.totalRate * 100)}%` : ''}`;
      return { tag: item.tag, rightText, mistakes: Object.entries(item.mistakes).map(([key, number]) => ({ name: MISTAKE[key].name, count: number, advice: MISTAKE[key].advice })),
        studyUnitId: studyUnit?.id || item.studyUnit, studyUnitName: studyUnit?.name || '', studyUrl: `${SITE_URL}#study-${studyUnit?.id || item.studyUnit}`,
        story: story ? { project: story.project, month: monthText(story.date), problemNumber: problemNumberOf(item.storyQuestionId) } : null };
    });
    const abilityTips = note.analysis.weakAbilities.map(key => ABILITY[key]).filter(ability => ability.studyUnit && STUDY_UNITS[ability.studyUnit]?.onSite)
      .map(ability => `${ability.name}${subjectParticle(ability.name)} 약했습니다. ${STUDY_UNITS[ability.studyUnit].name} 단원을 함께 보세요.`);
    const nextUnit = context.units.find(item => item.id === note.analysis.nextUnit);
    const explainNumbers = problems.filter(problem => problem.result === 'wrong' || problem.result === 'half').map(problem => problem.number);
    const todo = [];
    if (explainNumbers.length) todo.push(`위 ${explainNumbers.join('·')}번 문제를 코드 없이 내 말로 설명해 보기`);
    if (note.reviewDue) todo.push(`오답 상자: ${note.reviewDue.count}문제가 ${note.reviewDue.date}에 다시 나타납니다`);
    if (weak.length) todo.push(`다음 판 추천: ${unit.id} 한 번 더${nextUnit && nextUnit.id !== unit.id ? `, 그다음 ${nextUnit.id} ${nextUnit.name}` : ''}`);
    else if (nextUnit) todo.push(`다음 판 추천: ${nextUnit.id} ${nextUnit.name}`);
    const parts = [note.date, note.clear ? '돌파' : '쓰러짐', `${note.total}층 중 정답 ${note.right}`];
    if (note.half) parts.push(`절반 ${note.half}`); if (note.wrong) parts.push(`틀림 ${note.wrong}`); if (note.sos) parts.push(`SOS ${note.sos}`); if (note.timeout) parts.push(`시간 초과 ${note.timeout}`);
    if (note.reached < note.total) parts.push(`도착하지 못한 층 ${note.total - note.reached}`);
    return { title: `${DUNGEON_NAME.korean} 오답 노트 · ${unitTitle}`, shortTitle: `오답 노트 · ${unitTitle}`, headline: parts.join(' · '),
      weak, strong: note.analysis.strong, nextUnit: nextUnit ? `${nextUnit.id} ${nextUnit.name}` : '', abilityTips, problems, todo,
      fileName: `${DUNGEON_NAME.fileSlug}_${note.unit}_${note.date}.md` };
  }

  // md 글: 다음에 혼자 공부할 때 이 파일 하나면 되게 문제 글과 코드까지 담습니다. 코드는 ~~~ 울타리(백틱이 있어도 안 깨지게)
  function buildMarkdown(view) {
    const lines = [`# ${view.title}`, '', view.headline, ''];
    if (view.weak.length) {
      lines.push('## 이번 판에서 약했던 개념', '');
      view.weak.forEach((item, index) => {
        lines.push(`${index + 1}. **${item.tag}** — ${item.rightText}${item.mistakes.map(mistake => ` · ${mistake.name} ${mistake.count}`).join('')}`);
        lines.push(`   - 공부할 곳: PinkShield Study › ${item.studyUnitId} ${item.studyUnitName}`, `     ${item.studyUrl}`);
        if (item.story) lines.push(`   - 실제 버그: 「${item.story.project}」 ${item.story.month}${item.story.problemNumber ? ` (아래 ${item.story.problemNumber}번 문제)` : ''}`);
      });
      view.abilityTips.forEach(tip => lines.push(`- ${tip}`));
      lines.push('');
    } else {
      lines.push('## 틀린 문제 없음', '');
      if (view.strong.length) lines.push(`잘한 개념: ${view.strong.join(', ')}`, '');
    }
    if (view.problems.length) {
      lines.push('## 틀린 문제', '');
      view.problems.forEach(problem => {
        lines.push(`### ${problem.number}. ${problem.question} (${[problem.tierName, problem.kindName, problem.mistakeName].filter(Boolean).join(' · ')})`, '');
        if (problem.code) lines.push('~~~csharp', problem.code, '~~~', '');
        if (problem.myAnswer) lines.push(`- 내 답: ${problem.myAnswer}`);
        lines.push(`- 정답: ${problem.correctAnswer}`);
        if (problem.reasonAnswer) lines.push(`- 이유: ${problem.reasonAnswer}`);
        if (problem.pickedReasonNote) lines.push(`- 내가 고른 이유: ${problem.pickedReasonNote}`);
        if (problem.pickedNote) lines.push(`- 내가 고른 보기: ${problem.pickedNote}`);
        if (problem.explain) lines.push(`- 해설: ${problem.explain}`);
        if (problem.reviewPoint) lines.push(`- 다시 볼 점: ${problem.reviewPoint}`);
        if (problem.story) {
          lines.push(`- PinkShield 버그 기록 (${problem.story.fit}) · ${problem.story.project}${problem.story.month ? ' · ' + problem.story.month : ''}`);
          problem.story.lines.forEach(([label, text]) => lines.push(`  - ${label}: ${text}`));
        }
        lines.push('');
      });
    }
    if (view.todo.length) { lines.push('## 다음에 할 것', ''); view.todo.forEach(item => lines.push(`- [ ] ${item}`)); lines.push(''); }
    lines.push('---', `${DUNGEON_NAME.korean} · PinkShield Study · ${SITE_URL}code-dungeon/`, '문제는 AI가 쓴 검토 전 초안입니다. 이 노트는 이 기기에서만 만들어졌습니다.', '');
    return lines.join('\n');
  }

  return { DUNGEON_NAME, KEEP_NOTES, STUDY_UNITS, STUDY_LINKS, recordRun, analyze, buildView, buildMarkdown };
})();
