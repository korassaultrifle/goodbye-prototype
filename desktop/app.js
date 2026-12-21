// 굿바이 데스크탑 프로토타입 동작 (12/21). 대본·단어장은 휴대폰 프로토타입(W12_GUI\프로토타입\index.html)과 같음
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const Q = new URLSearchParams(location.search);

// ---------------------------------------------------------------- 시간 (휴대폰과 같은 시간대 이름)
const hourNow = () => new Date().getHours();
const slotOf = h => h >= 1 && h <= 5 ? '새벽' : h >= 6 && h <= 10 ? '아침' : h >= 11 && h <= 17 ? '낮' : h >= 18 && h <= 20 ? '저녁' : '밤';
let dnPick = null;   // null이면 시간에 맞춰(6시~18시 낮), 누르면 그쪽으로 고정
function dayNight() {
  const h = hourNow(), day = dnPick ? dnPick === 'day' : (h >= 6 && h < 18);
  document.body.classList.toggle('day', day);
  $$('#dn button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.dn === 'day') === day)));
}
let micOn = false;
function whenLabel() { const h = hourNow(); $('#when').textContent = `${slotOf(h)} ${h % 12 || 12}시 · 골목` + (micOn ? ' · 음성' : ''); }
$('#dn').addEventListener('click', e => { const b = e.target.closest('[data-dn]'); if (!b) return; dnPick = b.dataset.dn; dayNight(); });

// ---------------------------------------------------------------- 바이 그리기 (실시간 바이와 같은 파츠·움직임, 여자·남자)
const cv = $('#cv'), ctx = cv.getContext('2d'), say = $('#say'), mine = $('#mine');
const SETS = { f: { P: window.PARTS, dir: 'parts', IMG: {} }, m: { P: window.PARTS_M, dir: 'parts_m', IMG: {} } };
for (const k in SETS) {
  const s = SETS[k];
  s.PIV = { body: [765, 1560], head: [765, 770], skirt: [765, 1450], arm_l: [585, 845], arm_r: [945, 845], feet: [765, 2660], ...(s.P.pivots || {}) };
}
let G = 'f';
const cur = () => SETS[G];
function loadSet(s) {
  const extra = ['wave_all', 'torso_wave'].filter(n => s.P.parts[n]);
  return Promise.all([...s.P.order, ...extra].map(n => new Promise(r => { const im = new Image(); im.onload = r; im.onerror = r; im.src = `${s.dir}/${n}.png`; s.IMG[n] = im; })));
}
const WAVE = ['wave_upper', 'wave_fore', 'wave_elbow'];
const HEAD = new Set(['hair_back', 'face', 'hair_front']);
const S = { headRot: 0, headDy: 0, armL: 0, blink: null, talkVol: 0, speaking: false, thinking: false, think: 0, wave: false, waveRot: 0, foreRot: 0,
            listen: 0, listenUntil: 0, gx: 0, gy: 0, tgx: 0, tgy: 0, lastMove: 0, vol: 0 };
addEventListener('mousemove', e => {
  const r = cv.getBoundingClientRect();
  S.tgx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
  S.tgy = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height * 0.22)) / (r.height / 2)));
  S.lastMove = performance.now();
});
// 휴대폰 표정 11개 → 파츠 (눈은 왼쪽·오른쪽 따로라 윙크도 됨)
const FACES = ['기본', '감음', '말하기', '흘김', '웃음', '윙크', '졸림', '시무룩', '진지', '놀람', '한숨'];
const FACE = {
  기본: { l: 'open', r: 'open', brow: 'basic', mouth: 'smile', tilt: 0 },    감음: { l: 'closed', r: 'closed', brow: 'basic', mouth: 'smile', tilt: -2 },
  말하기: { l: 'open', r: 'open', brow: 'basic', mouth: 'talk', tilt: 0 },  흘김: { l: 'side', r: 'side', brow: 'frown', mouth: 'pout', tilt: 3 },
  웃음: { l: 'smile', r: 'smile', brow: 'basic', mouth: 'smile', tilt: 0 },  윙크: { l: 'closed', r: 'open', brow: 'basic', mouth: 'smile', tilt: 2 },
  졸림: { l: 'half', r: 'half', brow: 'basic', mouth: 'flat', tilt: -2 },    시무룩: { l: 'open', r: 'open', brow: 'worry', mouth: 'flat', tilt: -3 },
  진지: { l: 'open', r: 'open', brow: 'frown', mouth: 'flat', tilt: 0 },     놀람: { l: 'open', r: 'open', brow: 'basic', mouth: 'o', tilt: 0 },
  한숨: { l: 'closed', r: 'closed', brow: 'worry', mouth: 'o', tilt: -3 },
};
let mood = FACE.기본, moodUntil = 0, serious = false;
function setFace(n, ms = 6000) { mood = FACE[serious ? '진지' : n] || FACE.기본; moodUntil = performance.now() + ms; }
let anims = [];
function play(dur, fn) { anims.push({ t0: performance.now(), dur, fn }); }
const WAVE_MS = 3000, WAVE_DEG = 13, WAVE_N = 4;
function wave() {
  if (!cur().P.parts.wave_fore || serious) return;
  play(WAVE_MS, ms => { S.armL = 0; S.foreRot = 0; S.wave = ms < WAVE_MS; S.waveRot = S.wave ? -WAVE_DEG * (0.5 - 0.5 * Math.cos(ms / WAVE_MS * WAVE_N * Math.PI * 2)) : 0; });
}
function nod() { play(1600, t => { const k = Math.max(0, Math.sin(t / 1600 * Math.PI * 2)); S.headRot = -5 * k; S.headDy = 10 * k; }); }
let nextBlink = performance.now() + 2000;
function blinkEye(now) {
  if (now > nextBlink && !S.blink) { S.blink = now; nextBlink = now + 2500 + Math.random() * 3000; }
  if (S.blink) { const d = now - S.blink; if (d > 200) { S.blink = null; return null; } return d < 60 ? 'half' : d < 140 ? 'closed' : 'half'; }
  return null;
}
function fit() { const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1; cv.width = r.width * dpr; cv.height = r.height * dpr; placeSay(); }
// 바이 말풍선을 바이 어깨 바로 오른쪽에 (화면 크기·여자·남자에 따라 바이가 그려진 자리에서 계산)
function placeSay() {
  const { P, PIV } = cur(), r = cv.getBoundingClientRect(); if (!r.width) return;
  const [CW, CH] = P.canvas, EH = Math.min(CH, PIV.feet[1] + 40), sc = Math.min(r.width / CW, r.height / EH) * 0.98;
  const ox = r.left + (r.width - CW * sc) / 2, oy = r.top + (r.height - EH * sc) / 2, arm = P.parts.arm_r;
  const x = ox + (arm.x + arm.w) * sc + 18;
  say.style.left = Math.round(x) + 'px'; say.style.top = Math.round(oy + PIV.head[1] * sc * 0.8) + 'px';
  say.style.maxWidth = Math.max(240, Math.min(420, innerWidth - x - 40)) + 'px';
  const lx = ox + P.parts.arm_l.x * sc - 18;   // 내 말은 바이 왼팔 바깥에서 왼쪽으로
  mine.style.right = Math.round(innerWidth - lx) + 'px'; mine.style.top = say.style.top;
  mine.style.maxWidth = Math.max(240, Math.min(400, lx - 40)) + 'px';
}
new ResizeObserver(fit).observe(cv);
function rot([x, y], deg) { ctx.translate(x, y); ctx.rotate(deg * Math.PI / 180); ctx.translate(-x, -y); }
function scaleY([x, y], s) { ctx.translate(x, y); ctx.scale(1, s); ctx.translate(-x, -y); }
function draw(now) {
  const { P, IMG, PIV } = cur();
  anims = anims.filter(a => { const t = now - a.t0; a.fn(Math.min(t, a.dur)); return t < a.dur; });
  if (!anims.length) { S.headRot *= 0.9; S.headDy *= 0.9; }
  if (now > moodUntil && !S.speaking) mood = serious ? FACE.진지 : FACE.기본;
  if (now - S.lastMove > 4000) { S.tgx = 0; S.tgy = 0; }
  const lookX = S.thinking ? 0.6 : S.tgx, lookY = S.thinking ? -0.8 : S.tgy;
  S.gx += (lookX - S.gx) * 0.08; S.gy += (lookY - S.gy) * 0.08;
  S.think += ((S.thinking ? 1 : 0) - S.think) * 0.05;
  S.vol += (S.talkVol - S.vol) * 0.3;
  const listening = now < S.listenUntil && !S.speaking && !S.thinking;
  S.listen += ((listening ? 1 : 0) - S.listen) * 0.06;
  const L = S.listen > 0.5 && !serious;
  let el = mood.l, er = mood.r;
  if (el === 'open' && er === 'open') { const b = blinkEye(now); if (b) el = er = b; } else blinkEye(now);
  if (L) el = er = 'smile';
  let mouth = L ? 'smile' : mood.mouth;
  if (S.speaking) mouth = S.talkVol > 0.55 ? 'wide' : S.talkVol > 0.22 ? 'talk' : S.talkVol > 0.08 ? 'o' : mood.mouth;
  const show = new Set(['hair_back', 'legs', 'skirt', 'face', 'torso', 'arm_l', 'arm_r', 'hair_front', 'brow_' + (L ? 'basic' : mood.brow), `eye_${el}_l`, `eye_${er}_r`, 'mouth_' + mouth]);
  if (S.wave) { show.delete('arm_l'); WAVE.forEach(n => show.add(n)); }
  const [CW, CH] = P.canvas, W = cv.width, H = cv.height;
  const EH = Math.min(CH, PIV.feet[1] + 40);
  const sc = Math.min(W / CW, H / EH) * 0.98;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  ctx.setTransform(sc, 0, 0, sc, (W - CW * sc) / 2, (H - EH * sc) / 2);
  const t = now / 1000;
  const breath = 1 + 0.006 * (1 - Math.cos(t * Math.PI * 2 / 2.5));
  const sway = Math.sin(t * Math.PI * 2 / 3.3) * 0.8;
  const idleHead = Math.sin(t * Math.PI * 2 / 5.1) * 0.8;
  const talkHead = S.vol * 2.2 * Math.sin(t * 7.3);
  const headAll = S.headRot + mood.tilt + idleHead + talkHead + S.gx * 2.5 * (1 - S.listen) + S.think * 4 + S.listen * (-4 + Math.sin(t * Math.PI * 2 / 2.4) * 2.2);
  const headDy = S.headDy - S.vol * 4 + S.listen * 12;
  const bodySway = S.listen * Math.sin(t * Math.PI * 2 / 2.4 + 0.6) * 0.9;
  rot(PIV.feet, bodySway);
  const one = S.wave && !S.foreRot && IMG.wave_all && IMG.wave_all.naturalWidth;
  let waveDone = false;
  for (const n of P.order) {
    if (!show.has(n)) continue;
    if (one && WAVE.includes(n)) { if (waveDone) continue; waveDone = true; }
    const key = one && WAVE.includes(n) ? 'wave_all' : (n === 'torso' && S.wave && IMG.torso_wave && IMG.torso_wave.naturalWidth ? 'torso_wave' : n);
    const p = P.parts[key]; if (!p || !IMG[key]) continue;
    ctx.save();
    if (n === 'skirt') rot(PIV.skirt, sway);
    else if (n !== 'legs') {
      scaleY(PIV.body, breath);
      const isHead = HEAD.has(n) || /^(eye|brow|mouth)_/.test(n);
      if (isHead) { ctx.translate(S.gx * 6, headDy + S.gy * 3); rot(PIV.head, headAll); }
      if (n.startsWith('eye_') && !/closed|smile/.test(n)) ctx.translate(S.gx * 5, S.gy * 3);
      if (n === 'arm_l') rot(PIV.arm_l, S.armL);
      if (WAVE.includes(n)) { rot(PIV.wave, S.waveRot); if (n === 'wave_fore') rot(PIV.elbow, S.foreRot); }
    }
    ctx.drawImage(IMG[key], p.x, p.y, p.w, p.h);
    ctx.restore();
  }
  requestAnimationFrame(draw);
}
cv.addEventListener('click', wave);

