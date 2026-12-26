// הפנים: תזוזות הראש, מתי ממצמצים, עד כמה העיניים עצומות, ומה הצבע שלהן. התמונה מהמצלמה נבדקת כאן בדפדפן, לא נשמרת ולא נשלחת.
const Eyes = { mode: null, value: 0, face: false, lost: 0, open: .1, limit: .5, closed: false, since: 0, held: false, finder: null, stream: null, last: 0, cost: 0, blink: 0, peak: 0, up: 0, tints: [], tint: null, onBlink: null, head: [0, 0, 0], rest: null, stay: .42, wink: .37, base: .1 };

async function loadEyes() {
  if (Eyes.finder) return; const lib = await import('./lib/vision_bundle.mjs'), url = f => new URL('lib/' + f, document.baseURI).href;
  if (!window.FACE_MODEL) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/face.js'; s.onload = ok; s.onerror = () => no(new Error('model')); document.head.append(s); });
  Eyes.finder = await lib.FaceLandmarker.createFromOptions({ wasmLoaderPath: url('vision_wasm_internal.js'), wasmBinaryPath: url('vision_wasm_internal.wasm') },
    { baseOptions: { modelAssetBuffer: Uint8Array.from(atob(window.FACE_MODEL), c => c.charCodeAt(0)), delegate: 'CPU' }, runningMode: 'IMAGE', numFaces: 1, outputFaceBlendshapes: true, minFaceDetectionConfidence: .4, minFacePresenceConfidence: .4 });
}
async function openCamera() { Eyes.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } } }); const v = document.getElementById('v'); v.srcObject = Eyes.stream; await v.play(); }
function closeCamera() { Eyes.stream?.getTracks().forEach(t => t.stop()); Eyes.stream = null; }

// הראש: צדדים, למעלה ולמטה, קרוב ורחוק, ביחס לאיך שיושבים בדרך כלל. גם תזוזה קטנה נחשבת, ורעד של המדידה לא
function headOf(P, ar) {
  const w = Math.hypot((P[454].x - P[234].x) * ar, P[454].y - P[234].y) || .2, cx = (P[454].x + P[234].x) / 2 * ar, cy = (P[10].y + P[152].y) / 2, turn = ((P[1].x * ar) - cx) / w, nod = (P[1].y - cy) / w, tilt = (P[263].y - P[33].y) / w, raw = [-(cx / .5 + turn * 1.6 + tilt * .8), -(cy / .5 + nod * 1.6), Math.log(w) * 2.2];
  if (!Eyes.rest) Eyes.rest = raw.slice(); const gain = [3.4, 4.2, 2.4]; for (let k = 0; k < 3; k++) { Eyes.rest[k] += (raw[k] - Eyes.rest[k]) * .004; let d = raw[k] - Eyes.rest[k]; d = Math.sign(d) * Math.max(0, Math.abs(d) - .012); Eyes.head[k] += (Math.tanh(d * gain[k]) - Eyes.head[k]) * .35; }
}
// מצמוץ: עלייה קצרה וירידה, פחות מחצי שנייה
function blinkOf(now) { const v = Eyes.value; Eyes.base += (v - Eyes.base) * (v > Eyes.base ? .03 : .3); const lim = Math.max(Eyes.wink, Eyes.base + .16); if (Eyes.value > lim) { if (!Eyes.up) Eyes.up = now; } else { if (Eyes.up && now - Eyes.up < 480) Eyes.onBlink?.(); Eyes.up = 0; } }

