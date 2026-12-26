// המהלך: לומדים את העיניים, מקשיבים, ובסוף מתגלה התמונה שהקול והעיניים יצרו יחד.
const wait = s => new Promise(r => setTimeout(r, s * 1000));
const S = { phase: 'idle', now: 0, run: 0, show: .55, goal: .55, glow: 0, seed: 3, shut: [], from: null, times: new Float32Array(1024), live: 1, wall: [], eye: [0, 0, 0], goalEye: [0, 0, 0], blinks: [], cum: null, seen: 0 };
let V, ac, voiceBuf, src, t0 = 0, bytes;

const load = (async () => {
  const [v, a] = await Promise.all([fetch('voice.json').then(r => r.json()), fetch('voice.mp3').then(r => { if (!r.ok) throw new Error('voice'); return r.arrayBuffer(); })]);
  V = v; bytes = a; Paint.load(v); Story.load(v); Colors.load(v); requestAnimationFrame(loop);
})();
load.then(() => { say(''); el('cam').disabled = el('ptr').disabled = false; }, e => { console.error(e); say(e.message === 'webgl2' ? 'הדפדפן הזה לא מציג את הצבעים. כדאי לפתוח בכרום במחשב.' : 'הטעינה נכשלה. כדאי לרענן את הדף.'); });

const say = t => { el('msg').textContent = t; };
const tell = t => { const h = el('line'); if (t) h.textContent = t; h.classList.toggle('on', !!t); };
async function sound() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {} if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); await load; voiceBuf = await ac.decodeAudioData(bytes); } await ac.resume(); }
let awake = null; async function stayOn() { try { awake = await navigator.wakeLock?.request('screen'); } catch (e) {} } // שהמסך של הטלפון לא ייכבה באמצע
function letSleep() { awake?.release?.().catch(() => {}); awake = null; }
function bell(at = 0, vol = .22) { // צליל רך: עכשיו אפשר לפקוח
  const t = ac.currentTime + at; for (const [f, a, d] of [[392, 1, 3.6], [784, .32, 2.4], [1177, .12, 1.5]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * a, t + .05); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .1); }
}
const heard = () => clamp(ac.currentTime - t0, 0, V.len);

// ---- ללמוד את העיניים של מי שיושב כאן ----
const median = a => a.sort((x, y) => x - y)[a.length >> 1];
async function sample(sec, run) { // אוספים מדידות חדשות. במחשב איטי ממשיכים עוד קצת עד שיש מספיק
  const a = []; let all = 0, seen = Eyes.last; const start = performance.now(), past = () => (performance.now() - start) / 1000;
  while (past() < sec || (all < 6 && past() < sec * 3)) { await wait(.05); if (run !== S.run) return null; if (Eyes.last !== seen) { seen = Eyes.last; all++; if (Eyes.face) a.push(Eyes.value); } }
  return a.length >= 3 && a.length > all * .5 ? median(a) : null;
}
async function learn(run) {
  Eyes.limit = 2; tell('להסתכל על המסך.'); await wait(1); const open = await sample(2.2, run); if (run !== S.run) return false; if (open === null) return 'face';
  tell('עכשיו לעצום עיניים. כשנשמע צליל, לפקוח.'); await wait(1.6); const shut = await sample(2.2, run); if (run !== S.run) return false; bell(); await wait(.9);
  Eyes.open = Eyes.base = open; const gap = shut === null ? 0 : shut - open;
  if (gap < .28) { Eyes.limit = Eyes.stay = 9; Eyes.wink = open + Math.max(.1, gap * .5); return 'ok'; } // משקפיים או אור שמסתירים: לא סופרים עצימה, כדי לא לטעות. מצמוצים וראש ממשיכים
  Eyes.limit = shut - gap * .22; Eyes.stay = shut - gap * .36; Eyes.wink = open + gap * .42; return 'ok';
}