// ---------------------------------------------------------------- 말풍선
const status = $('#status');
function showBubble(el, text) { el.textContent = text; el.style.display = 'block'; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
let speakT = 0;
function speak(text, face = '기본') {   // 말하는 동안 입이 움직이고 고개가 같이 움직임
  if (window.__voiceSay) window.__voiceSay(text);   // 12/21 시연: 브라우저 목소리로 읽기 (voice.js)
  showBubble(say, text); setFace(face, text.length * 90 + 3000); status.textContent = micOn ? '듣고 있어요' : '';
  S.thinking = false; S.speaking = true; const t0 = performance.now(), dur = Math.max(1600, text.length * 85);
  const tick = () => { const e = performance.now() - t0; if (e > dur || !S.speaking) { S.speaking = false; S.talkVol = 0; return; }
    S.talkVol = window.__talk ?? Math.max(0, 0.32 + 0.3 * Math.sin(e / 95) * Math.sin(e / 230)); requestAnimationFrame(tick); };   // __talk: 캡처할 때 입 모양 고정
  clearTimeout(speakT); tick(); speakT = setTimeout(() => { S.speaking = false; }, dur);
}

// ---------------------------------------------------------------- 대화 (휴대폰 프로토타입과 같은 대본·단어장)
const LOG = [];
function add(who, text) {
  LOG.push([who, text]);
  if (who === 'me') showBubble(mine, text);
  $('#msgs').insertAdjacentHTML('beforeend', `<div class="m ${who}">${esc(text)}</div>`);
  const b = $('#chatBody'); b.scrollTop = b.scrollHeight;
}
const quick = $('#quick');
function chips(list) {
  quick.innerHTML = list.map(c => `<button class="chip" data-q="${esc(c)}">${esc(c)}</button>`).join('') + (LOG.length > 2 ? '<button class="chip line" data-open="chatP">지난 대화 보기</button>' : '');
}
let step = 0, busy = false, turns = 0;
const pending = [];
const DEFAULTS = () => step === 9 ? ['고마워'] : ['고민 있어', '그냥 들어줘', '지금 몇 시야?'];
const CRISIS = ['죽고 싶', '죽어 버리고 싶', '자살', '자해', '사라지고 싶', '살고 싶지 않', '목숨을 끊', '극단적 선택', '뛰어내리고 싶'];
const norm = s => String(s).replace(/[\s.,!?~…·'"“”‘’ㅠㅜ^]+/g, '').toLowerCase();
function bai(text, f, then) {   // 바이가 생각하는 동안 '바이가 생각하는 중' (사용자가 좋다고 한 것), 그다음 바이 오른쪽에 말풍선
  busy = true; S.thinking = true; status.textContent = '바이가 생각하는 중';
  setTimeout(() => {
    speak(text, f); add('bai', text); busy = false;
    if (then) then();
    if (!quick.children.length && !pending.length && !serious) chips(DEFAULTS());
    armIdle();
    if (pending.length) setTimeout(() => { if (!busy && pending.length) reply(pending.shift()); }, 450);
  }, 650 + Math.min(900, text.length * 18));
}
const flows = {
  open(user) { const late = /과제|내일|마감|레포트|리포트/.test(user);
    bai((late ? '내일까지인데 아직이라고? 잔소리는 미뤄 둘게.' : '그랬구나. 잔소리는 미뤄 둘게.') + '\n위로가 필요해, 해결이 필요해?', '흘김', () => chips(['위로', '해결책', '그냥 듣기'])); step = 1; },
  위로() { bai('그랬구나. 그 정도면 지칠 만해.\n오늘은 여기까지 버틴 것만으로 충분해.', '감음', () => chips(['고마워', '그래도 하나만 해 볼래'])); },
  해결책() { bai('좋아. 제일 막히는 게 뭐야?', '진지', () => chips(['자료가 너무 많아'])); },
  많아() { bai('많아서 막힌 거네.\n세 덩어리로 나눠 볼까?', '기본', () => chips(['응, 나눠 줘'])); },
  나눠() { bai('그럼 지금 할 것 하나만.\n15분만 목차 짜 보기, 어때?', '웃음', () => chips(['좋아, 해 볼게'])); },
  좋아() { bai('15분 지나면 내가 먼저 물어볼게.\n도망가지 마라.', '흘김', () => { quick.innerHTML = ''; setTimeout(() => openPanel('act'), 1100); }); },
  듣기() { bai('응, 계속 말해. 끝까지 들을게.', '감음', () => chips([])); step = 9; },
  고마워() { bai('고마우면 다음엔 일찍 와라.', '윙크', () => chips(['기록 남길래'])); },
};
const WB = window.WB;
const TOPIC_SKIP = ['과제', '면접', '취업', '자료가 많아', '불안해'];
const EVENT = /떨어졌|떨어짐|싸웠|싸움|망쳤|망함|붙었|합격|헤어졌|혼났|포기/;
const WB_FACE = { 인사: '웃음', 반가워: '웃음', 작별: '윙크', 고마워: '윙크', 배고파: '흘김', 심심해: '흘김', 피곤해: '졸림', 힘들어: '한숨',
  우울해: '시무룩', 외로워: '시무룩', 불안해: '진지', 짜증나: '시무룩', 과제: '흘김', 면접: '진지', 취업: '진지', 위로: '감음', 해결: '진지',
  '자료가 많아': '기본', 나누기: '웃음', '해 볼게': '웃음', '그냥 들어줘': '감음', '들어 봐': '기본', '너 누구야': '진지', '뭐 할 수 있어': '기본',
  '뭐 해': '기본', '보고 싶었어': '놀람', '응원해 줘': '웃음', '칭찬해 줘': '웃음', 알림: '기본', 기록: '기본', '먼저 말 걸기': '기본' };
const EXTRA = [
  [/시험|성적|점수|학점/, '시무룩', ['마음 썼던 것보다 결과가 안 나왔나 보네. 제일 아쉬운 게 뭐였어?', '그 기분 꽤 오래 가지. 어느 부분이 제일 걸려?']],
  [/발표/, '진지', ['발표 앞두면 다 떨려. 지금 어디까지 돼 있어?', '내일이 발표면 머리 복잡하겠다. 제일 막막한 데가 어디야?']],
  [/싸웠|싸움|다퉜|다툼/, '시무룩', ['마음 꽤나 복잡하겠네. 어떤 일 때문에 그렇게 됐어?', '마음 안 좋겠다. 제일 걸리는 말이 뭐였어?']],
  [/잠이안|잠안|못자|못잤|불면/, '졸림', ['밤마다 뒤척이느라 피곤하겠다. 누우면 무슨 생각이 제일 먼저 들어?', '잠 못 자면 하루가 다 무거워. 요즘 언제부터 그래?']],
  [/팀플|조원|팀원/, '흘김', ['속 터지겠네. 마지막으로 연락된 게 언제야?', '혼자 다 떠안은 기분이겠다. 지금 제일 급한 게 뭐야?']],
  [/떨어졌|불합격|탈락/, '시무룩', ['많이 기대했을 텐데 속상하겠다. 지금 제일 크게 남는 마음이 뭐야?', '준비한 만큼 허탈하겠다. 위로가 필요해, 정리가 필요해?']],
  [/헤어졌|이별|차였/, '시무룩', ['마음 많이 아프겠다. 지금은 어떤 기분이 제일 커?', '괜찮은 척 안 해도 돼. 언제 그렇게 됐어?']],
  [/혼났|혼남|깨졌/, '한숨', ['하, 기운 빠졌겠다. 무슨 일로 혼났는데?', '그런 날은 하루 종일 찜찜하지. 제일 억울한 게 뭐야?']],
  [/합격|붙었/, '놀람', ['진짜? 잘했네. 오늘은 좀 자랑해도 돼.', '뭐야, 해냈네. 제일 먼저 누구한테 말했어?']],
  [/비와|비온|비가|비오/, '기본', ['비 오는 날엔 괜히 처지지. 우산은 챙겼냐?', '빗소리 들으면서 쉬는 것도 나쁘지 않아. 오늘은 집이야?']],
  [/더워|덥다|더운/, '흘김', ['더우면 물부터 마셔. 오늘 밖에 나갔었어?', '이 날씨에 버틴 거면 잘한 거야. 시원한 거라도 먹어.']],
  [/추워|춥다|추운/, '기본', ['따뜻하게 입어. 감기 걸리면 내 잔소리만 늘어.', '손 시리면 따뜻한 거 하나 마셔. 밖이야?']],
  [/날씨/, '흘김', ['날씨 좋은데 왜 나랑 놀고 있어. 잠깐이라도 나갔다 와.', '날씨 얘기하는 거 보니 할 말 고르는 중이구나. 진짜 하고 싶은 말이 뭐야?']],
  [/뭐했어|뭐하고있었|오늘어땠|하루어땠/, '기본', ['네가 올 때까지 기다렸지. 너는 오늘 뭐 했냐.', '나야 늘 여기 있지. 네 하루는 어땠어?']],
  [/좋아하는음식|뭐먹|밥먹었|먹었어/, '웃음', ['나는 AI라서 밥은 못 먹어. 대신 네가 뭐 먹었는지는 궁금하다.', '난 못 먹지만 넌 먹어야지. 오늘 제대로 된 거 먹었어?']],
  [/귀찮/, '졸림', ['아무것도 하기 싫은 날이지. 제일 작은 거 하나만 하자.', '귀찮을 땐 귀찮은 거야. 지금 꼭 해야 하는 게 있어?']],
  [/공부|숙제|시험공부/, '흘김', ['공부하다 도망 온 거냐. 지금 몇 쪽째야?', '집중 안 될 땐 15분만 해 보자. 뭐부터 할래?']],
  [/알바|돈|용돈/, '한숨', ['돈 얘기는 늘 머리 아프지. 지금 제일 급한 게 뭐야?', '알바까지 하면 진짜 빠듯하겠다. 요즘 쉬는 날은 있어?']],
  [/걱정|무서|두려/, '진지', ['걱정되는 게 있구나. 제일 마음에 걸리는 거 하나만 말해 봐.', '그 마음 혼자 들고 있지 마. 언제부터 그랬어?']],
  [/아파|아프|감기|열나/, '진지', ['어디가 아픈데. 약은 먹었어?', '아플 땐 쉬는 게 일이야. 오늘은 일찍 누워.']],
  [/사랑해|좋아해|좋아한다/, '윙크', ['갑자기? 그 말은 고맙게 받아 둘게.', '뭐야, 오늘 무슨 일 있었어? 기분은 좋네.']],
  [/연애|썸|좋아하는사람|짝사랑/, '윙크', ['오, 그런 얘기는 끝까지 들어야지. 어떤 사람인데?', '설레는 거야, 답답한 거야? 하나만 골라 봐.']],
  [/게임/, '흘김', ['게임 한 판만 하다 밤새는 거 알지. 지금 몇 판째야?', '이기고 왔냐, 지고 왔냐. 표정 보니 대충 알겠다.']],
  [/바보|멍청|싫어|짜증나게/, '시무룩', ['그 말은 좀 서운하다. 무슨 일 있었어?', '기분 안 좋은 날인가 보네. 나한테 풀어도 돼.']],
  [/ㅋㅋ|ㅎㅎ|웃기|웃겨/, '웃음', ['뭐가 그렇게 웃겨. 나도 좀 알자.', '웃는 거 보니 좀 낫네. 무슨 일인데?']],
];
const FALL_ASK = ['그건 나도 딱 잘라 말 못 하겠다. 너는 어떻게 생각하는데?', '음, 그게 왜 궁금해졌어?', '좋은 질문이네. 근데 네 생각부터 듣고 싶다.'];
const FALL_SAY = ['그랬구나. 그래서 지금 기분은 어때?', '응, 듣고 있어. 조금만 더 말해 줘.', '그 얘기 좀 더 해 봐. 언제부터 그랬어?', '그렇구나. 그중에 제일 신경 쓰이는 게 뭐야?', '흠, 그래서 너는 어떻게 하고 싶은데?'];
const FALL_SHORT = ['응. 계속 말해.', '그래서?', '듣고 있어.'];
const LISTEN = [['응.', '감음'], ['그랬구나.', '기본'], ['그래서?', '놀람'], ['듣고 있어.', '감음'], ['계속 말해. 끝까지 들을게.', '감음']];
const last = {};
const pick = (key, list) => { const c = list.filter(x => x !== last[key]); const L = c.length ? c : list; const v = L[Math.floor(Math.random() * L.length)]; last[key] = v; return v; };
const slot = () => slotOf(hourNow()), h12 = () => hourNow() % 12 || 12;
const wbLine = name => { const by = WB.replies[name] || {}; const lines = [...(by[slot()] || []), ...(by['언제나'] || [])]; return lines.length ? pick(name + '/' + slot(), lines).replace(/\{시\}/g, h12()) : null; };
const wbFind = (t, first) => {
  let hits = WB.contains.filter(([w]) => t.includes(w)).map(([, n, fo]) => [n, fo]);
  if (EVENT.test(t)) hits = hits.filter(([n]) => !TOPIC_SKIP.includes(n));
  hits = hits.concat(WB.exact[t] || []);
  for (const [n, fo] of hits) { if (fo && !first) continue; if (n === '위기 신호') continue; const line = wbLine(n); if (line) return [n, line]; }
  return null;
};
const isCrisis = t => CRISIS.some(k => t.includes(norm(k))) || WB.contains.some(([w, n]) => n === '위기 신호' && t.includes(w));
function reply(text) {
  const t = norm(text), first = ++turns === 1;
  if (isCrisis(t)) { bai('잠깐, 이건 그냥 못 넘기겠다.', '진지', () => setTimeout(enterSerious, 800)); return; }
  if (t.includes('그냥듣기') || t.includes('그냥들어') || t.includes('들어만') || t.includes('듣기만')) return flows.듣기();
  if (t === '들어봐' || t === '응들어봐' || t === '고민있어') return bai('그래, 말해 봐. 무슨 일인데?', '기본', () => chips(['과제가 내일까지인데 아직 시작도 못 했어']));
  if (t.includes('기록')) { openPanel('saveP'); bai('오늘 얘기한 거 한 줄로 정리했어.\n이대로 저장할까?', '감음', () => { quick.innerHTML = ''; }); return; }
  if (step >= 1 && step !== 9) {
    if (t === '위로') return flows.위로();
    if (t === '해결책' || t.includes('해볼래')) return flows.해결책();
    if (t.includes('자료') || t.includes('많아')) return flows.많아();
    if (t.includes('나눠')) return flows.나눠();
    if (t.includes('좋아') || t.includes('해볼게')) return flows.좋아();
    if (t.includes('고마')) return flows.고마워();
  }
  if (step === 0 && /과제|마감|레포트|리포트|내일까지/.test(t) && !EVENT.test(t)) return flows.open(text);
  if (/몇시|지금시간|시간몇|몇분/.test(t)) {
    const n = new Date(), tm = `${n.getHours() < 12 ? '오전' : '오후'} ${n.getHours() % 12 || 12}시 ${n.getMinutes()}분`;
    return bai(pick('시간', [`내가 무슨 알람 시계냐? 지금은 ${tm}이야. 정신 차리고 하던 거나 마저 해.`, `${tm}. 시계 볼 시간에 하던 거나 끝내.`, `지금 ${tm}이야. 왜, 시간 가는 게 아까워?`]), '흘김');
  }
  const hit = wbFind(t, first);
  if (hit) {
    const [n, line] = hit;
    if (n === '인사' && LOG.some(([w]) => w === 'bai')) { const l2 = wbLine('반가워'); if (l2) return bai(l2, '웃음'); }
    if (n === '알림') return bai(line, '기본', () => setTimeout(() => openPanel('act'), 1100));
    if (n === '작별') return bai(line, '윙크', () => { wave(); chips(['기록 남길래']); });
    return bai(line, WB_FACE[n] || '기본');
  }
  if (step === 9) { const [s, f] = pick('listen', LISTEN.map(x => x.join('|'))).split('|'); return bai(s, f); }
  for (const [re, f, lines] of EXTRA) if (re.test(t)) return bai(pick(re.source, lines), f);
  if (t.length <= 2) return bai(pick('short', FALL_SHORT), '감음');
  if (/\?$|뭐야$|어때$|할까$|냐$|니$|거야$|있어$/.test(text.trim()) || text.includes('?')) return bai(pick('ask', FALL_ASK), '기본');
  return bai(pick('say', FALL_SAY), '기본');
}
// 말이 끊기면 바이가 먼저 (휴대폰과 같은 '먼저 말 걸기 · 조용할 때' 대사), 연달아 두 번까지만
let idle = 0, pokes = 0;
function armIdle() { clearTimeout(idle); idle = setTimeout(() => {
  if (busy || serious || pokes >= 2 || LOG.length < 2 || document.body.classList.contains('start')) return;
  const lines = (WB.replies['먼저 말 걸기'] || {})['조용할 때'];
  if (lines && lines.length) { pokes++; mine.style.display = 'none'; bai(pick('idle', lines), '기본'); }
}, 30000); }
function send(text) {
  if (!text || serious) return;
  pokes = 0; clearTimeout(idle); add('me', text); quick.innerHTML = ''; nod();
  if (busy) { pending.push(text); return; } reply(text);
}
quick.addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (b) send(b.dataset.q); });
$('#f').addEventListener('submit', e => { e.preventDefault(); const v = $('#t').value.trim(); $('#t').value = ''; send(v); });
$('#t').addEventListener('input', () => { if (!S.speaking && !S.thinking) S.listenUntil = Math.max(S.listenUntil, performance.now() + 1800); });

// 마이크: 켜 두면 듣는 자세 (이 프로토타입은 소리를 보내지 않음)
$('#mic').addEventListener('click', () => {
  micOn = !micOn; $('#mic').classList.toggle('on', micOn); whenLabel();
  S.listenUntil = micOn ? performance.now() + 1e9 : 0; status.textContent = micOn ? '듣고 있어요' : '';
  if (window.__micToggle) window.__micToggle(micOn);   // 12/21 시연: 브라우저 음성 인식 (voice.js)
});

// ---------------------------------------------------------------- 왼쪽 판 열고 닫기 (한 번에 하나)
const PANELS = ['chatP', 'rec', 'setP', 'act', 'saveP'];
function openPanel(id) {
  PANELS.forEach(p => $('#' + p).classList.toggle('on', p === id));
  $$('.nv[data-open]').forEach(b => b.classList.toggle('on', b.dataset.open === id));
  $('.nv[data-talk]').classList.toggle('on', !['chatP', 'rec', 'setP'].includes(id));
  if (id !== 'rec') $$('.si').forEach(b => b.classList.remove('on'));
  if (id === 'rec') renderList();
  if (id === 'chatP') { const b = $('#chatBody'); b.scrollTop = b.scrollHeight; }
}
function closePanels() { openPanel(null); }
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]');
  if (o) { if (o.classList.contains('nv') && $('#' + o.dataset.open).classList.contains('on')) closePanels(); else openPanel(o.dataset.open); return; }
  if (e.target.closest('[data-talk]')) { closePanels(); $('#t').focus(); return; }
  if (e.target.closest('[data-close]')) closePanels();
});
function toast(t, under) {   // under: 그 판 바로 아래 가운데에 띄움 (바이 얼굴·말풍선을 가리지 않게)
  const el = $('#toast'); el.textContent = t;
  if (under) { const r = under.getBoundingClientRect(); el.style.left = (r.left + r.width / 2) + 'px'; el.style.top = (r.bottom + 14) + 'px'; el.style.bottom = 'auto'; }
  else { el.style.left = ''; el.style.top = ''; el.style.bottom = ''; }
  el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2200);
}