// צבע העיניים: פיקסלים מתוך הקשתית, ביחס ללובן העין באותה תמונה, כדי שצבע האור בחדר ישפיע פחות
const eyeCv = document.createElement('canvas'); eyeCv.width = 96; eyeCv.height = 48; const eyeCx = eyeCv.getContext('2d', { willReadFrequently: true });
const lin = c => (c /= 255) <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
// מהמדידה לצבע. המשקלים נלמדו מ-73 זוגות עיניים בתאורות שונות: בעיניים חומות הקשתית אדומה וכהה יותר ביחס ללובן
const EYES = { brown: [150, 88, 62], honey: [186, 124, 48], hazel: [150, 128, 62], green: [92, 138, 96], blue: [72, 128, 186] };
function real([gr, bg, l]) {
  const sig = x => 1 / (1 + Math.exp(-x)), mix = (a, c, t) => a.map((v, i) => v + (c[i] - v) * clamp(t)), brown = sig(-2.659 * gr - 1.564 * bg - 2.758 * l - 6.579), blue = sig(-.571 * gr + 3.079 * bg + .395 * l + .78);
  const light = mix(EYES.green, EYES.blue, (blue - .22) / .22), dark = mix(EYES.brown, EYES.honey, (l + 3.2) / 1.4); return (brown > .5 ? mix(EYES.hazel, dark, (brown - .5) / .14) : mix(EYES.hazel, light, (.5 - brown) / .14)).map(lin);
}
function readTint(v, P) {
  if (P.length < 478 || Eyes.tints.length > 160) return; const vw = v.videoWidth || v.naturalWidth || v.width, vh = v.videoHeight || v.naturalHeight || v.height;
  for (const [ic, a, b, top, bot] of [[468, 33, 133, 159, 145], [473, 362, 263, 386, 374]]) {
    const pt = i => [P[i].x * vw, P[i].y * vh], A = pt(a), B = pt(b), I = pt(ic), w = Math.hypot(A[0] - B[0], A[1] - B[1]); if (w < 14) continue;
    let r = 0; for (let k = 1; k <= 4; k++) { const q = pt(ic + k); r += Math.hypot(q[0] - I[0], q[1] - I[1]) / 4; }
    const x0 = (A[0] + B[0]) / 2 - w * .6, y0 = (A[1] + B[1]) / 2 - w * .3, z = 96 / (w * 1.2); eyeCx.drawImage(v, x0, y0, w * 1.2, w * .6, 0, 0, 96, 48);
    const D = eyeCx.getImageData(0, 0, 96, 48).data, cx = (I[0] - x0) * z, cy = (I[1] - y0) * z, R = r * z, t = (pt(top)[1] - y0) * z, d = (pt(bot)[1] - y0) * z, iris = [], white = [], pupil = [];
    for (let y = Math.max(0, Math.ceil(t + 1.5)); y < Math.min(48, d - 1); y++) for (let x = 0; x < 96; x++) {
      const q = Math.hypot(x - cx, y - cy) / R, i = (y * 96 + x) * 4, c = [lin(D[i]), lin(D[i + 1]), lin(D[i + 2])], l = c[0] * .3 + c[1] * .59 + c[2] * .11;
      if (q < .30) pupil.push([l, c]); else if (q > .48 && q < .86) { if (y > cy - .15 * R) iris.push([l, c]); } else if (q > 1.15 && q < 1.9 && Math.abs(y - (t + d) / 2) < (d - t) * .25) white.push([l, c]);
    }
    if (iris.length < 15 || white.length < 8) continue; iris.sort((p, q) => p[0] - q[0]); white.sort((p, q) => q[0] - p[0]);
    const mean = l => [0, 1, 2].map(k => l.reduce((s, p) => s + p[1][k], 0) / l.length), c = mean(iris.slice(iris.length * .25 | 0, Math.ceil(iris.length * .7))), n = mean(white.slice(0, Math.ceil(white.length * .35))); // בלי האישון ובלי ההשתקפויות
    // האישון שחור. כל אור שרואים בו הוא השתקפות של המסך או של המשקפיים, ולכן מחסירים אותו מהכול
    if (pupil.length < 6) continue; pupil.sort((p, q) => p[0] - q[0]); const k0 = mean(pupil.slice(0, Math.ceil(pupil.length * .5)));
const ir = c.map((x, k) => Math.max(.0015, x - k0[k])), wh = n.map((x, k) => Math.max(.01, x - k0[k])), lum = a => a[0] * .3 + a[1] * .59 + a[2] * .11, ln = Math.log; Eyes.tints.push([ln(ir[1] / ir[0]) - ln(wh[1] / wh[0]), ln(ir[2] / ir[1]) - ln(wh[2] / wh[1]), ln(lum(ir) / lum(wh))].map(v => clamp(v, -4, 4)));
  }
  if (Eyes.tints.length >= 6 && Eyes.tints.length % 4 < 2) { const m = k => { const l = Eyes.tints.map(t => t[k]).sort((p, q) => p - q); const q = l.length >> 2, mid = l.slice(q, l.length - q); return mid.reduce((x, y) => x + y, 0) / mid.length; }; Eyes.tint = real([m(0), m(1), m(2)]); }
}

function readEyes(dt) {
  if (Eyes.mode === 'camera') {
    const v = document.getElementById('v'), now = performance.now();
    if (Eyes.finder && v.readyState >= 2 && now - Eyes.last > Math.max(45, Eyes.cost * 1.6)) {
      Eyes.last = now; const r = Eyes.finder.detect(v), b = r.faceBlendshapes?.[0]?.categories; Eyes.cost = performance.now() - now; Eyes.face = !!b;
      if (b) { const g = n => b.find(c => c.categoryName === n)?.score ?? 0; Eyes.value = (g('eyeBlinkLeft') + g('eyeBlinkRight')) / 2; Eyes.lost = 0; blinkOf(now); headOf(r.faceLandmarks[0], v.videoWidth / v.videoHeight || 1.6); if (Eyes.value < Eyes.open + .12) try { readTint(v, r.faceLandmarks[0]); } catch (e) { Eyes.tints.length || console.warn(e.message); } }
    }
    if (!Eyes.face) Eyes.lost += dt;
  } else Eyes.value = Eyes.held ? 1 : 0;
  // עצומות = קרוב למה שנמדד כשביקשנו לעצום. עפעף נמוך, כמו בהסתכלות למטה אל טלפון, לא נחשב.
  // מצמוץ קצר לא נחשב. רק עיניים שנשארות עצומות
  const now = Eyes.lost > (Eyes.closed ? 5 : 1.5) ? false : Eyes.closed ? Eyes.value > Eyes.stay : Eyes.value > Eyes.limit;
  Eyes.since = now === Eyes.closed ? 0 : Eyes.since + dt; if (Eyes.since > (Eyes.closed ? .22 : .45)) { Eyes.closed = now; Eyes.since = 0; }
}
