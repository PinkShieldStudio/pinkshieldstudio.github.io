// 코딩 던전 · 저장: 이 기기(localStorage)와, 아티팩트에서는 계정 db
// ---------- 저장: 계정(db)이 있으면 계정에, 없으면 이 기기에 ----------
const KEY = 'codeDungeon.v1';
// 저장 모양의 기본값. 예전 기록(오답 노트 칸이 없는 save)도 여기서 빈 칸을 채워 깨지지 않게 합니다. save.v는 1 그대로
// notes: 최근 오답 노트 5장 · tagStats: 개념별 { seen: 본 횟수, right: 맞힌 횟수(절반은 0.5) }
const emptySave = () => ({ v: 1, updatedAt: 0, stars: {}, box: {}, runs: [], notes: [], tagStats: {}, settings: { timer: false, reduceMotion: null } });
const withSaveDefaults = stored => { const filled = Object.assign(emptySave(), stored); if (!Array.isArray(filled.notes)) filled.notes = []; if (!filled.tagStats || typeof filled.tagStats !== 'object') filled.tagStats = {}; return filled; };
let save = emptySave();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) save = withSaveDefaults(s); } catch {}
let dbRef = null, writing = false, again = false;
function persist() {
  save.updatedAt = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
  if (dbRef) push();
}
async function push() {
  if (writing) { again = true; return; }
  writing = true;
  try { await dbRef.set(JSON.parse(JSON.stringify(save))); } catch {}
  writing = false;
  if (again) { again = false; push(); }
}
(async () => {
  try {
    if (!window.claude?.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    const ref = db.doc('data/users/' + id + '/codedungeon');
    const snap = await ref.get();
    dbRef = ref;
    const saveNote = $('#saveNote'); if (saveNote) saveNote.textContent = '기록은 이 계정에 저장되고, 저장할 수 없을 때는 이 기기에만 남습니다.'; // 계정 저장이 될 때만(공개 사이트에서는 기기 저장)
    if (snap.exists) {
      const remote = snap.data();
      if (remote && remote.v === 1 && (remote.updatedAt || 0) > (save.updatedAt || 0)) {
        save = withSaveDefaults(JSON.parse(JSON.stringify(remote)));
        try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
        if (!run) render();
      } else if ((save.updatedAt || 0) > (remote?.updatedAt || 0)) push();
    } else if (!snap.metadata?.fromCache && save.updatedAt) push();
  } catch {}
})();