async function begin(mode) {
  const run = ++S.run; el('cam').disabled = el('ptr').disabled = true; say('');
  try {
    const s = sound(); if (mode === 'camera') {
      try { say('מפעילה מצלמה'); await openCamera(); await loadEyes(); }
      catch (e) { console.error(e); closeCamera(); say(e.name === 'NotAllowedError' ? 'צריך לאשר את המצלמה כדי להתחיל. אם הדף נפתח בתוך וואטסאפ, לפתוח אותו בספארי או בכרום.' : 'לא הצלחתי להפעיל את המצלמה.'); return; }
    }
    await s; say(''); Object.assign(Eyes, { mode, value: 0, face: false, lost: 0, closed: false, since: 0, held: false, limit: .5, stay: .42, wink: .37, base: .1, open: .1, up: 0, tints: [], tint: null, onBlink: null }); S.goalEye = [0, 0, 0]; S.eye = [0, 0, 0]; Colors.reset(); S.blinks = []; S.open = 1; S.done = 0; Object.assign(Eyes, { head: [0, 0, 0], rest: null }); el('start').classList.add('off'); el('end').classList.remove('on'); el('stop').hidden = false; S.phase = 'learn'; stayOn(); S.goal = .10; S.live = 1;
    if (mode === 'camera') {
      const r = await learn(run); if (run !== S.run) return;
      if (r !== 'ok') { stop(); say('לא רואים פנים. לשבת מול המצלמה, שהאור יהיה מלפנים, ולנסות שוב.'); return; }
      tell('הסיפור מתחיל.');
    } else tell('כשעוצמים עיניים, ללחוץ ולהחזיק את העכבר. כשפוקחים, לשחרר.');
    await wait(mode === 'camera' ? 2.6 : 3.4); if (run !== S.run) return; tell('');
    S.shut = []; S.from = null; Eyes.closed = false; src = ac.createBufferSource(); src.buffer = voiceBuf; src.connect(ac.destination); t0 = ac.currentTime + .1; src.start(t0); Eyes.onBlink = () => { if (S.phase === 'listen') blinkAt(Math.max(0, heard() - .12)); }; S.phase = 'listen';
  } catch (e) { console.error(e); stop(); say('הקול לא נטען. כדאי לרענן את הדף.'); } finally { el('cam').disabled = el('ptr').disabled = false; }
}

