// 句の街の配置を組み立て、設計の決まりを守れているか検査する。node walk-mode/layout/town.js
// 出力: town-layout.json（draw.py が配置図にする）。計画段階の試算で、アプリはまだ読まない
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..');
global.window = {};
const CAT = ['執着・無明・悪','争い・諍い','病・老い・死後','家族・友人','身分・義務','経済・利益','天下・国家','修行・禅定・行持','倫理・日常・節制','真理・空・実在','因果・業・運命','言葉・認識・知','喜び・平和・幸福','救済・悟り・解脱'];
const E = [], SCHOOL = [];
for (let d = 81; d <= 96; d++) {
  (0, eval)(fs.readFileSync(path.join(ROOT, `db_${d}.js`), 'utf8'));
  SCHOOL.push(window['DB_' + d].title);
  window['DB_' + d].entries.forEach(e => E.push({ ...e, s: d - 81, anchor: d <= 82 }));
}
// ---- 時代帯（成立・活動年代の通説による仮の割当。計画書5章）
const ERA = ['前6〜前3世紀','前2〜後3世紀','4〜6世紀','7〜9世紀','10〜13世紀','14〜18世紀','19世紀〜現在'];
// 規則より先に見る、典籍ごとの直し。漢訳『法句経』は224年ごろの訳とされる。『観無量寿経』『般若心経』『華厳経』は成立に諸説がある。四十巻本は798年ごろの訳
const FIX = [[/モルトケ|ゲーテ|ガウス/, 6], [/^華厳経（四十/, 3], [/^法句経（漢訳/, 1], [/^(観無量寿経|般若心経|華厳経)/, 2], [/ボエティウス|ベネディクトゥス/, 2], [/ラービア|キンディー/, 3]];
const RULE = [
  [/ヘルメス文書|グノーシス/, 1], [/エメラルド/, 3], [/形成の書/, 2], [/カバラ/, 4], [/薔薇|パラケルスス|ベーメ/, 5],
  [/エピクテトス|アウレリウス|セネカ|プルタルコス|キケロ|ルクレティウス|ホラティウス|ウェルギリウス|プロティノス/, 1], [/アウグスティヌス/, 2],
  [/ヘーゲル|ショーペン|ニーチェ|マルクス|ダーウィン|ミル|スペンサー|ジェームズ|デューイ|エマーソン|ソロー/, 6],
  [/般若|法華経$|維摩|阿弥陀経|無量寿経$|龍樹/, 1], [/華厳経$|涅槃経|勝鬘|観無量寿|天親|智顗|吉蔵|慧遠|梵網|出曜|達磨|慧可|僧璨|賢愚|阿含|法句経/, 2],
  [/栄西|日蓮|歎異抄|永明|覚鑁|頼瑜|法然|親鸞|道元|明恵|雲門|無門関|碧巌録|従容録|十牛図|宏智|法集要頌/, 4], [/蓮如|一休|白隠/, 5], [/良寛/, 6],
];
for (const e of E) {
  const r = e.s > 0 && RULE.find(([p]) => p.test(e.典籍.replace(/（.*?）$/, m => /漢訳/.test(m) ? '' : m)));
  const fix = FIX.find(([p]) => p.test(e.典籍));
  e.era = e.s === 14 ? 6 : fix ? fix[1] : e.s === 15 ? 4 : r && !(e.s >= 3 && /般若/.test(e.典籍)) ? r[1] : [0, 2, 1, 3, 3, 3, 1, 3, 1, 0, 0, 0, 5, 5][e.s];
}
// 経典・人の束: 同じ典籍か同じ著者
const work = e => e.s === 9 ? e.典籍.split('・')[0] : e.s === 10 ? e.典籍.replace(/[0-9・].*/, '') : e.s === 7 ? 'コーラン' : e.s === 8 ? 'バガヴァッド・ギーター'
  : e.s === 6 ? e.典籍.replace(/[0-9:\-]+$/, '') : e.典籍.replace(/（.*/, '').replace(/『.*/, '') || e.典籍;
E.forEach(e => e.work = work(e));

