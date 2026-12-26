// מה קובע כל פס:  הקול = בהירות וגובה.  הראש = גוון, גובה וגודל.  מצמוץ = מחליף משפחת צבע.  עיניים עצומות = צבעי הקול בלבד.
const Colors = (() => {
  const VOICE = [[58, 78, 150], [92, 132, 186], [150, 128, 186], [222, 128, 140], [246, 158, 112], [252, 208, 128]].map(c => Paint.toLab(c)), mix = (a, b, t) => a + (b - a) * t;
  const FAMILY = [0, .62, -.55, 0, 2.7, -.95, .3, 1.05]; // כמה הגוון זז מצבע העיניים אחרי כל מצמוץ. הרביעי הוא הצבע המנוגד
  let V, n, rankS, K, Q; const trace = { shut: null, from: null, to: null, k: null, hx: null, hy: null, hz: null };
  function load(v) {
    V = v; n = v.s[0].length; const sl = [...v.s[0]].sort((a, b) => a - b); rankS = x => { let a = 0, b = n; while (a < b) { const c = a + b >> 1; sl[c] < x ? a = c + 1 : b = c; } return a / n; }; K = new Float32Array(n * 4); Q = new Float32Array(n * 4); reset();
  }
  function reset() { if (Q) Q.fill(0); for (const k in trace) trace[k] = new Float32Array(n); }
  const rot = ([a, b], h) => [a * Math.cos(h) - b * Math.sin(h), a * Math.sin(h) + b * Math.cos(h)];
  function voice(p) { const q = clamp(p) * 4.999, i = q | 0; return VOICE[i].map((v, k) => mix(v, VOICE[i + 1][k], q - i)); }
  // צבע של רגע אחד. kind 0: משפחת צבע העיניים, 1: צבעי הקול
  function at(i, kind, eye, wob, slow) {
    i = clamp(i | 0, 0, n - 1); const p = rankS(slow), shut = trace.shut[i], hx = trace.hx[i], v = voice(p + wob * .3), L = mix(.46, .90, clamp(p * .85 + .08 + wob * .28));
    let c = [mix(v[0], L, .35), ...rot([v[1] * 1.05, v[2] * 1.05], hx * (1 - shut) * .6)];
    if (!kind && eye[0] > .05) { const h = hx * .85 + wob * .3, u = rot([eye[1], eye[2]], trace.from[i] + h), v2 = rot([eye[1], eye[2]], trace.to[i] + h), kk = trace.k[i], r = [mix(u[0], v2[0], kk), mix(u[1], v2[1], kk)], g = eye[0] * (1 - shut) * .92, f = 1.12 - Math.abs(L - .68) * .9; c = [mix(c[0], L, g), mix(c[1], r[0] * f, g), mix(c[2], r[1] * f, g)]; }
    return c;
  }
  // צבע לכל רגע בסיפור, מ-from עד to. אחרי הרגע האחרון שנמדד ממשיך המצב הנוכחי
  function fill(from, to, last, eye) {
    for (let i = Math.max(0, from | 0), z = Math.min(n, to); i < z; i++) { const j = Math.min(i, last), slow = V.s[0][i], w = Math.sin(i / 50 * .55) * .5, a = at(j, 0, eye, w, slow), b = at(j, 1, eye, -w, slow); K.set([a[0], a[1], a[2], -trace.hy[j]], i * 4); Q[i * 4] = b[0]; Q[i * 4 + 1] = b[1]; Q[i * 4 + 2] = b[2]; }
  }
  function blink(t) { const c = blink.n = (blink.n || 0) + 1, to = FAMILY[c % FAMILY.length], from = FAMILY[(c - 1) % FAMILY.length]; for (let i = Math.max(0, t * 50 | 0); i < n; i++) { const k = clamp((i / 50 - t) / 1.6); trace.from[i] = from; trace.to[i] = to; trace.k[i] = k * k * (3 - 2 * k); }
    for (let i = Math.max(0, (t - .5) * 50 | 0); i < Math.min(n, (t + .5) * 50); i++) Q[i * 4 + 3] = Math.min(1, Q[i * 4 + 3] + Math.exp(-.5 * ((i / 50 - t) / .11) ** 2)); }
  // לתמונה הסופית: אותם צבעים, ברוחב נדיב יותר, כדי שהפסים יהיו רכים ולא צפופים
  function soften(sec) { const w = Math.round(sec * 25); for (const M of [K, Q]) for (let p = 0; p < 2; p++) for (let c = 0; c < 3; c++) { const a = new Float64Array(n + 1); for (let i = 0; i < n; i++) a[i + 1] = a[i] + M[i * 4 + c]; for (let i = 0; i < n; i++) { const x = Math.max(0, i - w), y = Math.min(n, i + w + 1); M[i * 4 + c] = (a[y] - a[x]) / (y - x); } } }
  return { load, soften, reset() { reset(); blink.n = 0; }, trace, fill, blink, get maps() { return { K, Q }; } };
})();