// ---- הסוף: כל הסיפור בתמונה אחת. רגעים בעיניים עצומות מקבלים יותר מקום ----
const seenAt = t => Colors.trace.shut[clamp(t * 50 | 0, 0, Paint.size - 1)] < .5;
function compose() {
  const n = Paint.size, c = new Float32Array(n), sh = Colors.trace.shut; let sum = 0; for (let i = 0; i < n; i++) c[i] = sum += 1 + .5 * sh[i]; S.frac = t => c[clamp(t * 50 | 0, 0, n - 1)] / sum;
  let j = 0; for (let x = 0; x < 1024; x++) { while (j < n - 1 && c[j] < x / 1023 * sum) j++; S.times[1023 - x] = j / 50; }
  S.seed = 1 + [...S.blinks, ...S.shut.flat()].reduce((a, p, i) => a + p * (1.37 + i % 5 * .31), 0) % 40; Colors.fill(0, n, n - 1, S.eye); Colors.soften(3.2); S.pic = Colors.maps;
}
function makeArt() { S.art = Paint.still(2560, 1440, S.times, { ...S.pic, t: S.seed * 7, seed: S.seed, live: 0, show: 1, glow: 1 }); Story.strip(S.art.getContext('2d'), 2560, 1440, 1, seenAt, 6); }
// המצלמה יכולה לטעות בצבע. בוחרים את הנכון, והתמונה נצבעת מחדש מאותם מצמוצים ואותן תזוזות
function fixEyes(k) { S.eye = S.goalEye = palette(EYES[k].map(lin)); compose(); makeArt(); print(); showPic(true); S.wall.pop(); keep(); for (const b of el('fix').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.k === k); }
async function finish() {
  const run = S.run; S.phase = 'dark'; S.goal = 0; if (S.from !== null) { S.shut.push([S.from, V.len]); S.from = null; } const shut = Math.round(S.shut.reduce((a, [p, q]) => a + q - p, 0));
  bell(.5); await wait(2.4); if (run !== S.run) return; for (let i = 0; i < 60 && Eyes.closed; i++) { await wait(.1); if (i === 30) bell(); if (run !== S.run) return; } // מחכים שיפקחו
  closeCamera(); Eyes.mode = null; el('stop').hidden = true; S.eye = S.goalEye.slice(); compose(); S.still = false; S.live = 0; S.show = 0; S.goal = 1; S.phase = 'picture'; if (Paint.canvas.width > 1300) Paint.lighter();
  const T = Colors.trace, b = S.blinks.length; let way = 0; for (const q of [T.hx, T.hy]) { let lo = q[0], hi = q[0], dir = 0; for (let i = 0; i < Paint.size; i += 5) { const v = q[i]; if (dir >= 0) { hi = Math.max(hi, v); if (hi - v > .3) { dir = -1; lo = v; way++; } } if (dir <= 0) { lo = Math.min(lo, v); if (v - lo > .3) { dir = 1; hi = v; way++; } } } } // רק תזוזה ברורה, הלוך או חזור
  const list = []; if (way) list.push(way === 1 ? 'תזוזת ראש אחת' : `${way} תזוזות ראש`); if (b) list.push(b === 1 ? 'מצמוץ אחד' : `${b} מצמוצים`); if (shut > 1) list.push(`${shut} שניות בעיניים עצומות`); if (!list.length) list.push('ישיבה שקטה, בלי לזוז');
  await wait(10.5); if (run !== S.run) return; makeArt(); S.still = true; S.facts = list; el('who').value = ''; for (const b of el('fix').querySelectorAll('button')) b.setAttribute('aria-pressed', 'false'); print(); showPic(true); letSleep(); keep(); el('end').classList.add('on');
}
// ---- התוצר: דף אחד לכל מקשיב. התמונה, ומתחתיה פס שמראה מה עשו העיניים בכל נקודה שלה ----
const css = l => { const [L, a, b] = l, f = v => { v = clamp(v); return Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)); }, p = (L + .3963377774 * a + .2158037573 * b) ** 3, q = (L - .1055613458 * a - .0638541728 * b) ** 3, r = (L - .0894841775 * a - 1.291485548 * b) ** 3; return `rgb(${f(4.0767416621 * p - 3.3077115913 * q + .2309699292 * r)},${f(-1.2684380046 * p + 2.6097574011 * q - .3413193965 * r)},${f(-.0041960863 * p - .7034186147 * q + 1.707614701 * r)})`; };
function print() {
  const c = el('print'), g = c.getContext('2d'), W = c.width = 2800, H = c.height = 1960, M = 120, w = 2560; g.fillStyle = '#f7f2ea'; g.fillRect(0, 0, W, H); g.drawImage(S.art, M, M);
  const y = M + 1440 - 30; 
  const F = '"Frank Ruhl Libre","Times New Roman",serif', name = el('who').value.trim(); g.direction = 'rtl'; g.textAlign = 'right'; g.textBaseline = 'alphabetic'; g.fillStyle = '#2b2430'; g.font = `300 104px ${F}`; g.fillText(name ? `הקול של גלית, העיניים של ${name}` : 'הקול של גלית, העיניים של מי שמקשיב', W - M, y + 196, w);
  const row = y + 296; g.font = `300 46px ${F}`; let x = W - M; if (S.eye[0] > .3) { g.fillStyle = css([.62, S.eye[1], S.eye[2]]); g.beginPath(); g.arc(x - 20, row - 14, 20, 0, 7); g.fill(); g.fillStyle = '#2b2430'; g.fillText('צבע העיניים', x - 58, row); x -= g.measureText('צבע העיניים').width + 128; } g.fillText(S.facts.join('  ·  '), x, row);
  g.textAlign = 'left'; g.fillText(new Date().toLocaleDateString('he-IL'), M, row);
}
// תמונה רגילה על המסך, כדי שלחיצה ארוכה בטלפון (או קליק ימני במחשב) תציע שיתוף והעתקה
let picUrl = null, picWait = 0; function showPic(now) { clearTimeout(picWait); picWait = setTimeout(() => el('print').toBlob(b => { if (!b) return; const u = URL.createObjectURL(b); el('pic').src = u; ready = new File([b], 'aviva.jpg', { type: 'image/jpeg' }); if (picUrl) URL.revokeObjectURL(picUrl); picUrl = u; }, 'image/jpeg', .93), now ? 0 : 350); }
let saver = null; const canSave = window.claude?.use ? window.claude.use('downloads').then(d => (saver = d, !!d), () => false) : Promise.resolve(true);
// שליחה: בטלפון נפתח חלון השיתוף של הטלפון, ושם בוחרים וואטסאפ
let ready = null; const canSend = () => { try { return !!navigator.canShare?.({ files: [new File(['x'], 'x.jpg', { type: 'image/jpeg' })] }); } catch (e) { return false; } };
async function send() { if (!ready) return; try { await navigator.share({ files: [ready] }); } catch (e) { if (e.name !== 'AbortError') { console.error(e); el('how').textContent = 'השליחה לא נפתחה. אפשר לשמור את התמונה ולצרף אותה לשיחה.'; } } }
canSave.then(ok => { el('save').hidden = !ok; });
async function save() {
  const b = el('save'), name = el('who').value.trim().replace(/[^\p{L}\p{N} -]/gu, ''), filename = `הצבעים של ${name || 'מי שמקשיב'}.png`, data = await new Promise(r => el('print').toBlob(r, 'image/png'));
  try { if (saver) await saver.save({ filename, data }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; a.click(); } b.textContent = 'נשמר'; } catch (e) { console.error(e); b.textContent = 'לא נשמר, לנסות שוב'; }
  setTimeout(() => { b.textContent = 'לשמור את התמונה'; }, 2500);
}
function keep() { // מי שהקשיב לפני כן, רק כל עוד הדף פתוח
  const c = document.createElement('canvas'); c.width = 384; c.height = 216; c.getContext('2d').drawImage(S.art, 0, 0, 384, 216); S.wall.push(c); el('wall').replaceChildren(...(S.wall.length > 1 ? S.wall.slice(-6) : []));
}
function stop() { S.run++; letSleep(); try { src?.stop(); } catch (e) {} src = null; closeCamera(); Eyes.mode = null; tell(''); S.phase = 'idle'; S.live = 1; S.goal = .55; el('stop').hidden = true; el('end').classList.remove('on'); el('start').classList.remove('off'); }