// ---- 街区への割当: 句は1軒だけ。候補は元のカテゴリだけで、偏りが最小になる組を局所探索で選ぶ
const N = 14, cnt = Array(N).fill(0), anc = Array(N).fill(0);
for (const e of E) { e.d = e.cats[0]; cnt[e.d]++; if (e.anchor) anc[e.d]++; }
const cost = () => cnt.reduce((a, n) => a + n * n, 0) + 40 * anc.reduce((a, n) => a + (n - 5) ** 2, 0);
for (let go = true; go;) { go = false;
  for (const e of E) for (const c of e.cats) if (c !== e.d) {
    const o = e.d, b = cost(); cnt[o]--; cnt[c]++; if (e.anchor) { anc[o]--; anc[c]++; }
    if (cost() < b) { e.d = c; go = true; } else { cnt[o]++; cnt[c]--; if (e.anchor) { anc[o]++; anc[c]--; } }
  } }
// ---- 輪の順番: 隣どうしの街区が共有する句の数が最大になる並び（全探索と同じ結果になる動的計画法）
const co = CAT.map((_, a) => CAT.map((_, b) => a === b ? 0 : E.filter(e => e.cats.includes(a) && e.cats.includes(b)).length));
const F = 1 << (N - 1), dp = Array.from({ length: F }, () => new Int32Array(N - 1).fill(-1)), pv = Array.from({ length: F }, () => new Int8Array(N - 1));
for (let i = 0; i < N - 1; i++) dp[1 << i][i] = co[N - 1][i];
for (let m = 1; m < F; m++) for (let i = 0; i < N - 1; i++) if (dp[m][i] >= 0) for (let j = 0; j < N - 1; j++) if (!(m >> j & 1)) {
  const v = dp[m][i] + co[i][j], q = m | 1 << j; if (v > dp[q][j]) { dp[q][j] = v; pv[q][j] = i; } }
let bi = 0; for (let i = 1; i < N - 1; i++) if (dp[F - 1][i] + co[i][N - 1] > dp[F - 1][bi] + co[bi][N - 1]) bi = i;
const ringScore = dp[F - 1][bi] + co[bi][N - 1], ring = [N - 1]; for (let m = F - 1, i = bi; m;) { ring.push(i); const p = pv[m][i]; m ^= 1 << i; i = p; }

// ---- 街区の中の並び: 主題と言葉が近く、宗派の違う句を隣に置く
const bg = s => { const t = s.replace(/[、。…\s・]/g, ''); return new Set([...t].slice(1).map((c, i) => t[i] + c)); };
E.forEach(e => { e.t = new Set(e.主題.split('・')); e.b = bg(e.訳文 + e.主題); });
const jac = (a, b) => { let n = 0; for (const x of a) if (b.has(x)) n++; return n / (a.size + b.size - n || 1); };
const sim = (a, b) => jac(a.t, b.t) + jac(a.b, b.b) + .1 * jac(new Set(a.cats), new Set(b.cats));
const near = (a, b) => sim(a, b) - (a.s === b.s ? .25 : 0);
const seq = l => { if (l.length < 3) return l; let r = [l[0]], q = new Set(l.slice(1));
  while (q.size) { let b = null; for (const x of q) if (!b || near(r.at(-1), x) > near(r.at(-1), b)) b = x; r.push(b); q.delete(b); }
  for (let go = true; go;) { go = false; for (let i = 1; i < r.length - 1; i++) for (let j = i + 1; j < r.length; j++) {
    const z = r[j + 1], a = near(r[i - 1], r[i]) + (z ? near(r[j], z) : 0), b = near(r[i - 1], r[j]) + (z ? near(r[i], z) : 0);
    if (b > a + 1e-9) { r = [...r.slice(0, i), ...r.slice(i, j + 1).reverse(), ...r.slice(j + 1)]; go = true; } } }
  return r; };