// ---------------------------------------------------------------- 작은 행동 · 기록 저장 · 기록 (휴대폰과 같은 흐름)
$('#alarm').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; $$('#alarm .chip').forEach(c => c.classList.toggle('sel', c === b)); });
$('#alarmBtn').addEventListener('click', () => {
  const sel = $('#alarm .sel').textContent; addFromAction(sel); $('#prog').style.width = '45%';
  toast(`${sel}에 바이가 먼저 물어볼게요`, $('#act'));
  setTimeout(() => { openPanel('saveP'); bai('오늘 얘기한 거 한 줄로 정리했어.\n이대로 저장할까?', '감음', () => { quick.innerHTML = ''; }); }, 1500);
});
const D0 = new Date();
$('#saveDate').textContent = `${D0.getMonth() + 1}월 ${D0.getDate()}일 · ${slotOf(D0.getHours())} ${D0.getHours() % 12 || 12}시`;
$('#editBtn').addEventListener('click', () => { const t = $('#saveTitle'), on = t.isContentEditable; t.contentEditable = on ? 'false' : 'true'; $('#editBtn').textContent = on ? '수정' : '완료'; if (!on) t.focus(); });
const ITEMS = [
  { d: '12월 16일', t: '면접이 너무 떨림', s: '진행 중', m: '처음 보는 사람 앞에서 말이 막힐까 봐\n자기소개 1분 버전부터 소리 내 읽기', c: '면접 얘기 이어서 하자. 자기소개는 읽어 봤어?' },
  { d: '12월 12일', t: '팀플에서 나만 일함', s: '해결', m: '맡은 일을 나눠 단톡에 올리고\n조원 둘이 답함', c: '팀플은 잘 끝났지? 그때 정말 애썼어.' },
  { d: '12월 9일', t: '휴학 고민', s: '해결', m: '한 학기 더 다니고\n방학에 다시 생각하기로 함', c: '휴학 얘기 다시 하고 싶어? 그때 정한 거 기억나.' },
];
let filter = 'all', saved = false, recSel = -1;
$('#saveBtn').addEventListener('click', () => {
  const title = $('#saveTitle').textContent.trim() || '과제 시작';
  if (!saved) { ITEMS.unshift({ d: `${D0.getMonth() + 1}월 ${D0.getDate()}일`, t: title, s: '진행 중', m: $('#saveSum').innerText, c: '과제 얘기 이어서 하자. 목차는 몇 줄 썼어?' }); saved = true; }
  $('#saveTitle').contentEditable = 'false'; $('#editBtn').textContent = '수정';
  recSel = 0; openPanel('rec'); toast('기록에 저장했어요', $('#rec')); chips(DEFAULTS());
});
function renderSide() {
  const row = (it, i) => `<button class="si${i === recSel && $('#rec').classList.contains('on') ? ' on' : ''}" data-si="${i}"><b>${esc(it.t)}</b><small>${esc(it.d)}</small></button>`;
  $('#sideIng').innerHTML = ITEMS.map((it, i) => it.s === '진행 중' ? row(it, i) : '').join('');
  $('#sideDone').innerHTML = ITEMS.map((it, i) => it.s === '해결' ? row(it, i) : '').join('');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-si]'); if (!b) return; recSel = +b.dataset.si; openPanel('rec'); });
