/* PinkShield Studio 영어판 (i18n/en.js)
 * index.html의 한국어는 그대로 두고, 영어로 볼 때만 글을 바꿔 끼웁니다. 한국어로 돌아가면 원래 글을 되돌립니다.
 * 말투 규칙: site-i18n/translation-style.md (1인칭 I, 과장 없이, 단계 설명은 조건만(상태 낱말 없이), 와우 이름은 영어판 원래 이름)
 * 언어 고르기: 방문자가 직접 고른 언어(localStorage ps-lang) → 없으면 브라우저 언어 · 시간대로 한국 방문자는 한국어, 나머지는 영어
 * 현황(STATUS) 영어: 자동 반영이 쓰는 STATUS.en 짝을 먼저, 없으면 STATUS_EN 짝을 씁니다. 둘 다 없는 새 문장은 한국어로 보입니다
 * index.html 본문 스크립트 다음에 불러옵니다 (GAME · WORD · POSTS · drawGame · drawPosts를 씁니다)
 */
{
const KEY = 'ps-lang', root = document.documentElement;

/* ---------- 고정 글: [선택자, 영어 HTML] ---------- */
const TEXT = [
  ['.skip', 'Skip to content'],
  ['.bar nav a[href="#studio"]', 'About'],
  ['.bar nav a[href="#goodnible"]', 'Projects'],
  ['.bar nav a[href="#club"]', 'PinkShield Devlog'],
  ['.hero h1', '<span>I make games,</span> <span>and share how I make them</span>'],
  ['.hero .say > p', 'PinkShield Studio is a new one-person game studio. Right now I’m working with AI on Goodnible, a game where a party joins forces to take down bosses.'],
  ['.hero .btn', 'See how far Goodnible has come'],
  ['.origin > h2', 'How PinkShield Started'],
  ['.origin > p:nth-of-type(1)', 'Hi, I’m PinkShield.'],
  ['.origin > p:nth-of-type(2)', 'In a World of Warcraft (WoW) dungeon, the fun is the whole party pulling together to bring the boss down. I’m turning that into a game that players who know WoW can pick up and enjoy. That game is Goodnible.'],
  ['.origin > p:nth-of-type(3)', 'PinkShield is the name of my YouTube channel and of my pink-haired Gnome Warrior on WoW Classic Hardcore, where a character who dies is gone for good. Every time the character died, I started over from level 1, and I streamed that run with my viewers. The name became a second identity for me.'],
  // Koohoo 쌤 이름: 빼 달라고 하시면 "Then my instructor, Koohoo, told me" → "Then my instructor told me" (index.html 같은 문단도)
  ['.origin > p:nth-of-type(4)', 'In middle school, I wanted to be a game developer. In late April 2026, I picked that up again by joining a game development academy. At first I split my time between WoW streams and development. Then my instructor, Koohoo, told me to “give it one real month,” and from November I focused only on development. Since then I’ve been making games with AI, and I finished the course on December 15.'],
  ['.origin > p:nth-of-type(5)', 'It took about 20 years to come back to a dream I had set aside. PinkShield Studio is where I keep going with it.'],
  ['.origin > p:nth-of-type(6)', 'I hope the games I make carry the love and grace of Jesus.'],
  ['.journey summary', 'A pink-haired Gnome Warrior’s Hardcore run'],
  ['.journey .log', `
        <li><time>2019</time>First played WoW Classic.</li>
        <li><time>2023</time>First try at Hardcore. Quit before level 30.</li>
        <li><time>Late August 2024</time>Saw a video saying the new expansion was getting good reviews, came back to WoW, and made a pink-haired Gnome Warrior. Retail WoW plays very differently from Classic, so I moved to the Classic Hardcore realms I knew.</li>
        <li><time>Level 5</time>First death. Inside a cave. Then a Defias Pillager’s Fireball in Westfall. More restarts followed.</li>
        <li><time>Level 57</time>Killed by Archmage Allistarj, a quest mob that’s hard to survive unless you know what’s coming.</li>
        <li><time>Level 60 (max level)</time>Died twice at max level after first reaching it, once in a raid after stepping out of the healer’s line of sight. The current PinkShield has stayed alive since.</li>
      `],
  ['[data-view=studio] .sec:nth-of-type(2) > h2', 'Goodnible'],
  ['[data-view=studio] .sec:nth-of-type(2) .more', 'See full development progress'],
  ['[data-view=studio] .sec:nth-of-type(3) > h2', 'PinkShield Devlog'],
  ['[data-view=studio] .sec:nth-of-type(3) > p', 'Problems I ran into while making games with AI, plus the rules and templates I made to fix them. No sign-up. Read them, copy them, and use them right away.'],
  ['[data-view=studio] .sec:nth-of-type(3) > .more', 'See all posts and the toolkit'],
  ['[data-view=studio] .sec:nth-of-type(4) > h2', 'What is PinkShield Studio?'],
  ['[data-view=studio] .sec:nth-of-type(4) .two > p:nth-child(1)', '“PinkShield Studio” is the name of the game company I plan to found. It isn’t registered yet. I design, play, and fix things on my own. I decide what to build and how it’s designed. AI handles the implementation.'],
  ['[data-view=studio] .sec:nth-of-type(4) .two > p:nth-child(2)', 'The Warrior in Goodnible also uses “Pink Shield,” a skill that briefly blocks all damage.<br><a class="more" href="https://pinkshield.github.io/portfolio/">See my earlier games in my portfolio ↗</a>'],
  ['[data-view=goodnible] h1', 'Goodnible <span class="muted" style="font-weight:800">구드니블</span>'],
  ['[data-view=goodnible] .page > h2', 'Six milestones to launch'],
  ['[data-view=goodnible] .page > h2 + .muted', 'Each milestone is defined by what a player can do once it’s done. I keep fixing finished milestones as I play.'],
  ['[data-view=goodnible] .two:last-child > div:nth-child(1) h2', 'Recently done'],
  ['[data-view=goodnible] .two:last-child > div:nth-child(2) h2', 'Still to do'],
  ['[data-view=club] h1', 'PinkShield Devlog'],
  ['[data-view=club] .lede', 'What happened as I designed and AI built, and the templates I made along the way. If you make games with AI, you can read and use all of it with no sign-up. Every number in the posts was checked against my work logs.'],
  ['.faq', `
    <h2>Before you read</h2>
    <p>People often ask me the same questions about making games with AI. Here is how I work.</p>
    <dl>
      <dt>Did AI make the game?</dt><dd>I decide what to build, and I set the structure and the rules. Before I decide, I ask AI for advice. AI writes the code. That’s why every post splits what I did from what AI did.</dd>
      <dt>Why work this way?</dt><dd>I’m a one-person studio. I hand implementation time to AI and spend my own time on design and playtesting.</dd>
      <dt>Can you trust code AI wrote?</dt><dd>Not as-is. I find the bugs AI misses by playing the game, reading debug logs, and analyzing the code. Passing tests doesn’t mean a feature is done.</dd>
      <dt>Then doesn’t your skill as a developer stop growing?</dt><dd>To judge AI’s code, I have to understand it. So I study programming basics and computational thinking on my own, and I keep a record of it on this site.</dd>
    </dl>`],
  ['#kit', 'Toolkit'],
  ['[data-view=study] .lede', 'This is where I study so I can read and judge the code AI writes. Unit by unit, I record what I learn, from coding basics to design and bug hunting.'],
  ['[data-view=study] .dungeon', '<h2><a href="code-dungeon/">Code Dungeon</a></h2><p>A quiz dungeon for learning C# and Unity basics, 10 minutes a day. It is in Korean only for now.</p>'],
  ['[data-view=study] .units', `
    <section class="unit"><h2>A. C# basics</h2><ul>
      <li><div class="u-head"><h3>Values and references</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn how a struct and a class are copied differently on assignment, and what null is.</dd><dt>What I try</dt><dd>I make health as a struct and as a class, assign each one, then predict the result before I check it.</dd><dt>In my projects</dt><dd>This connects to why <code>transform.position.x = 5;</code> is an error in Unity.</dd></dl></li>
      <li><div class="u-head"><h3>Collections and loops</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn how arrays, List, and Dictionary differ, and what goes wrong when an item is removed from a list in the middle of a loop over it.</dd><dt>What I try</dt><dd>I build a manager that safely removes defeated enemies from a list.</dd><dt>In my projects</dt><dd>This connects to managing the list of monsters in Goodnible.</dd></dl></li>
      <li><div class="u-head"><h3>Unity execution order</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn the order in which Awake, OnEnable, Start, Update, FixedUpdate, and LateUpdate are called, and when coroutines and objects go away.</dd><dt>What I try</dt><dd>I log the order, put it in a table, and stop a coroutine at the right time.</dd><dt>In my projects</dt><dd>This connects to the bug in Watch Your Back where a defeated enemy kept attacking.</dd></dl></li>
    </ul></section>
    <section class="unit"><h2>B. Computational thinking</h2><ul>
      <li><div class="u-head"><h3>Breaking problems down</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn to break a big problem into small ones, find similar shapes, keep only the core, and put the steps in order. These four are called computational thinking.</dd><dt>What I try</dt><dd>Before writing code, I write one feature as 10 lines of pseudocode (plain-language steps written in order, like code).</dd><dt>In my projects</dt><dd>This connects to redesigning the chest flow in Goodnible.</dd></dl></li>
      <li><div class="u-head"><h3>Thinking in states</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I build a state machine (a structure that is in only one state at a time) with enum and switch, and I learn the State pattern.</dd><dt>What I try</dt><dd>I build an enemy AI with four states: idle, chase, attack, and defeated. In the defeated state, it does nothing.</dd><dt>In my projects</dt><dd>I look at the defeated-enemy bug from the Unity execution order unit again, this time from the state side.</dd></dl></li>
      <li><div class="u-head"><h3>Hunting bugs with hypotheses</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn to find bugs in order (observe, hypothesize, verify) and to narrow down a suspect section by cutting it in half.</dd><dt>What I try</dt><dd>I find three bugs planted on purpose, using the “Log for bugs that took over 30 minutes” template.</dd><dt>In my projects</dt><dd>I use that template from the PinkShield Devlog toolkit myself.</dd></dl></li>
    </ul></section>
    <section class="unit"><h2>C. Design basics</h2><ul>
      <li><div class="u-head"><h3>Splitting responsibilities</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn the single responsibility principle (SRP: a class should have one reason to change), cohesion and coupling, and giant classes.</dd><dt>What I try</dt><dd>I draw how to split a 400-line example class before I write any code.</dd><dt>In my projects</dt><dd>This connects to the 1,044-line CardRevealer case in PinkShield Devlog.</dd></dl></li>
      <li><div class="u-head"><h3>Events and dependency direction</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn C# event and Action, the Observer pattern (one side announces what happened, and whoever cares listens), and who needs to know about whom.</dd><dt>What I try</dt><dd>When health reaches 0, I make the UI, sound, and score each react on their own. The health code knows nothing about those three.</dd><dt>In my projects</dt><dd>This connects to the co-op bonus notice in Goodnible.</dd></dl></li>
      <li><div class="u-head"><h3>Interfaces and polymorphism</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn interface and the Strategy pattern (a structure for swapping in different ways to do the same job).</dd><dt>What I try</dt><dd>I make each monster react to mud in its own way.</dd><dt>In my projects</dt><dd>This connects to the rule in Goodnible that each monster reacts to mud differently.</dd></dl></li>
      <li><div class="u-head"><h3>Separating data from logic</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn ScriptableObject (a Unity asset that holds data) and how to read values from a table.</dd><dt>What I try</dt><dd>I move weapon stats into a ScriptableObject and tune the balance without changing code.</dd><dt>In my projects</dt><dd>This connects to the chest and weather values in Goodnible.</dd></dl></li>
    </ul></section>
    <section class="unit"><h2>D. Finding bugs myself</h2><ul>
      <li><div class="u-head"><h3>Playtesting</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn repro steps (the steps that make a bug happen again), test scenarios, and edge cases (what happens at the extremes, like when a value is 0 or at its largest).</dd><dt>What I try</dt><dd>For one feature AI built, I write five “this will probably break it” scenarios and play them myself.</dd><dt>In my projects</dt><dd>This connects to the Day 3 boss scene in the Goodnible demo.</dd></dl></li>
      <li><div class="u-head"><h3>Debug logs</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn what to log, logs that fire only when a condition is met, log levels (info, warning, error), and how to log only when state changes.</dd><dt>What I try</dt><dd>I design state-change logs for an enemy AI and find the cause of a bug from the logs alone.</dd><dt>In my projects</dt><dd>This connects to the bug where the tutorial repeated without end.</dd></dl></li>
      <li><div class="u-head"><h3>Code analysis</h3><span class="todo">Coming soon</span></div><dl><dt>What I learn</dt><dd>I learn code reading, a review checklist, a feel for spotting slow code (a loop inside a loop, Find every frame), and EditMode tests (automated tests that run without playing).</dd><dt>What I try</dt><dd>I judge one piece of AI-written code with the checklist and write three tests.</dd><dt>In my projects</dt><dd>This connects to the four incidents I found in 19 commits AI pushed overnight.</dd></dl></li>
    </ul></section>
  `],
  ['#kit + .muted', 'Templates I made after running into problems while making games. Copy them and use them as-is.'],
  ['.tool:nth-of-type(1) h2', 'A rule that stops giant classes'],
  ['.tool:nth-of-type(1) > p', 'Keeps one class from growing as it takes on many jobs. Paste this into your project’s <code>CLAUDE.md</code>, the rules file Claude Code reads every time it works. <a href="#post">The case behind this rule</a>'],
  ['.tool:nth-of-type(1) pre', `## Code design rules
- New features go in new classes by default. To add to an existing class, give a reason.
- 300 lines is a checkpoint. Past it, check whether the new code is that class's job,
  and if other work is mixed in, ask whether to split it first.
- Past 400 lines, ask about splitting even if it is the class's job.
- If there's more than one piece of feedback, commit each feature separately.`],
  ['.tool:nth-of-type(2) h2', 'Asking AI to build a feature'],
  ['.tool:nth-of-type(2) > p', 'Instead of giving the AI a role, write down the structure to build and when it counts as done.'],
  ['.tool:nth-of-type(2) pre', `[What]        One line on what to build
[Structure]   Patterns to use and class boundaries
[Data]        Where values are read from
[Constraints] What not to do
[Decisions]   Rules I've already set (don't change them)
[Check]       How to confirm it's done

Before implementing, first suggest which class each feature should go in.`],
  ['.tool:nth-of-type(3) h2', 'Log for bugs that took over 30 minutes'],
  ['.tool:nth-of-type(3) > p', 'Write down one hypothesis of your own before asking the AI.'],
  ['.tool:nth-of-type(3) pre', `Problem:          Observed facts only
My hypothesis:    One, before asking the AI
Other hypotheses: At least one
Testing:          What you did to rule out each one
Cause:            The hypothesis left standing
Fix:              What you changed
Result:           Before/after numbers under the same conditions`],
  ['.post > h1', 'AI grew one class to 1,044 lines'],
  ['.post .meta', 'Case study · Slime Card Shop VR · Claude Code, Unity 6<br>Numbers checked Dec 16, 2026'],
  ['.post .answer', 'When I handed a feature to AI and only said “what,” the code piled up in the file that already had every reference it needed. Also say “first suggest which class each part goes in.”'],
  ['.post > h2:nth-of-type(1)', 'What happened'],
  ['.post > h2:nth-of-type(1) + p', '<code>CardRevealer</code>, which opens a card pack and reveals the cards one at a time, was 181 lines on day one. The next day I bundled four pieces of feedback from a demo and handed them over at once. That single commit took the file from 261 to 894 lines, and a day later it reached 1,044.'],
  ['.post > .chart + p', 'My two earlier games had classes with the same shape: <code>EnemyStateManager</code>, which moves enemies, and <code>FishStateManager</code>, which moves fish. After seeing the same shape a third time, I asked Claude Code (an AI coding tool) to analyze what the three files had in common.'],
  ['.post > h2:nth-of-type(2)', 'Why it happened'],
  ['.post > h2:nth-of-type(2) + p', 'All three classes did different kinds of work in one place. <code>CardRevealer</code> held the flow, input, effects, the card deck, and the results screen.'],
  ['.post > h2:nth-of-type(2) + p + ul', `
      <li>In the three cases I saw, AI solved each request with the smallest change. The smallest change is adding a method to the file that already has every reference it needs.</li>
      <li>If you don’t ask where code should go, nobody decides.</li>
      <li>The more feedback you hand over at once, the more piles into one file.</li>
    `],
  ['.post > h2:nth-of-type(2) + p + ul + p', 'Each request’s result was correct. The problem was correct answers piling up in the same place. I noticed the shape first, but I only understood why after reading the analysis.'],
  ['.post > h2:nth-of-type(3)', 'What I decided'],
  ['.post > h2:nth-of-type(3) + ul', `
      <li>How to split: I grouped code that changes for the same reason. Feedback about effects should touch only the effects code, and feedback about the results screen only the results-screen code. It’s the same test as the Single Responsibility Principle (SRP): a class should have one reason to change.</li>
      <li>The shape after splitting: <code>CardRevealer</code> kept only the flow. Input, effects, the card deck, and the results screen came out one at a time.</li>
      <li>Why 300 and 400 lines mean “ask,” not “split”: Line count alone can’t tell me whether jobs are mixed. So I use it only as a signal for when to look, and I decide whether to split.</li>
    `],
  ['.post > h2:nth-of-type(4)', 'What I changed'],
  ['.post > h2:nth-of-type(4) + p', 'I wrote thresholds into <code>CLAUDE.md</code>, the rules file the AI reads every time it works. Here’s what I use now.'],
  ['.post > h2:nth-of-type(4) + p + .scroll', `<table>
      <thead><tr><th>When</th><th>What the AI does</th></tr></thead>
      <tbody>
        <tr><td>New feature</td><td>Builds it in a new class. To add to an existing class, it gives a reason.</td></tr>
        <tr><td>Over 300 lines</td><td>Checks whether the new code is that class’s job. If it’s something else, asks whether to split.</td></tr>
        <tr><td>Over 400 lines</td><td>Asks whether to split, even if it’s the class’s job.</td></tr>
      </tbody></table>`],
  ['.post > h2:nth-of-type(4) + p + .scroll + p', 'Then I pulled them out one at a time, following the test in “What I decided.”'],
  ['.post > h2:nth-of-type(5)', 'Results'],
  ['.post > h2:nth-of-type(5) + .scroll', `<table>
      <thead><tr><th>Part</th><th>Before splitting (Nov 18)</th><th>After splitting</th></tr></thead>
      <tbody>
        <tr><td>CardRevealer</td><td>Flow + input + effects + card deck + results screen, 1,044 lines</td><td>Flow, 415 lines</td></tr>
        <tr><td>Pulled out</td><td>None</td><td>Input, effects, card deck, results screen</td></tr>
      </tbody></table>`],
  ['.post > h2:nth-of-type(5) + .scroll + .scroll', `<table>
      <thead><tr><th>Point</th><th class="n">Lines</th></tr></thead>
      <tbody>
        <tr><td>First commit (Nov 16)</td><td class="n">181</td></tr>
        <tr><td>Peak (Nov 18)</td><td class="n">1,044</td></tr>
        <tr><td>After splitting (Nov 18)</td><td class="n">415</td></tr>
        <tr><td>Last change (Dec 3)</td><td class="n">396</td></tr>
      </tbody></table>`],
  ['.post > h2:nth-of-type(5) + .scroll + .scroll + p', 'After splitting, I changed the file 12 more times, and it stayed between 396 and 427 lines. I only measured line counts. I didn’t measure whether editing got faster.'],
  ['.post > h2:nth-of-type(6)', 'Using this in your project'],
  ['.post > ol', `
      <li>End your request with “first suggest which class each part goes in, and commit each feature separately.”</li>
      <li>Write line-count thresholds into your rules file. Past a threshold, have the AI ask instead of splitting on its own.</li>
      <li>For files that are already big, group code that changes for the same reason, not by line count.</li>
    `],
  ['.post > ol + p', '<a href="#club-kit">Copy the rule text from the toolkit</a>'],
  ['.post > h2:nth-of-type(7)', 'What I did, what AI did'],
  ['.post > h2:nth-of-type(7) + .scroll', `<table>
      <thead><tr><th>Me</th><th>Claude Code</th></tr></thead>
      <tbody><tr><td>Spotted the same shape in three games, asked for the analysis, decided how to split (group code that changes for the same reason), decided the rule to ask at 300 and 400 lines</td><td>Analyzed what the three files shared and why, drafted the rule text, implemented the class split</td></tr></tbody></table>`],
  ['.post .end', '<a href="#club">Back to all PinkShield Devlog posts</a>'],
  ['footer .wrap > span', 'PinkShield Studio'],
  ['footer a[href*="portfolio"]', 'Portfolio']
];

/* ---------- 속성: [선택자, 속성, 영어] ---------- */
const ATTR = [
  ['.bar nav', 'aria-label', 'Main menu'],
  // 게시판 설명 (마우스를 올리면 보이는 한 줄). 새 게시판을 더하면 여기도 함께 씁니다
  ['.bar nav a[href="#studio"]', 'data-tip', 'What it is and how it started.'],
  ['.bar nav a[href="#goodnible"]', 'data-tip', 'How far Goodnible has come.'],
  ['.bar nav a[href="#club"]', 'data-tip', 'I design, AI builds.'],
  ['.bar nav a[href="#study"]', 'data-tip', 'Understand it before AI builds it.'],
  ['.hero .char img', 'alt', 'Pixel art of a pink-haired warrior blocking an attack with a pink shield and striking back with a sword'],
  ['.filter', 'aria-label', 'Filter by type']
];

/* ---------- 구드니블 데이터 ---------- */
const GAME_EN = {
  pitch: 'A third-person party defense game inspired by party play in WoW dungeons. You switch between four party members, and the ones you aren’t controlling fight alongside you, run by AI like other players. Prepare by day, defend the castle by night, and carry on through seven days. When a boss shows up, the party pulls together and brings it down. Made for PC, aiming for a release on Steam.',
  stages: [
    ['Character swap', 'You can control one character and switch to another party member instantly.'],
    ['Party combat', 'Four characters split roles in a fight, and you can interrupt the boss’s casts.'],
    ['7-day run', 'Day 1 through Day 7 plays straight through.', 'Verified with automated tests.'],
    ['Demo', 'A first-time player gets past Day 3 with no instructions.'],
    ['Full run', 'Someone other than me plays all seven days to the end.'],
    ['Launch', 'You can get it on Steam.']
  ]
};
// 현황 칸(STATUS)은 자동 반영이 한국어로 고칩니다. 같은 한국어 문장의 영어 짝을 여기에 둡니다
const STATUS_EN = {
  '처음 하는 플레이어가 설명 없이 3일차까지 갈 수 있게 튜토리얼을 다듬고 있습니다.': 'Polishing the tutorial so a first-time player can reach Day 3 with no instructions.',
  '3일차 보스가 나타나는 장면을 다듬습니다.': 'Polishing the scene where the Day 3 boss appears.',
  '데모의 첫 보스를 새 보스로 바꿨습니다.': 'Replaced the demo’s first boss with a new one.',
  '데모 마지막 날인 3일차에 만나는 보스가 달라졌습니다.': 'Day 3, the last day of the demo, now has a different boss.',
  '동료가 지식을 익혀 전투에서 더 잘 판단하게 됐습니다.': 'Party members can now learn knowledge that improves their calls in combat.',
  '궤짝에서 얻은 지식을 정비 시간에 동료에게 읽히면, 그 동료가 적의 기술을 막거나 치유를 시작하는 판단이 달라집니다. 직접 조종하지 않는 동료도 다른 플레이어처럼 함께 싸우게 하려고 넣었습니다.': 'Have a party member read knowledge from a chest during prep time, and they make different calls on when to interrupt enemy casts or start healing. I added this so the members you don’t control fight like other players.',
  '장비를 세트로 모으면 추가 효과를 받게 됐습니다.': 'Collecting gear sets now grants set bonuses.',
  '파티 네 명이 낀 세트 조각을 합쳐서 세고, 효과는 파티 모두가 받습니다. 한 명이 아니라 파티가 함께 갖추는 장비입니다.': 'Set pieces are counted across all four party members, and the whole party gets the bonus. The party gears up together, not one member alone.',
  '소리와 음악': 'Sound and music',
  '저장하고 이어서 하기': 'Save and continue',
  '엔딩': 'Ending',
  '다른 사람의 7일 완주 확인': 'Someone else finishing all seven days'
};
// 자동 반영이 STATUS.en에 { 한국어 문장: 영어 문장 } 짝을 함께 쓰면 그 짝을 먼저 씁니다
const tr = s => (s && ((GAME.en && GAME.en[s]) || STATUS_EN[s])) || s;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const date = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ''); return m ? `${MON[m[2] - 1]} ${+m[3]}, ${m[1]}` : d; };
const WORD_EN = { done: 'Done', now: 'In progress', 'todo-s': 'Not started' };
const KIND = { '전체': 'All', '사례': 'Case study', '방법': 'How-to', '도구함': 'Toolkit' };
const POSTS_EN = [
  ['AI grew one class to 1,044 lines', 'What happened after I handed over four pieces of feedback at once, and the rule I made', 'Slime Card Shop VR'],
  ['A checklist before starting a new project', 'What to decide before writing any code', 'General'],
  ['The bug where a defeated enemy kept hitting me', 'Enemies kept attacking during a cutscene', 'Watch Your Back'],
  ['Hand features to AI in two passes', 'One pass to finish the feature, one to fit it into the existing code', 'General'],
  ['I reversed a rule that worked on paper after a demo', 'The rule matched the design, but not the experience I wanted players to have', 'Slime Card Shop VR'],
  ['AI pushed 19 commits while I slept', 'All the tests passed, but there were four incidents', 'Slime Card Shop VR']
];