// ---- 街区の形: k本の通りを奥の小道でつなぐ。店4列ごとに言葉のない「余白」を1マス
const RUN = 4, MAXROW = 11, dist = CAT.map((name, c) => {
  const A = E.filter(e => e.d === c && e.anchor), O = seq(E.filter(e => e.d === c && !e.anchor)), k = Math.max(2, Math.ceil(O.length / 2 / MAXROW));
  return { c, name, A, O, k, rows: Math.ceil(O.length / 2 / k), w: Math.max(4 * k, 10, A.length - k + 4) };
});
// 輪を上下に7つずつ分ける。幅の差が最小になる切り方
let cut = 0, gap = 1e9; for (let r = 0; r < N; r++) { const w = i => dist[ring[(r + i) % N]].w, d = Math.abs([0,1,2,3,4,5,6].reduce((a, i) => a + w(i) - w(i + 7), 0)); if (d < gap) { gap = d; cut = r; } }
const R = i => dist[ring[(cut + i) % N]], top = [0,1,2,3,4,5,6].map(R), bot = [13,12,11,10,9,8,7].map(R);
const P = new Map(), S = new Map(), key = (x, y) => x + ',' + y, streets = [], err = [];
const road = (x, y, k) => { const c = key(x, y); if (S.has(c)) err.push('道が店に重なる ' + c); const o = P.get(c); if (!o || k === 'plaza' || k === 'island') P.set(c, k); };
const shop = (x, y, e, f) => { const c = key(x, y); if (S.has(c) || P.has(c)) err.push('店が重なる ' + c); S.set(c, { e, f }); };
const W = Math.max(...[top, bot].map(l => l.reduce((a, d) => a + d.w, 0))) + 6 + 4, OFF = [0, 2, 1, 3, 1, 2, 0], HALF = 7;
for (const [l, dr] of [[top, 1], [bot, -1]]) {
  const slack = W - 4 - l.reduce((a, d) => a + d.w, 0); let x = 2;
  l.forEach((d, i) => { const g = i ? Math.floor(slack * i / 6) - Math.floor(slack * (i - 1) / 6) : 0; d.gap = g; x += g; d.x = x; d.dr = dr; d.y = dr * (HALF + OFF[i]); x += d.w; });
  l.forEach((d, i) => {
    const Y = j => d.y + dr * j, xs = Array.from({ length: d.k }, (_, j) => d.x + 1 + 4 * j); d.xs = xs;
    // 回遊路。街区の境で1〜2マス折れ、先を見通せなくする
    const x1 = d.x + d.w, n = l[i + 1], xe = n ? x1 + n.gap - 1 : x1 - 1;
    for (let a = i ? d.x : 0; a <= (n ? x1 : W - 1); a++) road(a, d.y, 'prom');
    if (n) { for (let b = Math.min(d.y, n.y); b <= Math.max(d.y, n.y); b++) road(x1, b, 'prom'); for (let a = x1; a <= n.x; a++) road(a, n.y, 'prom'); }
    // 通り
    const lines = []; for (let r = 0; r < d.rows; r++) { if (r && r % RUN === 0) lines.push(-1); lines.push(r); } if (d.rows <= RUN) lines.push(-1);
    d.pocket = 1 + lines.indexOf(-1); d.end = lines.length + 1;
    const O = [...d.O], per = Math.ceil(O.length / d.k);
    xs.forEach((sx, j) => { const q = O.slice(j * per, (j + 1) * per);
      lines.forEach((r, m) => { road(sx, Y(m + 1), r < 0 ? 'pocket' : 'street'); if (r < 0) return;
        for (const side of [-1, 1]) { const e = q.shift(); if (e) shop(sx + side, Y(m + 1), e, side < 0 ? 'E' : 'W'); } });
      if (q.length) err.push(d.name + ' に入りきらない句 ' + q.length);
      streets.push({ d: d.c, x: sx, y: d.y, dir: dr, len: d.end }); });
    for (let a = xs[0]; a <= xs.at(-1); a++) road(a, Y(d.end), 'lane');
    // 誘導店舗: まず通りの突き当たり、残りは回遊路の水辺側
    const A = [...d.A]; d.vacant = [];
    for (const sx of xs) { const e = A.shift(); if (e) shop(sx, Y(d.end + 1), e, dr > 0 ? 'S' : 'N'); else d.vacant.push([sx, Y(d.end + 1)]); }
    // 水辺の小広場 3×2
    d.px = d.x + (d.w >> 1) - 1; for (let a = 0; a < 3; a++) for (let b = 1; b <= 2; b++) road(d.px + a, d.y - dr * b, 'plaza');
    const free = []; for (let a = d.x; a < d.x + d.w; a++) if ((a < d.px || a > d.px + 2) && !P.has(key(a, d.y - dr))) free.push(a);
    if (A.length > free.length) err.push(d.name + ' の水辺に入りきらない ' + (A.length - free.length));
    A.forEach((e, j) => shop(free[Math.floor(j * free.length / A.length)], d.y - dr, e, dr > 0 ? 'N' : 'S'));
  });
}
for (const x of [0, W - 1]) for (let y = -HALF; y <= HALF; y++) road(x, y, y === 0 || Math.abs(y) === 5 ? 'pocket' : 'prom');
// ---- 裏道: 隣の街区どうしを余白の列でつなぐ
for (const l of [top, bot]) l.slice(1).forEach((b, i) => { const a = l[i], dr = a.dr, ya = a.y + dr * a.pocket, yb = b.y + dr * b.pocket, xa = a.xs.at(-1), xb = b.xs[0], j = a.x + a.w;
  for (let x = xa + 1; x <= j; x++) road(x, ya, 'alley'); for (let y = Math.min(ya, yb); y <= Math.max(ya, yb); y++) road(j, y, 'alley'); for (let x = j; x < xb; x++) road(x, yb, 'alley'); });