// צבע העיניים כמו שנמדד, חזק יותר כדי שיראו אותו על כל המסך. הגוון נשאר הגוון שלהן
function palette(t) { const s = c => 255 * (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055), [, a, b] = Paint.toLab(t.map(s)), c = Math.hypot(a, b) || 1e-4, want = clamp(.055 + c * 1.1, .06, .125); return [clamp((c - .004) / .012), a / c * want, b / c * want]; }
function blinkAt(t) { S.blinks.push(t); Colors.blink(t); }

let was = 0, slowness = .016; function loop(ms) { requestAnimationFrame(loop); const raw = (ms - was) / 1000 || .016, dt = Math.min(.25, raw); was = ms; if (raw < .5) { slowness += (raw - slowness) * .05; if (slowness > .045 && S.phase !== 'picture') { Paint.lighter(); slowness = .02; } } step(dt); }
function step(dt) {
  S.now += dt; Paint.fit(innerWidth / innerHeight); readEyes(dt); let at;
  if (S.phase === 'listen') {
    at = heard(); if (Eyes.closed && S.from === null) S.from = Math.max(0, at - .45); if (!Eyes.closed && S.from !== null) { S.shut.push([S.from, at - .2]); S.from = null; }
    S.goal = 1; const i0 = Math.min(Paint.size - 1, Math.floor(at * 50)), k = 1 - Math.exp(-dt * 2.4), T = Colors.trace; S.open += ((Eyes.closed ? 0 : 1) - S.open) * k;
    const now = [1 - S.open, Eyes.head[0], Eyes.head[1], Eyes.head[2]]; ['shut', 'hx', 'hy', 'hz'].forEach((n, q) => { for (let i = S.done; i <= i0; i++) T[n][i] = now[q]; }); S.done = i0; if (Eyes.lost > 3) tell('לא רואים את הפנים.'); else if (Eyes.mode === 'camera' && el('line').classList.contains('on')) tell(''); if (at >= V.len) finish();
  } else at = S.phase === 'dark' ? V.len : 12 + (S.now * .55) % Math.max(1, V.len - 14);
  const slow = S.phase === 'picture' ? 1 / 8.5 : 0; S.show = slow && S.goal > S.show ? Math.min(S.goal, S.show + dt * slow) : S.show + (S.goal - S.show) * (1 - Math.exp(-dt * (S.goal < S.show ? 2.4 : 1.5)));
  if (Eyes.tint) S.goalEye = palette(Eyes.tint); for (let k = 0; k < 3; k++) S.eye[k] += (S.goalEye[k] - S.eye[k]) * (1 - Math.exp(-dt * 1.2));
  const i = Math.floor(clamp(at, 0, V.len - .1) * 50); const e = S.phase === 'listen' ? V.m[1][i] || 0 : .6; S.glow += (e - S.glow) * (1 - Math.exp(-dt * 2));
  if (S.live) { const span = 17 * clamp(innerWidth / innerHeight / 1.78, .5, 1); for (let x = 0; x < 1024; x++) S.times[x] = Math.max(0, at + .4 - x / 1023 * span); const heardNow = S.phase === 'listen' || S.phase === 'dark'; Colors.fill((at - 19) * 50, (at + 2) * 50, heardNow ? i : 1e9, S.eye); } // הקול נכנס משמאל, זז ימינה ונעלם
  if (S.phase !== 'picture' || S.show < 1 || !S.still) Paint.draw(S.times, { ...Colors.maps, t: S.live ? S.now : S.seed * 7, seed: S.live ? 3 : S.seed, live: S.live, show: S.show, glow: S.glow });
  const l = el('l'), d = Math.min(2, devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), g = l.getContext('2d'); if (l.width !== w || l.height !== h) { l.width = w; l.height = h; } g.clearRect(0, 0, w, h); l.style.opacity = S.phase === 'dark' ? S.show : 1;
  if (S.phase === 'listen' || S.phase === 'dark') Story.live(g, w, h, at, V.f[1][i] || 0, Math.max(2.4 * d, h * .0042)); else if (S.phase === 'picture') Story.strip(g, w, h, clamp(S.show * 1.25 - .2), seenAt, Math.max(1.1 * d, Math.min(h, w * .5625) * .0036));
}
el('cam').onclick = () => begin('camera'); el('ptr').onclick = () => begin('pointer'); el('stop').onclick = stop; el('next').onclick = stop; for (const b of el('fix').querySelectorAll('button')) b.onclick = () => fixEyes(b.dataset.k); el('save').onclick = save; if (canSend()) { el('send').hidden = false; el('send').onclick = send; el('save').className = 'q'; el('how').hidden = true; } el('who').oninput = () => { print(); showPic(); }; el('who').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); }; if (matchMedia('(pointer:coarse)').matches) { el('how').textContent = 'לשליחה בוואטסאפ: לחיצה ארוכה על התמונה, ואז שיתוף.'; }
addEventListener('pointerdown', e => { if (Eyes.mode === 'pointer' && !e.target.closest('button')) Eyes.held = true; }); for (const n of ['pointerup', 'pointercancel', 'blur']) addEventListener(n, () => { Eyes.held = false; });
addEventListener('keydown', e => { if (e.key === 'Escape' && S.phase !== 'idle') stop(); if (e.code === 'Space' && Eyes.mode === 'pointer') { Eyes.held = true; e.preventDefault(); } }); addEventListener('keyup', e => { if (e.code === 'Space') Eyes.held = false; });
document.addEventListener('visibilitychange', () => { if (document.hidden && ['learn', 'listen', 'dark'].includes(S.phase)) stop(); });