/* ---------- 바꿔 끼우기 ---------- */
const saved = new Map(); // 요소 → 한국어 innerHTML / 속성
const ko = { game: null, word: { ...WORD }, posts: POSTS.map(p => p.slice()) };
const keep = (el, k, v) => { const m = saved.get(el) || saved.set(el, {}).get(el); if (!(k in m)) m[k] = v; };
let lang = 'ko';

function swapStatic(en) {
  for (const [sel, html] of TEXT) for (const el of document.querySelectorAll(sel)) {
    keep(el, 'html', el.innerHTML); el.innerHTML = en ? html : saved.get(el).html;
  }
  for (const [sel, a, v] of ATTR) for (const el of document.querySelectorAll(sel)) {
    keep(el, a, el.getAttribute(a)); el.setAttribute(a, en ? v : saved.get(el)[a]);
  }
}
function swapGame(en) {
  if (!ko.game) ko.game = { pitch: GAME.pitch, stages: GAME.stages, checked: GAME.checked, now: GAME.now, next: GAME.next, recent: GAME.recent, notyet: GAME.notyet };
  const k = ko.game;
  Object.assign(GAME, en ? {
    ...GAME_EN, checked: date(k.checked), now: tr(k.now), next: tr(k.next),
    recent: k.recent.map(([d, t, more]) => [date(d), tr(t), tr(more)]), notyet: k.notyet.map(([d, t]) => [date(d), tr(t)])
  } : k);
  Object.assign(WORD, en ? WORD_EN : ko.word);
  drawGame();
  if (!en) return;
  // drawGame · drawShield 안의 한국어 글자를 영어로 바꿉니다
  const name = GAME.stages[GAME.stage - 1]?.[0] || '';
  document.querySelectorAll('[data-now]').forEach(dl => { const dt = dl.querySelectorAll('dt'); ['Working on now', 'Up next', 'Last checked'].forEach((t, i) => dt[i] && (dt[i].textContent = t)); });
  document.querySelectorAll('[data-shield]').forEach(fig => {
    const svg = fig.querySelector('svg'), flag = fig.querySelectorAll('.flag text'), cap = fig.querySelector('figcaption');
    if (svg) svg.setAttribute('aria-label', `Goodnible development: ${GAME.stage - 1} of 6 milestones done. Now on milestone ${GAME.stage}, “${name}.”`);
    if (flag[1]) flag[1].textContent = 'In progress';
    if (cap) cap.textContent = `The number on each plank is the milestone number. Planks turn pink from the bottom as each milestone is finished. The plank with the flag is the current milestone, “${name}.”`;
  });
}
function swapPosts(en) {
  POSTS.forEach((p, i) => { const src = ko.posts[i]; if (!src) return; const e = POSTS_EN[i];
    p[0] = src[0]; p[1] = en && e ? e[0] : src[1]; p[2] = en && e ? e[1] : src[2]; p[3] = en && e ? e[2] : src[3]; });
  const cur = document.querySelector('.filter button[aria-pressed=true]');
  drawPosts(cur ? cur.dataset.k || cur.textContent : '전체');
}
// 글 목록: 거르기 버튼과 종류 글자를 영어로 보이게 하되, 거르는 값은 한국어 그대로 씁니다
const baseDrawPosts = drawPosts;
drawPosts = kind => {
  baseDrawPosts(kind);
  document.querySelectorAll('.filter button').forEach(b => { const k = Object.keys(KIND).find(x => x === b.textContent) || b.dataset.k; b.dataset.k = k;
    if (lang === 'en') b.textContent = KIND[k];
    b.onclick = () => { drawPosts(k); document.querySelector('.filter button[aria-pressed=true]')?.focus(); }; });
  if (lang !== 'en') return;
  document.querySelectorAll('.posts .kind').forEach(s => s.textContent = KIND[s.textContent] || s.textContent);
  document.querySelectorAll('.posts .todo').forEach(s => s.textContent = 'Coming soon');
};
function swapChart(en) {
  document.querySelectorAll('[data-chart]').forEach(fig => {
    const set = (el, k, v) => { if (!el) return; keep(el, k, k === 'text' ? el.textContent : el.getAttribute(k)); const val = en ? v : saved.get(el)[k]; k === 'text' ? el.textContent = val : el.setAttribute(k, val); };
    set(fig.querySelector('svg'), 'aria-label', 'Line count of CardRevealer.cs. It started at 181 lines, grew to 1,044, and dropped to 396 after splitting.');
    fig.querySelectorAll('svg text').forEach(t => { const m = /^([\d,]+)줄( 점검선)?$/.exec(saved.get(t)?.text ?? t.textContent); if (m) set(t, 'text', m[2] ? `${m[1]}-line checkpoint` : `${m[1]} lines`); });
    set(fig.querySelector('figcaption'), 'text', 'Line count of CardRevealer.cs. The x-axis is the order of the 29 commits that changed this file.');
    set(fig.querySelector('summary'), 'text', 'Show as a table');
    fig.querySelectorAll('thead th').forEach((th, i) => set(th, 'text', ['Commit', 'Date', 'Lines'][i]));
    const tip = fig.querySelector('.tip');
    if (tip && !tip.dataset.i18n) { tip.dataset.i18n = 1; // 마우스를 올리면 뜨는 숫자 상자
      new MutationObserver(() => { if (lang !== 'en' || !/줄|번째/.test(tip.innerHTML)) return;
        tip.innerHTML = tip.innerHTML.replace(/([\d,]+)줄/, '$1 lines').replace(/(\d+)번째 커밋/, 'commit #$1'); }).observe(tip, { childList: true });
    }
  });
}
// 테마 단추와 복사 단추 글자
const toggle = document.querySelector('.toggle');
const themeLabel = () => { if (lang === 'en' && toggle) toggle.textContent = PSTheme.current() === 'dark' ? 'Light mode' : 'Dark mode'; };
if (toggle) new MutationObserver(() => { if (lang === 'en' && /화면/.test(toggle.textContent)) themeLabel(); }).observe(toggle, { childList: true });
const COPY = { ko: ['복사', '복사했습니다', 'Ctrl+C를 누르세요'], en: ['Copy', 'Copied', 'Press Ctrl+C'] };
document.querySelectorAll('.copy').forEach(b => b.onclick = async () => { const pre = b.closest('.tool').querySelector('pre'), w = COPY[lang];
  try { await navigator.clipboard.writeText(pre.textContent); b.textContent = w[1]; } catch { getSelection().selectAllChildren(pre); b.textContent = w[2]; }
  setTimeout(() => b.textContent = COPY[lang][0], 1800); });