// ---- 橋: 輪では離れているが、句を多く共有する街区を結ぶ。交差しない組の中で共有が最大
const M = Array.from({ length: 8 }, () => Array(8).fill(0));
for (let i = 6; i >= 0; i--) for (let j = 6; j >= 0; j--) M[i][j] = Math.max(M[i + 1][j], M[i][j + 1], M[i + 1][j + 1] + (co[top[i].c][bot[j].c] >= 3 && !(i === j && i % 6 === 0) ? co[top[i].c][bot[j].c] : -99));
const bridges = []; for (let i = 0, j = 0; i < 7 && j < 7;) M[i][j] === M[i + 1][j] ? i++ : M[i][j] === M[i][j + 1] ? j++ : bridges.push([top[i++], bot[j++]]);
// 橋のマス。ほかの橋と交わらず、隣り合いもしない高さで折れる
const path3 = (a, b, t) => { const xa = a.px + 1, xb = b.px + 1, r = []; for (let y = a.y - 3; y >= t; y--) r.push([xa, y]); for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++) r.push([x, t]); for (let y = t; y >= b.y + 3; y--) r.push([xb, y]); return r; };
const used = []; bridges.forEach(([a, b], n) => { const xa = a.px + 1, xb = b.px + 1; let ym = 0;
  for (const t of [0, 2, -2, 4, -4, 1, -1, 3, -3]) if (!path3(a, b, t).some(([x, y]) => [[0,0],[1,0],[-1,0],[0,1],[0,-1]].some(([p, q]) => P.get(key(x + p, y + q)) === 'bridge'))) { ym = t; break; }
  used.push({ y: ym, a: Math.min(xa, xb), b: Math.max(xa, xb) });
  for (let y = a.y - 3; y >= ym; y--) road(xa, y, 'bridge'); for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++) road(x, ym, 'bridge'); for (let y = ym; y >= b.y + 3; y--) road(xb, y, 'bridge'); });
// 中央の島 6×4（3:2）。中央に最も近い橋の折れ目に置く
const mid = used.map((u, i) => [Math.abs((u.a + u.b) / 2 - W / 2), i]).sort((a, b) => a[0] - b[0])[0][1], ix = Math.round((used[mid].a + used[mid].b) / 2) - 3, iy = used[mid].y - 2;
for (let a = 0; a < 6; a++) for (let b = 0; b < 4; b++) road(ix + a, iy + b, 'island');
const gate = [-3, 0]; for (let x = -3; x < 0; x++) road(x, 0, 'gate');
// 橋の上には7歩以内ごとに東屋を置く
for (const [c, k] of P) if (k === 'bridge') { const q = [c], seen = new Set(q); let n = 0, hit = false; for (let i = 0; i < q.length && n < 5; i++, n++) for (const z of [[1,0],[-1,0],[0,1],[0,-1]].map(([a, b]) => { const [x, y] = q[i].split(',').map(Number); return key(x + a, y + b); })) if (P.has(z) && !seen.has(z)) { seen.add(z); q.push(z); if (['pocket', 'plaza', 'island'].includes(P.get(z))) hit = true; } if (!hit) P.set(c, 'pocket'); }
// 小広場の役: 気球・地下への階段・時代の舟の船着き場を輪に沿って配る
[...top, ...[...bot].reverse()].forEach((d, i) => d.role = ['気球', '舟', '階段'][i % 3]);