$('#sideClose').addEventListener('click', () => { document.body.classList.add('side-off'); });
$('#sideOpen').addEventListener('click', () => { document.body.classList.remove('side-off'); });
function renderList() {
  renderSide();
  const list = ITEMS.map((it, i) => [it, i]).filter(([it]) => filter === 'all' || it.s === filter);
  $('#items').innerHTML = list.map(([it, i]) =>
    `<button class="row${i === recSel ? ' on' : ''}" data-i="${i}"><span><b>${esc(it.t)}</b><small>${esc(it.d)}</small></span><i class="tag2${it.s === '해결' ? ' done' : ''}">${esc(it.s)}</i></button>` +
    (i === recSel ? `<div class="more"><span style="white-space:pre-line">${esc(it.m)}</span><button class="btn sec sm" data-cont="${i}">이어서 얘기하기</button></div>` : '')).join('') || '<div class="empty">아직 없어요</div>';
  $('#solved').textContent = ITEMS.filter(i => i.s === '해결').length + '개';
}
$('#items').addEventListener('click', e => {
  const c = e.target.closest('[data-cont]');
  if (c) { const it = ITEMS[+c.dataset.cont]; closePanels(); bai(it.c, '기본'); return; }
  const b = e.target.closest('.row'); if (!b) return; recSel = +b.dataset.i === recSel ? -1 : +b.dataset.i; renderList();
});
$('#filters').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; $$('#filters .chip').forEach(c => { c.classList.toggle('sel', c === b); c.classList.toggle('line', c !== b); }); renderList(); });
// 달력·일정 (일정은 이 브라우저에 저장)
const KEY = 'bai.desk.plans.v1', TODAY = new Date(); TODAY.setHours(0, 0, 0, 0);
const ymd = dt => `${dt.getFullYear()}-${dt.getMonth() + 1}-${dt.getDate()}`;
const WD = ['일', '월', '화', '수', '목', '금', '토'];
const md = dt => `${dt.getMonth() + 1}월 ${dt.getDate()}일 (${WD[dt.getDay()]})`;
const T_ORDER = t => { const m = t.match(/(오전|오후|밤|낮)?\s*(\d+)시(?:\s*(\d+)분| 반)?/); if (!m) return 0; let hh = +m[2] % 12; if (m[1] === '오후' || m[1] === '밤' || m[1] === '낮') hh += 12; return hh * 60 + (m[3] ? +m[3] : t.includes('반') ? 30 : 0); };
let plans;
try { plans = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { plans = null; }
if (!Array.isArray(plans) || Q.has('fresh')) { const d2 = new Date(TODAY); d2.setDate(d2.getDate() + 2); plans = [{ d: ymd(d2), t: '오후 3시', title: '면접 예상 질문 3개 소리 내어 말하기' }]; }
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(plans)); } catch {} };
const recDate = str => { const m = String(str).match(/(\d+)월 (\d+)일/); return m ? `${TODAY.getFullYear()}-${+m[1]}-${+m[2]}` : ''; };
let calM = new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), selD = new Date(TODAY);
function renderCal() {
  $('#calMonth').textContent = `${calM.getFullYear() !== TODAY.getFullYear() ? calM.getFullYear() + '년 ' : ''}${calM.getMonth() + 1}월`;
  const first = calM.getDay(), days = new Date(calM.getFullYear(), calM.getMonth() + 1, 0).getDate();
  let h = WD.map(w => `<span class="wd">${w}</span>`).join('');
  for (let i = 0; i < first; i++) h += '<button class="out" tabindex="-1" aria-hidden="true"></button>';
  for (let day = 1; day <= days; day++) {
    const dt = new Date(calM.getFullYear(), calM.getMonth(), day), k = ymd(dt);
    const worry = ITEMS.some(it => recDate(it.d) === k), plan = plans.some(p => p.d === k);
    const cls = [k === ymd(TODAY) ? 'today' : '', k === ymd(selD) ? 'sel' : ''].join(' ');
    h += `<button class="${cls}" data-day="${day}" aria-label="${md(dt)}${worry ? ', 고민 있음' : ''}${plan ? ', 일정 있음' : ''}">${day}<span class="pts">${worry ? '<i></i>' : ''}${plan ? '<i class="plan"></i>' : ''}</span></button>`;
  }
  $('#calGrid').innerHTML = h; renderDay();
}
function renderDay() {
  const k = ymd(selD); $('#dayHead').textContent = md(selD);
  const ws = ITEMS.filter(it => recDate(it.d) === k).map(it => `<div class="item"><div><b>${esc(it.t)}</b><small>고민 기록</small></div><i class="tag2${it.s === '해결' ? ' done' : ''}">${esc(it.s)}</i></div>`);
  const ps = plans.map((p, i) => [p, i]).filter(([p]) => p.d === k).sort((a, b) => T_ORDER(a[0].t) - T_ORDER(b[0].t)).map(([p, i]) =>
    `<div class="item"><div><b>${esc(p.title)}</b><small>${esc(p.t)}${p.from ? ' · ' + esc(p.from) : ''}</small></div><button class="x" data-del="${i}" aria-label="${esc(p.title)} 지우기"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button></div>`);
  $('#dayItems').innerHTML = [...ws, ...ps].join('') || '<p class="muted">이날은 아직 없어요.</p>';
}
$('#viewSw').addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (!b) return; const cal = b.dataset.v === 'cal'; $$('#viewSw .chip').forEach(c => { c.classList.toggle('sel', c === b); c.classList.toggle('line', c !== b); }); $('#calView').hidden = !cal; $('#listView').hidden = cal; if (cal) renderCal(); });
$('#calPrev').onclick = () => { calM = new Date(calM.getFullYear(), calM.getMonth() - 1, 1); renderCal(); };
$('#calNext').onclick = () => { calM = new Date(calM.getFullYear(), calM.getMonth() + 1, 1); renderCal(); };
$('#calGrid').addEventListener('click', e => { const b = e.target.closest('[data-day]'); if (!b) return; selD = new Date(calM.getFullYear(), calM.getMonth(), +b.dataset.day); renderCal(); });
$('#dayItems').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (!b) return; plans.splice(+b.dataset.del, 1); keep(); renderCal(); toast('일정을 지웠어요', $('#rec')); });
$('#planAdd').onclick = () => { $('#planDate').textContent = md(selD); $('#planText').value = ''; $('#planOv').classList.add('on'); setTimeout(() => $('#planText').focus(), 50); };
$('#planTime').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; $$('#planTime .chip').forEach(c => c.classList.toggle('sel', c === b)); });
$('#planCancel').onclick = () => $('#planOv').classList.remove('on');
$('#planSave').onclick = () => {
  const title = $('#planText').value.trim(); if (!title) { $('#planText').focus(); return; }
  const t = $('#planTime .sel').textContent;
  plans.push({ d: ymd(selD), t, title }); keep(); $('#planOv').classList.remove('on'); renderCal();
  toast(`${md(selD).replace(/ \(.\)$/, '')} ${t}에 바이가 먼저 물어볼게요`, $('#rec'));
};
function addFromAction(sel) {   // 작은 행동의 알림을 일정에도 넣는다
  const n = new Date(), when = new Date(TODAY); let t = sel;
  if (sel.includes('15분')) { const x = new Date(n.getTime() + 15 * 60000); when.setTime(new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()); const hh = x.getHours(); t = `${hh < 12 ? '오전' : hh < 21 ? '오후' : '밤'} ${hh % 12 || 12}시${x.getMinutes() ? ' ' + x.getMinutes() + '분' : ''}`; }
  else if (sel.includes('내일')) { when.setDate(when.getDate() + 1); t = '오전 9시'; }
  plans.push({ d: ymd(when), t, title: '15분만 목차 짜 보기', from: '작은 행동' }); keep();
}