/* ---------- 언어 단추 ---------- */
const btn = document.createElement('button');
btn.type = 'button'; btn.className = 'toggle lang'; btn.style.marginLeft = '8px';
toggle ? toggle.after(btn) : document.querySelector('.bar .wrap')?.append(btn);

function apply(next) {
  if (next === lang) return;
  lang = next; const en = lang === 'en';
  root.lang = en ? 'en' : 'ko';
  swapStatic(en); swapGame(en); swapPosts(en); swapChart(en);
  document.querySelectorAll('.copy').forEach(b => b.textContent = COPY[lang][0]);
  if (en) themeLabel(); else if (toggle) toggle.textContent = PSTheme.current() === 'dark' ? '밝은 화면' : '어두운 화면';
  keep(document, 'title', document.title); document.title = en ? 'PinkShield Studio' : saved.get(document).title;
  btn.textContent = en ? '한국어' : 'English'; btn.lang = en ? 'ko' : 'en';
  btn.setAttribute('aria-label', en ? '한국어로 보기' : 'View in English');
  requestAnimationFrame(() => dispatchEvent(new Event('resize'))); // 도트 그림 자리 맞추기
}
btn.onclick = () => { const next = lang === 'en' ? 'ko' : 'en'; try { localStorage.setItem(KEY, next); } catch {} apply(next); };

/* ---------- 처음 언어 고르기 ---------- */
// 이 페이지는 다른 서버에 물어볼 수 없어 접속 IP로 나라를 알 수 없습니다. 브라우저 언어와 시간대로 한국 방문자를 가립니다
function pick() {
  let s = null; try { s = localStorage.getItem(KEY); } catch {}
  if (s === 'ko' || s === 'en') return s;
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } })();
  const langs = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
  return tz === 'Asia/Seoul' || /^ko\b/i.test(langs[0] || '') ? 'ko' : 'en';
}
btn.textContent = 'English'; btn.lang = 'en'; btn.setAttribute('aria-label', 'View in English');
apply(new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : new URLSearchParams(location.search).get('lang') === 'ko' ? 'ko' : pick());
}
