// אביבה בקו אחד. הקו נכנס מצד אחד כקו אדמה, הופך לפילה, וממשיך הלאה.
const Line = (() => {
  const rad = Math.PI / 180, mix = (a, b, t) => a + (b - a) * t, mixA = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  // קו חלק דרך נקודות
  function smooth(P, k = 9) { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)]; const D = (p, q) => Math.max(1e-3, Math.hypot(p[0] - q[0], p[1] - q[1]) ** .5), t1 = D(a, b), t2 = D(b, c), t3 = D(c, d);
    for (let j = 0; j < k; j++) { const u = j / k, u2 = u * u, u3 = u2 * u, r = [0, 1].map(m => { let m1 = i ? t2 * ((b[m] - a[m]) / t1 - (c[m] - a[m]) / (t1 + t2) + (c[m] - b[m]) / t2) : c[m] - b[m], m2 = i < P.length - 2 ? t2 * ((c[m] - b[m]) / t2 - (d[m] - b[m]) / (t2 + t3) + (d[m] - c[m]) / t3) : c[m] - b[m]; return (2 * u3 - 3 * u2 + 1) * b[m] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[m] + (u3 - u2) * m2; }); o.push(r); } } o.push(P[P.length - 1]); return o; }
  const EAR = { // נקודות האוזן ביחס לראש
    mid: [[388, 218], [440, 200], [505, 232], [524, 305], [500, 385], [452, 448], [416, 462], [398, 420], [378, 372], [362, 330]],
    up: [[384, 210], [446, 128], [542, 112], [600, 178], [588, 275], [524, 352], [452, 382], [412, 366], [382, 342], [362, 318]],
    down: [[392, 226], [428, 226], [458, 262], [470, 330], [466, 410], [448, 480], [424, 506], [404, 462], [386, 398], [366, 340]] };
  const TR = { rest: [104, 94, 88, 118], sad: [92, 84, 66, 38], up: [168, 228, 272, 232], reach: [142, 172, 178, 160], hold: [128, 150, 200, 238], soft: [108, 104, 112, 150] };
  const POSE = { head: 0, trunk: TR.rest, ear: [1, 0, 0], lift: 0, eye: 1, tail: 0, stretch: 1 };
  function leg(P, dx, lift) { // P: נקודות מלמעלה למטה. רגל שמתקדמת או מורמת
    return P.map(([x, y]) => { const w = Math.max(0, Math.min(1, (y - 540) / 220)), k = Math.sin(w * Math.PI) ; return [x + dx * w - lift * 46 * k - lift * 8 * w, y - lift * 92 * w]; }); }
  function build(q, walk, amp, breath) {
    const st = p => { const u = ((walk + p) % 1 + 1) % 1; return u < .62 ? [mix(-1, 1, u / .62) * 44 * amp, 0] : [mix(1, -1, (u - .62) / .38) * 44 * amp, Math.sin((u - .62) / .38 * Math.PI) * .42 * amp]; };
    const [hn, hnl] = st(0), [fn, fnl] = st(.25), [hf, hfl] = st(.5), [ff, ffl] = st(.75), by = breath * 3, bob = Math.sin(walk * Math.PI * 4) * 4 * amp;
    const c = Math.cos(q.head * rad), s = Math.sin(q.head * rad), H = ([x, y]) => { x -= 400; y -= 290; return [400 + x * c - y * s, 290 + x * s + y * c + bob]; };
    // חדק
    const n = 26, L = 372 * q.stretch / n, mid = [], ang = u => { const f = u * 3, i = Math.min(2, Math.floor(f)), t = f - i, e = t * t * (3 - 2 * t); return mix(q.trunk[i], q.trunk[i + 1], e * .5 + t * .5) + q.head * .55; };
    let [x, y] = H([252, 338]); const A = []; for (let i = 0; i <= n; i++) { mid.push([x, y]); A.push(ang(i / n)); x += Math.cos(A[i] * rad) * L; y += Math.sin(A[i] * rad) * L; }
    const wd = u => mix(44, 13, u ** .72), side = k => mid.map((p, i) => [p[0] + Math.cos((A[i] - 90 * k) * rad) * wd(i / n), p[1] + Math.sin((A[i] - 90 * k) * rad) * wd(i / n)]);
    const out = side(-1), inn = side(1), T = mid[n], ta = A[n];
    const tip = [[out[n][0] + Math.cos(ta * rad) * 9, out[n][1] + Math.sin(ta * rad) * 9], [T[0] + Math.cos(ta * rad) * 5, T[1] + Math.sin(ta * rad) * 5], [inn[n][0] + Math.cos(ta * rad) * 7, inn[n][1] + Math.sin(ta * rad) * 7]];
    const up = p => [p[0], p[1] + by + bob * .6];
    const main = [
      ...leg([[812, 758], [806, 700], [812, 640]], hn, hnl), ...[[842, 520], [862, 420], [842, 318], [776, 244], [680, 206], [590, 206], [512, 220], [450, 208]].map(up),
      ...[[392, 172], [340, 138], [286, 146], [244, 190], [216, 254]].map(H), ...out.filter((_, i) => i > 1 && i % 3 === 0), ...tip, ...inn.filter((_, i) => i % 3 === 0 && i > 3).reverse(),
      ...[[292, 398], [276, 424], [300, 440], [340, 428]].map(H), ...[[366, 470], [374, 540]].map(up),
      ...leg([[374, 640], [366, 710], [356, 752]], fn, Math.max(fnl, q.lift)), ...leg([[400, 764], [452, 758], [456, 700], [458, 640]], fn, Math.max(fnl, q.lift)),
      ...[[474, 578], [560, 594], [650, 584], [694, 566]].map(up), ...leg([[712, 640], [718, 700], [708, 752], [752, 764], [806, 760]], hn, hnl)];
    const E = EAR.mid.map((p, i) => [0, 1].map(k => p[k] * q.ear[0] + EAR.up[i][k] * q.ear[1] + EAR.down[i][k] * q.ear[2]));
    const eye = q.eye > .5 ? [[296, 268], [308, 258], [322, 262], [328, 272]] : [[296, 266], [306, 275], [319, 276], [330, 268]];
    const far = [leg([[484, 590], [496, 650], [492, 712], [484, 752], [524, 762], [566, 756], [566, 700], [560, 650], [552, 596]], ff, ffl), leg([[618, 592], [634, 650], [630, 712], [620, 752], [660, 762], [698, 756], [700, 720]], hf, hfl)];
    const tw = q.tail * 26, tail = [[860, 392], [888, 440], [892 + tw * .5, 510], [884 + tw, 572], [890 + tw * 1.2, 604]].map(up);
    const dot = q.eye > .5 ? H([312, 270]) : null;
    return { main: smooth(main, 7), more: [smooth(E.map(H)), smooth(eye.map(H), 6), smooth(tail), smooth(far[0], 7), smooth(far[1], 7)], tip: T, ta, dot, foot: [404 + fn, 764] };
  }
  // בקבוק צהוב עם מכסה אדום. flat: אחרי שדרכו עליו
  function bottle(g, x, y, rot, flat, s, a) { g.save(); g.globalAlpha *= a; g.translate(x, y); g.rotate(rot); const h = mix(1, .24, flat), w = mix(1, 2.3, flat); g.scale(s, s); const B = [[-24, 6], [-26, 60], [-22, 96], [0, 100], [22, 96], [26, 60], [24, 6], [14, -8], [-14, -8], [-24, 6]].map(([p, q]) => [p * w, 100 - (100 - q) * h]), C = [[-13, -10], [-15, -34], [0, -38], [15, -34], [13, -10]].map(([p, q]) => [p * mix(1, 1.1, flat) + flat * 78, 100 - (100 - q) * mix(1, .24, flat)]);
    for (const [P, col] of [[B, '#ffd23e'], [C, '#e8412f']]) { const S = smooth(P, 7); g.beginPath(); S.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fillStyle = col; g.globalAlpha = a * .9; g.fill(); g.globalAlpha = a; g.strokeStyle = INK; g.stroke(); } g.restore(); }
  const INK = '#1c1530';
  // חלק מקו, מ-a עד b (0 עד 1), כדי שהקו ירוץ
  function run(g, P, a, b) { if (b <= a) return null; let t = 0; const l = [0]; for (let i = 1; i < P.length; i++) l.push(t += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const A = a * t, B = b * t; let on = false, end = null; g.beginPath(); for (let i = 1; i < P.length; i++) { if (l[i] < A || l[i - 1] > B) continue; const d = l[i] - l[i - 1] || 1, f = q => [mix(P[i - 1][0], P[i][0], q), mix(P[i - 1][1], P[i][1], q)]; if (!on) { g.moveTo(...f(Math.max(0, (A - l[i - 1]) / d))); on = true; } end = f(Math.min(1, (B - l[i - 1]) / d)); g.lineTo(...end); } g.stroke(); return end; }
  return { build, run, smooth, bottle, mix, mixA, TR, POSE, INK };
})();