// ---------------------------------------------------------------- 설정: 바이 모습(여자·남자), 표정 11개
const SAY = { 기본: '표정 눌러 봐. 다 보여 줄게.', 감음: '응, 듣고 있어.', 말하기: '그래서 무슨 일인데?', 흘김: '또 미뤘냐.', 웃음: '뭐야, 잘했네.', 윙크: '비밀로 해 줄게.', 졸림: '나도 좀 졸리네.', 시무룩: '…그 말은 좀 서운하다.', 진지: '이건 진지하게 말할게.', 놀람: '진짜? 그렇게까지?', 한숨: '하… 그래도 괜찮아.' };
const avSrc = n => `faces/av_${G === 'm' ? 'm_' : ''}${n}.webp`;
function renderFaces(sel = '기본') { $('#faceRow').innerHTML = FACES.map(n => `<button data-face-pick="${n}" class="${n === sel ? 'on' : ''}" aria-label="${n}"><img src="${avSrc(n)}" alt=""></button>`).join(''); }
$('#faceRow').addEventListener('click', e => {
  const b = e.target.closest('[data-face-pick]'); if (!b) return; const n = b.dataset.facePick;
  $$('#faceRow button').forEach(x => x.classList.toggle('on', x === b)); setFace(n, 5000); showBubble(say, SAY[n]);
});
function setLook(g) {
  G = g; placeSay(); $$('[data-pick] button').forEach(b => b.classList.toggle('on', b.dataset.g === g));
  const sel = $('#faceRow button.on'); renderFaces(sel ? sel.dataset.facePick : '기본');
}
document.addEventListener('click', e => { const b = e.target.closest('[data-pick] button'); if (b) { setLook(b.dataset.g); wave(); } });
// 목소리 (실시간 바이와 같은 목록). 고르면 바이가 그 목소리로 한마디
const VOICES = [['sunhi', '선희'], ['sunhi_low', '선희 낮게'], ['sunhi_fast', '선희 빠르게'], ['ava', '에바'], ['emma', '엠마'], ['hyunsu', '현수'], ['injoon', '인준']];
const VOICES_G = [['despina', '데스피나'], ['callirrhoe', '칼리로에'], ['sulafat', '술라팟'], ['kore', '코레'], ['gacrux', '가크룩스'], ['vindemiatrix', '빈데미아트릭스']];
let voice = 'sunhi';
function renderVoices() {
  const chip = ([id, n]) => `<button class="chip${id === voice ? ' sel' : ''}" data-voice="${id}" aria-pressed="${id === voice}">${n}</button>`;
  $('#voiceRow').innerHTML = VOICES.map(chip).join(''); $('#voiceRowG').innerHTML = VOICES_G.map(chip).join('');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-voice]'); if (!b) return;
  voice = b.dataset.voice; renderVoices(); showBubble(say, `${b.textContent} 목소리로 할게. 어때?`); setFace('웃음', 3000);
});
$('#seriousPrev').addEventListener('click', () => { closePanels(); enterSerious(); });

