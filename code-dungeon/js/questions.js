// 코딩 던전 · 문제 불러오기 · 오답 상자 일정 · 판마다 보기 섞기와 숫자 변형
// ---------- 문제 불러오기 ----------
async function loadQuestions() {
  await Promise.all(UNITS.map(async u => {
    try { const r = await fetch('questions/' + u.id + '.json'); const list = await r.json(); list.forEach(q => { q.unit = u.id; Q[q.id] = q; }); } catch {}
  }), (async () => {
    try { const response = await fetch('questions/stories.json'); const storyList = await response.json(); storyList.forEach(storyItem => { STORIES[storyItem.id] = storyItem; }); } catch {}
  })());
  loaded = true;
}

// ---------- 오답 상자 ----------
const dueList = () => Object.entries(save.box).filter(([id, b]) => Q[id] && b.due <= today()).sort((a, b) => a[1].due < b[1].due ? -1 : 1).map(([id]) => id);
function boxMark(id, correct, wasReview) {
  const b = save.box[id];
  if (!correct) { save.box[id] = { due: addDays(GAP[0]), streak: 0, miss: (b?.miss || 0) + 1 }; return; }
  if (!wasReview || !b) return;
  const s = b.streak + 1;
  if (s >= 3) delete save.box[id];
  else save.box[id] = { ...b, streak: s, due: addDays(GAP[s]) };
}