// ---- 検査
const nb = c => { const [x, y] = c.split(',').map(Number); return [[1,0],[-1,0],[0,1],[0,-1]].map(([a, b]) => key(x + a, y + b)).filter(k => P.has(k)); };
const bfs = s => { const d = new Map([[s, 0]]), q = [s]; for (const c of q) for (const n of nb(c)) if (!d.has(n)) { d.set(n, d.get(c) + 1); q.push(n); } return d; };
const wide = c => ['plaza', 'island'].includes(P.get(c)), hub = bfs(key(ix + 2, iy + 1)), FR = { E: [1, 0], W: [-1, 0], N: [0, 1], S: [0, -1] };
const front = c => { const [x, y] = c.split(',').map(Number), f = FR[S.get(c).f]; return key(x + f[0], y + f[1]); };
const line = (c, v, ok) => { let [x, y] = c.split(',').map(Number), n = 0; while (P.has(key(x + v[0], y + v[1])) && ok(key(x + v[0], y + v[1]))) { x += v[0]; y += v[1]; n++; } return n; };
const sight = Math.max(...[...P.keys()].flatMap(c => [[1,0],[0,1]].map(v => line(c, v, () => true) + 1)));
const plain = c => ['prom', 'lane', 'street', 'bridge', 'alley'].includes(P.get(c)) && nb(c).length === 2;
const dull = Math.max(...[...P.keys()].filter(plain).flatMap(c => [[1,0],[0,1]].map(v => line(c, v, plain) + 1)));
const cross = [...P.keys()].filter(c => nb(c).length === 4 && !wide(c) && !nb(c).some(wide)), dead = [...P.keys()].filter(c => nb(c).length === 1 && c !== key(...gate));
const pairs = dist.flatMap(d => d.O.slice(1).map((e, i) => [d.O[i], e])), avg = l => l.reduce((a, x) => a + x, 0) / l.length;
const rnd = dist.flatMap(d => d.O.flatMap((a, i) => d.O.slice(i + 1).map(b => sim(a, b))));
const xs = [...P.keys(), ...S.keys()].map(c => +c.split(',')[0]), ys = [...P.keys(), ...S.keys()].map(c => +c.split(',')[1]);
const works = {}; E.forEach(e => works[e.work] = (works[e.work] || 0) + 1);
const cell = CAT.map((_, c) => SCHOOL.map((_, s) => E.filter(e => e.s === s && e.cats.includes(c)).length)), cell2 = CAT.map((_, c) => ERA.map((_, t) => E.filter(e => e.era === t && e.cats.includes(c)).length));
const report = {
  句: E.length, 置いた店: S.size, 重複なし: new Set([...S.values()].map(s => s.e.id)).size === E.length, 重なり: err, 誘導店舗: E.filter(e => e.anchor).length, 道のマス: P.size,
  大きさ: [Math.max(...xs) - Math.min(...xs) + 1, Math.max(...ys) - Math.min(...ys) + 1], 全部つながる: hub.size === P.size, 店の前が道: [...S.keys()].every(c => P.has(front(c))),
  十字路: cross.length, 行き止まり: dead.length, 最長の見通し: sight, 変化のない直進: dull, 島から一番遠い: Math.max(...hub.values()),
  輪の共有: ringScore, 輪の順: [...top, ...[...bot].reverse()].map(d => d.name), 橋: bridges.map(([a, b]) => [a.name, b.name, co[a.c][b.c]]),
  隣の店の近さ: +avg(pairs.map(p => sim(...p))).toFixed(3), 無作為の近さ: +avg(rnd).toFixed(3), 隣が別の宗派: +avg(pairs.map(([a, b]) => +(a.s !== b.s))).toFixed(3),
  街区: dist.map(d => `${d.name} 誘導${d.A.length} 他${d.O.length} 通り${d.k}×${d.rows}列 空き${d.vacant.length} ${d.role}`),
  宗派と街区の空き: cell.flat().filter(n => !n).length, 時代と街区の空き: cell2.flat().filter(n => !n).length,
  時代: ERA.map((n, t) => `${n} ${E.filter(e => e.era === t).length}句 宗派${new Set(E.filter(e => e.era === t).map(e => e.s)).size}`),
  束: Object.keys(works).length, 束3句以上: Object.entries(works).filter(w => w[1] >= 3).sort((a, b) => b[1] - a[1]).map(w => w.join('')), 束1句: Object.values(works).filter(n => n === 1).length,
};
console.log(JSON.stringify(report, null, 1));
fs.writeFileSync(path.join(__dirname, 'town-layout.json'), JSON.stringify({
  cats: CAT, schools: SCHOOL, eras: ERA, size: [W, HALF], gate, island: [ix, iy, 6, 4], matrix: cell, eraMatrix: cell2,
  paths: [...P].map(([c, k]) => [...c.split(',').map(Number), k]),
  shops: [...S].map(([c, { e, f }]) => [...c.split(',').map(Number), f, e.id, e.d, e.s, e.era, +e.anchor]),
  districts: dist.map(d => ({ id: d.c, name: d.name, x: d.x, y: d.y, w: d.w, dir: d.dr, end: d.end, plaza: d.px, role: d.role, streets: d.xs, vacant: d.vacant })),
  bridges: bridges.map(([a, b]) => [a.c, b.c, co[a.c][b.c]]),
}));