// ---------------------------------------------------------------- 진지 모드
function enterSerious() { serious = true; closePanels(); quick.innerHTML = ''; document.body.classList.add('serious'); setFace('진지'); }
function leaveSerious() { serious = false; document.body.classList.remove('serious'); setFace('기본'); $('#sNote').textContent = ''; chips(DEFAULTS()); }
$('#callBtn').addEventListener('click', () => { $('#sNote').textContent = '휴대폰에서 누르면 109로 바로 전화가 걸려요. 24시간, 무료예요.'; });
$('#trustBtn').addEventListener('click', () => { $('#sNote').textContent = '휴대폰에서 누르면 문자 앱이 열려 믿는 사람에게 바로 연락할 수 있어요.'; });
$('#backBtn').addEventListener('click', leaveSerious);

// ---------------------------------------------------------------- 처음 시작(방) → 골목에서 인사
const GREET = () => { const h = hourNow(), hh = h % 12 || 12;
  return { 새벽: `새벽 ${hh}시인데 아직 깨어 있네.\n잠이 안 와?`, 아침: '아침이네. 밥은 먹고 나왔냐?\n오늘 뭐 있어?', 낮: '왔냐. 점심은 먹었고?\n오늘 뭐 하다 왔어?', 저녁: `저녁 ${hh}시네. 오늘 하루 어땠어?`, 밤: `밤 ${hh}시네. 또 혼자 끙끙대고 있었냐?\n무슨 일인데.` }[slotOf(h)]; };