// ---------- 문제 변형: 답을 외워서 풀지 못하게, 판마다 보기 순서를 섞고 숫자 문제는 값을 새로 뽑습니다 ----------
// 「문제 보기」 화면과 오답 상자 목록은 JSON의 기본값(Q)을 그대로 보여 주고, 한 판 안에서는 run.runQuestions의 사본만 씁니다
const randomInteger = (minimum, maximum) => minimum + Math.floor(Math.random() * (maximum - minimum + 1));
const randomFrom = list => list[Math.floor(Math.random() * list.length)];
function distinctIntegers(count, minimum, maximum) {
  const picked = [];
  while (picked.length < count) { const value = randomInteger(minimum, maximum); if (!picked.includes(value)) picked.push(value); }
  return picked;
}
// 숫자 뒤 조사를 읽는 소리에 맞춥니다(끝자리 0·1·3·6·7·8은 받침이 있음, 1·7·8은 ㄹ 받침이라 「로」)
function particleAfterNumber(numberText, particle) {
  const lastDigit = numberText[numberText.length - 1], hasFinalSound = '013678'.includes(lastDigit);
  if (particle === '으로' || particle === '로') return hasFinalSound && !'178'.includes(lastDigit) ? '으로' : '로';
  const pairs = { 을: ['을', '를'], 를: ['을', '를'], 이: ['이', '가'], 가: ['이', '가'], 은: ['은', '는'], 는: ['은', '는'] };
  return pairs[particle][hasFinalSound ? 0 : 1];
}
// 글 속 숫자 덩어리(예: 10, -30의 30, 52.5)를 통째로 찾아, 표에 있는 기본 숫자만 새 값으로 바꿉니다. 0.75처럼 표에 없는 숫자는 그대로 둡니다
const replaceNumbers = (text, numberMap) => String(text).replace(/(\d+(?:\.\d+)?)(으로|로|을|를|이|가|은|는)?/g, (wholeText, numberText, particle) => {
  if (!Object.prototype.hasOwnProperty.call(numberMap, numberText)) return wholeText;
  const newNumberText = String(numberMap[numberText]);
  return newNumberText + (particle ? particleAfterNumber(newNumberText, particle) : '');
});
// 숫자 문제 7개: 기본 숫자 → 이번 판 숫자 표. 정답과 오답 보기(흔한 실수에서 나온 값)는 아래 계산식에서 나옵니다
const NUMBER_VARIANTS = {
  // struct 대입: 원본은 처음 값 그대로(정답), 복사본에 넣은 값(class로 착각한 실수)
  'A1-e1': () => { const [startHp, changedHp] = distinctIntegers(2, 3, 40); return { numberMap: { 10: startHp, 5: changedHp } }; },
  // class 대입: 같은 객체라 바꾼 값(정답), 처음 값(struct로 착각한 실수)
  'A1-e2': () => { const [startHp, changedHp] = distinctIntegers(2, 3, 40); return { numberMap: { 10: startHp, 5: changedHp } }; },
  // struct 매개변수: 원본은 그대로(정답), 처음 값 + 회복량(참조로 넘어간다고 착각한 실수)
  'A1-e3': () => { const startHp = randomInteger(5, 40), healAmount = randomInteger(2, 15); return { numberMap: { 10: startHp, 5: healAmount, 15: startHp + healAmount } }; },
  // 정수 나눗셈: 넷째 값은 -각도 한 번 더(정답), 의도한 -2배, 0.75로 나눈 -1.75배
  'A1-e4': () => { const angleStep = randomFrom([10, 15, 20, 25, 35, 40, 45]); return { numberMap: { 30: angleStep, 60: angleStep * 2, '52.5': angleStep * 1.75 } }; },
  // 도는 중에 지우기: 짝수 둘 + 홀수 하나. 둘째 짝수를 건너뜀(정답), 홀수만(의도), 그대로(안 지워짐)
  'A2-e1': () => { const [firstEven, secondEven] = distinctIntegers(2, 1, 10).map(half => half * 2), oddNumber = randomInteger(0, 9) * 2 + 1;
    return { numberMap: { 2: firstEven, 4: secondEven, 5: oddNumber }, codeScope: /\{[^}]*\}/ }; }, // 코드에서는 목록 초기값만 바꿉니다(% 2는 그대로)
  // Dictionary 대입: 개수 1, 나중 값(정답), 처음 값(덮어쓰지 않는다고 착각한 실수)
  'A2-e2': () => { const [firstHealth, secondHealth] = distinctIntegers(2, 1, 20).map(step => step * 5); return { numberMap: { 10: firstHealth, 20: secondHealth } }; },
  // 배열 대입: 같은 배열이라 바꾼 값(정답), 처음 값(복사된다고 착각한 실수)
  'A2-e3': () => { const [firstScore, secondScore, thirdScore, changedScore] = distinctIntegers(4, 1, 20); return { numberMap: { 1: firstScore, 2: secondScore, 3: thirdScore, 9: changedScore } }; }
};
// 보기 순서를 섞고, 정답 번호와 보기별 설명도 같은 순서로 옮깁니다. 여러 정답(가설)은 기본 순서를 지켜 해설의 「첫째·둘째 후보」와 맞춥니다
function reorderChoices(part) {
  const newOrder = shuffle(part.choices.map((choice, index) => index)); // newOrder[새 자리] = 기본 번호
  const positionOf = baseIndex => newOrder.indexOf(baseIndex);
  return { ...part, choices: newOrder.map(baseIndex => part.choices[baseIndex]), notes: part.notes && newOrder.map(baseIndex => part.notes[baseIndex]),
    answer: Array.isArray(part.answer) ? part.answer.map(positionOf) : positionOf(part.answer), choiceOrder: newOrder };
}
// 실행 순서 카드: 섞은 결과가 정답 순서와 같으면 다시 섞습니다
function shuffledCards(items) {
  if (items.length < 2) return [...items];
  let cards = shuffle(items);
  while (cards.join('|') === items.join('|')) cards = shuffle(items);
  return cards;
}
// 문제에 숫자 변형 값을 넣은 사본(보기 순서는 기본 그대로). 오답 노트가 그 판에 본 숫자로 문제를 다시 쓸 때도 씁니다
function questionWithNumbers(baseQuestion, numberMap, codeScope) {
  if (!numberMap || !baseQuestion.choices) return baseQuestion;
  if (codeScope === undefined) codeScope = NUMBER_VARIANTS[baseQuestion.id]?.().codeScope; // 코드에서 숫자를 바꾸는 범위는 문제마다 같습니다
  return { ...baseQuestion,
    code: codeScope ? baseQuestion.code.replace(codeScope, codePart => replaceNumbers(codePart, numberMap)) : replaceNumbers(baseQuestion.code, numberMap),
    choices: baseQuestion.choices.map(choice => replaceNumbers(choice, numberMap)),
    notes: baseQuestion.notes && baseQuestion.notes.map(note => replaceNumbers(note, numberMap)),
    explain: baseQuestion.explain && replaceNumbers(baseQuestion.explain, numberMap),
    numberMap };
}
// 이번 판에 나올 문제 사본을 만듭니다(Q는 바꾸지 않습니다)
function makeRunQuestion(baseQuestion) {
  let question = { ...baseQuestion };
  const numberVariant = NUMBER_VARIANTS[question.id];
  if (numberVariant && question.choices) {
    const { numberMap, codeScope } = numberVariant();
    const changed = questionWithNumbers(question, numberMap, codeScope || null);
    if (new Set(changed.choices).size === changed.choices.length) question = changed; // 보기가 겹치면 이번 판은 기본값으로 둡니다
  }
  if (question.kind === 'order') question.cards = shuffledCards(question.items);
  else if (question.choices && question.kind !== 'ox') question = reorderChoices(question); // OX는 O/X 순서 그대로
  if (question.reason) question.reason = reorderChoices(question.reason);
  return question;
}

