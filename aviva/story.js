// מה אביבה עושה, לפי השניות בהקלטה. כל שורה: [שנייה בהקלטה, ערך חדש, כמה זמן לוקח להגיע אליו]
const Story = (() => {
  const { TR, mix, mixA } = Line, U = [0, 1, 0], M = [1, 0, 0], D = [0, 0, 1], big = [.35, .65, 0], ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const T = {
    x: [[-1, 230, 0], [145.7, 0, 3.0], [188.2, 'foot', 3.2], [203, 'back', 2.6], [293.6, 470, 9], [386.7, 0, 9.4]],
    amp: [[-1, 0, 0], [145.7, 1, .3], [148.3, 0, .5], [188.2, 1, .3], [191, 0, .4], [203, .8, .3], [205, 0, .5], [386.7, .7, .4], [395.5, 0, .6]],
    trunk: [[-1, TR.rest, 0], [128.2, TR.soft, .8], [139.7, TR.up, 1.1], [145.2, TR.soft, 1.4], [172.4, TR.up, 1.1], [174.3, TR.reach, 1.2], [176.0, TR.hold, 1.0], [182.8, TR.reach, .5], [185, TR.rest, 1.4], [231, TR.soft, 1.2], [238.1, TR.sad, 2.2], [403, TR.rest, 1.8], [419.8, TR.reach, 2.4], [426.4, TR.soft, 1.8], [435, TR.up, 1.2], [453, TR.soft, 2], [463, TR.reach, 2.6]],
    ear: [[-1, M, 0], [128.2, big, .7], [139.7, U, .9], [145.2, M, 1.4], [172.4, big, 1], [182.8, M, 1], [198.4, big, .4], [231, [.6, 0, .4], 1.4], [239.6, D, 1.8], [403.6, [.35, 0, .65], 1.6], [411.7, M, 1.6], [431, U, 1.3], [453, M, 2], [463, big, 2]],
    head: [[-1, 0, 0], [128.2, 5, .7], [139.7, 9, 1], [145.2, 0, 1.4], [172.4, 7, 1], [176, 3, 1], [182.8, -4, .6], [189, -7, 1.5], [203, -2, 1.5], [231, -7, 1.4], [235.2, -15, 3], [403.3, -3, 1.8], [411.7, 2, 1.6], [433.6, 9, 1.1], [453, 1, 2]],
    eye: [[-1, 1, 0], [235.4, 0, .1], [403.8, 1, .1], [463.6, 0, .1]],
    lift: [[-1, 0, 0], [191.7, 1, .8], [193, 0, .25], [195.9, 1, .8], [197.7, 0, .22]],
    flat: [[-1, 0, 0], [193.1, .45, .16], [197.8, 1, .16]],
    draw: [[-1, 0, 0], [2.2, 1, 6.4]],
    far: [[-1, 0, 0], [293.6, 1, 9], [386.7, 0, 9.4]],
    // הלב: נמשך מהצד של גלית, עף אליה, ונשאר
    heart: [[-1, 0, 0], [426.7, 1, 2.6]], fly: [[-1, 0, 0], [429.4, 1, 3.4]] };
  let cuts, K = {}, B = {}, walkAt = [];
  const out = s => { if (s < 0) return -1; let last = 0; for (const [a, b, p] of cuts) { if (s < a) return p - .01; if (s <= b) return p + s - a; last = p + b - a; } return last; };
  const get = (k, t) => { const L = K[k]; let v = L[0][1]; for (const [a, w, d] of L) { if (t < a) break; const e = d ? ease((t - a) / d) : 1; v = Array.isArray(w) ? mixA(v, w, e) : mix(v, w, e); } return v; };
  function load(v) {
    cuts = v.cuts; for (const k in T) K[k] = T[k].map(([s, w, d]) => [out(s), w, d]);
    // הבקבוק: איפה הוא נלקח, איפה הוא נופל, ולאן הרגל צריכה להגיע
    const at = (tr, h) => Line.build({ ...Line.POSE, trunk: tr, head: h }, 0, 0, 0).tip; B.girl = at(TR.reach, 5); B.in = out(149.6); B.take = out(175.6); B.drop = out(183.0); B.gone = out(300);
    const fall = at(TR.reach, -1); B.floor = [fall[0] + 30, 700]; for (const L of [K.x]) for (const k of L) { if (k[1] === 'foot') k[1] = B.floor[0] - 404; if (k[1] === 'back') k[1] = B.back = B.floor[0] - 404 + 190; }
    let w = 0; walkAt = []; for (let i = 0; i < v.len * 20 + 20; i++) { walkAt.push(w); const a = i / 20; w += Math.abs(get('x', a + .05) - get('x', a)) / 230 * (get('amp', a) > .02 ? 1 : 0); }
  }
  function pose(t) { const q = { stretch: 1, tail: Math.sin(t * 2.1) * .5 }; for (const k of ['x', 'amp', 'trunk', 'ear', 'head', 'eye', 'lift', 'flat', 'draw', 'far', 'heart', 'fly']) q[k] = get(k, t); q.trunk = q.trunk.slice(); q.walk = walkAt[Math.min(walkAt.length - 1, Math.max(0, t * 20 | 0))] || 0;
    const wave = ease((t - out(436)) / .6) * (1 - ease((t - out(452.9)) / 1)), hi = ease((t - out(140.8)) / .6) * (1 - ease((t - out(145)) / .8)), s = Math.sin(t * 5.2) * (wave + hi * .6); q.trunk[1] += s * 7; q.trunk[2] += s * 17; q.trunk[3] += s * 30; q.tail += (wave + hi) * Math.sin(t * 7); if (q.eye > .5) for (const b of [3.1, 7.4]) if ((t + b) % 9 < .14) q.eye = 0; return q; }
  function ink(g, w) { g.strokeStyle = g.fillStyle = Line.INK; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; }

  // בזמן הסיפור. e: עוצמת הקול עכשיו, שמרעידה את קו האדמה
  function live(g, W, H, t, e, lw) {
    const q = pose(t); if (q.draw < .002 ) return; const s = Math.min(H, W * .72) * mix(.70, .52, q.far) / 764, f = Line.build(q, q.walk, q.amp, Math.sin(t * 1.7)), ox = W * .54 - 430 * s, oy = H * (W < H ? .80 : .885) - 764 * s, L = -ox / s - 30, R = (W - ox) / s + 30;
    g.save(); g.translate(ox, oy); g.scale(s, s); ink(g, lw / s);
    const X = q.x, gy = x => 764 + Math.sin(x * .021 + t * 5.5) * e * 7 + Math.sin(x * .0047 + 1) * 4, P = []; for (let x = R; x > X + 830; x -= 16) P.push([x, gy(x)]); const i0 = P.length; for (const p of f.main) P.push([p[0] + X, p[1]]); for (let x = X + 795; x > L; x -= 16) P.push([x, gy(x)]);
    Line.run(g, P, 0, q.draw); g.save(); g.translate(X, 0);
    const late = clamp((q.draw - .62) / .3); f.more.forEach((m, i) => Line.run(g, m, 0, clamp(late * 1.8 - i * .14))); if (f.dot && late > .9 ) { g.beginPath(); g.arc(...f.dot, 5, 0, 7); g.fill(); } g.restore();
    if (t > B.in && t < B.gone + 1.4) { const a = 1 - ease((t - B.gone) / 1.2); let p, r = 0; // הבקבוק
      if (t < B.take) { const k = ease((t - B.in) / 1.6); p = [mix(L - 60, B.girl[0], k), B.girl[1] + 34 + Math.sin(t * 1.5) * 4]; g.beginPath(); g.moveTo(L, p[1] + 120); g.bezierCurveTo(p[0] - 260, p[1] + 150, p[0] - 120, p[1] + 60, p[0] - 27, p[1] + 60); g.stroke(); }
      else if (t < B.drop) { p = [f.tip[0] + X - 4, f.tip[1] + 34]; r = Math.sin(t * 3) * .12; const k = 1 - ease((t - B.take) / .8); if (k > .01) { g.globalAlpha = k; g.beginPath(); g.moveTo(L, B.girl[1] + 154); g.bezierCurveTo(B.girl[0] - 300, B.girl[1] + 170, B.girl[0] - 160, B.girl[1] + 90, B.girl[0] - 40, B.girl[1] + 110); g.stroke(); g.globalAlpha = 1; } }
      else { const k = clamp((t - B.drop) / .62), h = B.girl[1] + 34; const l = clamp((t - B.drop - .62) / .4), y = k < 1 ? mix(h, B.floor[1] - 36, k * k) : B.floor[1] - 36 - Math.sin(l * Math.PI) * 34; p = [B.floor[0] + Math.max(0, q.x - B.back) * q.far, y]; r = (1 - q.flat) * Math.min(1, k + .001) * 0; }
      Line.bottle(g, p[0], p[1], r, q.flat, 1, a); const j = (t - out(197.85)) / 1.3; if (j > 0 && j < 1) { g.save(); ink(g, lw / s * 2.4); g.strokeStyle = '#ffd23e'; for (let i = 0; i < 9; i++) { const an = (198 + i * 18) * Math.PI / 180, d0 = 60 + 150 * Math.max(0, j - .14), d1 = 60 + 150 * j; const pt = d => [B.floor[0] + Math.cos(an) * d * 1.5, 750 + Math.sin(an) * d + 130 * (d - 60) ** 2 / 22500]; g.globalAlpha = 1 - j; g.beginPath(); g.moveTo(...pt(d0)); g.lineTo(...pt(d1)); g.stroke(); } g.restore(); } }
    if (q.heart > .001) { // הלב
      const e = ease(q.fly), x0 = -210, y0 = 330, to = [X + 640, 372 + Math.sin(t * 1.7) * 3], hx = mix(x0, to[0], e), hy = mix(y0, to[1], e) - Math.sin(e * Math.PI) * 360, beat = 1 + .05 * Math.max(0, Math.sin(t * 4.2)) * e, hs = mix(1.25, .8, e) * beat;
      heart(g, hx, hy, hs, clamp(q.heart * 1.5 - .5), lw / s, 1); if (q.fly < .5) { g.globalAlpha = 1 - clamp(q.fly * 5); const T = [[L, y0 + 190], [L + 90, y0 + 196], [x0 - 120, y0 + 150], [x0 - 30, y0 + 96], [x0, y0 + 66]]; Line.run(g, Line.smooth(T), clamp(q.fly * 5), clamp(q.heart * 2)); g.globalAlpha = 1; } }
    g.restore();
  }
  function heart(g, x, y, s, k, lw, a) { if (k <= 0) return; const P = Line.smooth([[0, 62], [-34, 34], [-62, 2], [-60, -34], [-34, -50], [-10, -40], [0, -18], [12, -42], [38, -50], [62, -30], [60, 4], [34, 36], [0, 62]], 8); g.save(); g.translate(x, y); g.scale(s, s); g.globalAlpha *= a; ink(g, lw / s); if (k > .6) { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.fillStyle = '#e8412f'; g.globalAlpha = a * clamp((k - .6) / .4) * .92; g.fill(); g.globalAlpha = a; } Line.run(g, P, 0, k); g.restore(); }

  // בתמונה הסופית: אותו קו עובר מימין לשמאל דרך חמישה רגעים. רגע שהיה בעיניים עצומות לא מצויר, נשאר ממנו רק הצבע
  const MOMENTS = [141.4, 176.9, 196.8, 241.6, 437.2];
  function strip(g, W, H, k, seenAt, lw) {
    const s = Math.min(H * .255, W * .1434) / 764, n = MOMENTS.length, P = [], parts = [], oy = H * .87 - 764 * s, G = x => H * .87 + Math.sin(x / W * 9) * H * .004; let x = W;
    MOMENTS.forEach((m, i) => { const t = out(m), c = W * [.875, .68, .47, .285, .1][i], q = pose(t), seen = seenAt(t); q.eye = i === 3 ? 0 : 1; const ox = c - 430 * s; if (!seen) return; const f = Line.build(q, q.walk, 0, 0), to = p => [p[0] * s + ox, p[1] * s + oy]; for (; x > ox + 815 * s; x -= 8) P.push([x, G(x)]); f.main.forEach(p => P.push(to(p))); x = ox + 800 * s; parts.push({ f, to, i, ox, end: 0, at: P.length }); });
    for (; x > -10; x -= 8) P.push([x, G(x)]); let tot = 0; const l = [0]; for (let i = 1; i < P.length; i++) l.push(tot += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    g.save(); ink(g, lw); Line.run(g, P, 0, k);
    for (const { f, to, i, at } of parts) { const u = clamp((k * tot - l[at - 1]) / (tot * .05) + (k >= 1 ? 1 : 0)); if (u <= 0) continue; f.more.forEach(m => Line.run(g, m.map(to), 0, u)); if (f.dot && i !== 3) { g.beginPath(); g.arc(...to(f.dot), 5 * s, 0, 7); g.fill(); }
      const b = i === 1 ? [to(f.tip)[0] - 4 * s, to(f.tip)[1] + 34 * s, .1, 0] : i === 2 ? [to([f.foot[0], 0])[0] - 20 * s, to([0, 664])[1], 0, .45] : i === 3 ? [to([200, 0])[0], to([0, 664])[1], 0, 1] : null; if (b) { g.lineWidth = lw / s; Line.bottle(g, b[0], b[1], b[2], b[3], s, u); g.lineWidth = lw; } if (i === 4) heart(g, to([640, 0])[0], to([0, 372])[1], s * .95, u, lw, 1); }
    g.restore();
  }
  return { load, live, strip, out, pose };
})();
