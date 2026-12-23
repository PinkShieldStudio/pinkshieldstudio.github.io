// 코딩 던전 · 단원 목록 · 층과 문제 종류 이름 · 공용 도구 함수(esc, shuffle, 날짜)
const UNITS = [
  { id: 'A1', part: 'A. C# 기초', name: '값과 참조', boss: '복사본의 그림자' },
  { id: 'A2', part: 'A. C# 기초', name: '컬렉션과 반복', boss: '목록을 갉는 벌레' },
  { id: 'A3', part: 'A. C# 기초', name: 'Unity 실행 순서', boss: '늦게 쓰러지는 기사' },
  { id: 'B1', part: 'B. 프로그래밍적 사고', name: '쪼개기', boss: '뭉친 덩어리' },
  { id: 'B2', part: 'B. 프로그래밍적 사고', name: '상태로 생각하기', boss: '멈추지 않는 기계' },
  { id: 'B3', part: 'B. 프로그래밍적 사고', name: '가설로 버그 잡기', boss: '말없는 오류' },
  { id: 'D3', part: 'D. 버그를 내가 찾는 힘', name: '코드 분석', boss: '느려지는 거인' }
];
const TIER = { review: '다시 나타난 몹 · 오답 복습', mob: '일반 몹 · 개념', elite: '정예 · 코드 추적', boss: '보스 · 사고' };
const KIND = { ox: 'OX', choice: '4지선다', blank: '빈칸', output: '출력 예측', order: '실행 순서', bug: '버그 찾기', design: '설계 고르기', hypo: '가설 세우기' };
const GAP = [1, 3, 7]; // 오답 상자: 틀리면 1일 뒤, 맞히면 3일 뒤, 7일 뒤, 세 번 이어서 맞히면 졸업
const MOB_SEC = 20;
const Q = {}; let loaded = false;
const STORIES = {}; // 내가 만난 버그 이야기 (questions/stories.json)
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
if (window.claude?.use) $('nav [data-go="list"]').hidden = false; // 공개 사이트에서는 「문제 보기」를 숨깁니다
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const md = s => esc(s); // 문제 글은 그대로 보여 줍니다
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const addDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);

