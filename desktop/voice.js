// 12/21 시연용: 서버 없이 브라우저만으로 바이 목소리(읽기)와 마이크(음성 인식).
// 학교 PC 크롬·엣지에서 웹 주소로 열면 된다. 엣지는 선희·인준(서버와 같은 목소리), 크롬은 구글 한국어 목소리.
// 마이크는 브라우저 음성 인식이라 인터넷이 필요하고, 처음 한 번 마이크 허용을 눌러야 한다.
(() => {
  const auto = navigator.webdriver || window.__talk !== undefined;   // 캡처·녹화 스크립트에서는 소리 내지 않음
  const synth = window.speechSynthesis;
  let kv = [];
  const load = () => { kv = synth ? synth.getVoices().filter(v => /^ko/i.test(v.lang)) : []; };
  if (synth) { load(); synth.onvoiceschanged = load; }
  let talking = false;
  const pickVoice = () => {
    const male = typeof G !== 'undefined' && G === 'm';
    const want = male ? /InJoon|인준/i : /SunHi|선희/i;
    return kv.find(v => want.test(v.name) && /Natural|Online/i.test(v.name)) || kv.find(v => want.test(v.name))
        || (male ? null : kv.find(v => /Google/i.test(v.name))) || kv[0] || null;
  };
  // 미리 받아 둔 선희·인준 mp3 (목소리_만들기.py, voices/manifest.js). 같은 글이면 이걸 튼다
  const norm = s => String(s).replace(/\s+/g, '');
  const hash = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return ('0000000' + h.toString(16)).slice(-8); };
  const HAVE = { f: new Set((window.VOICE_HAVE || {}).f || []), m: new Set((window.VOICE_HAVE || {}).m || []) };
  let audio = null;
  window.__voiceSay = text => {
    if (auto) return;
    if (synth) synth.cancel(); if (audio) { audio.pause(); audio = null; } stopRec();
    const g = typeof G !== 'undefined' && G === 'm' ? 'm' : 'f', k = hash(norm(text));
    if (HAVE[g].has(k)) {
      audio = new Audio(`voices/${g}/${k}.mp3`); talking = true;
      const end = () => { talking = false; audio = null; if (on) setTimeout(startRec, 300); };
      audio.onended = end; audio.onerror = end; audio.play().catch(end); return;
    }
    if (!synth) return;
    const u = new SpeechSynthesisUtterance(String(text).replace(/\n/g, ' '));
    u.lang = 'ko-KR'; u.rate = 1.05; u.voice = pickVoice();
    if (typeof G !== 'undefined' && G === 'm' && !(u.voice && /InJoon|인준/i.test(u.voice.name))) u.pitch = 0.8;
    talking = true;
    u.onend = u.onerror = () => { talking = false; if (on) setTimeout(startRec, 300); };
    synth.speak(u);
  };
  // 음성 인식
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, on = false, running = false;
  function startRec() {
    if (!on || talking || running || !SR) return;
    rec = new SR(); rec.lang = 'ko-KR'; rec.interimResults = false; rec.continuous = false; rec.maxAlternatives = 1;
    rec.onresult = e => { const t = e.results[0][0].transcript.trim(); if (t && window.D) window.D.send(t); };
    rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { on = false; if (window.D) window.D.showBubble(document.getElementById('say'), '마이크를 쓸 수 없어. 주소창 옆에서 마이크를 허용해 줘.'); } };
    rec.onend = () => { running = false; if (on && !talking) setTimeout(startRec, 250); };
    try { rec.start(); running = true; } catch (e) { running = false; }
  }
  function stopRec() { if (rec && running) { try { rec.abort(); } catch (e) {} } running = false; }
  window.__micToggle = state => {
    on = state;
    if (!SR && on) { if (window.D) window.D.showBubble(document.getElementById('say'), '이 브라우저는 음성 인식이 안 돼. 크롬이나 엣지에서 열어 줘.'); return; }
    if (on) { if (synth) synth.cancel(); if (audio) { audio.pause(); audio = null; } talking = false; startRec(); } else stopRec();
  };
})();