function begin() {
  if (!document.body.classList.contains('start')) return;
  document.body.classList.remove('start'); $('#startP').classList.remove('on'); say.style.display = 'none';
  setTimeout(() => { wave(); const g = wbLine('인사') || GREET(); speak(g, '웃음'); add('bai', g); chips(['과제가 내일까지인데 아직 시작도 못 했어', '그냥 들어줘', '너 누구야']); armIdle(); }, 500);
}
$('#startBtn').addEventListener('click', begin); $('#skipBtn').addEventListener('click', begin);

window.D = { S, speak, bai, send, openPanel, closePanels, enterSerious, setLook, setFace, toast, showBubble, begin, renderCal, chips,
             listen() { $('#mic').click(); }, sel(i) { recSel = i; renderList(); } };
if (Q.has('side-off') || innerWidth < 1100) document.body.classList.add('side-off');
renderFaces(); renderVoices(); renderSide(); dayNight(); whenLabel(); setInterval(() => { dayNight(); whenLabel(); }, 30000);
Promise.all([loadSet(SETS.f), loadSet(SETS.m)]).then(() => {
  fit(); requestAnimationFrame(draw);
  if (Q.has('skip')) { begin(); return; }
  setTimeout(() => { wave(); speak('안녕, 나는 바이야. 굿바이에서\n네 고민을 끝까지 들어주는 AI 친구야.', '말하기'); }, 600);
});
