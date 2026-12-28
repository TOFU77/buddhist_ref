# raw/ の原本から、街と店の中で使う絵と、切り出し位置の一覧 sprites.json を ready/ に作る。py walk-mode/assets/prepare.py
# 12色への減色はまだしていない。dog.webp は univ-dept-browse/assets/mascot/dog/ の写し
import json, pathlib
import numpy as np
from PIL import Image
H = pathlib.Path(__file__).resolve().parent; RAW, OUT = H/'raw', H/'ready'; OUT.mkdir(exist_ok=True)
GRID = {'facade_1': (2, 2), 'facade_2': (2, 2), 'facade_3': (2, 2), 'facade_4': (2, 2), 'facade_5': (2, 2), 'back': (2, 2), 'landmarks': (2, 2), 'props': (4, 4), 'room_props': (4, 4), 'verse_1': (4, 2), 'verse_2': (4, 2), 'transport': (2, 2), 'under_props': (4, 4), 'icon_cat': (4, 4), 'ox_cart': (4, 4)}
BED = np.array([190, 210, 179]); M = {}
def cuts(al, k, c, ax):   # 升目の境目を、絵のない列（行）に寄せる
    p = al.sum(ax); o = [0]
    for i in range(1, k): m = round(i*c); r = range(max(0, m-40), min(len(p), m+41)); o.append(min(r, key=lambda v: (p[v] > 0, p[v], abs(v-m))))
    return o + [len(p)]
def clean(a):   # 離れ小島のごみを消す
    al = a[..., 3] > 40; h, w = al.shape; S = 8; g = np.add.reduceat(np.add.reduceat(al, range(0, h, S), 0), range(0, w, S), 1) > 0
    seen = np.zeros_like(g, int); n = 0; size = {}
    for y, x in zip(*np.where(g)):
        if seen[y, x]: continue
        n += 1; q = [(y, x)]; seen[y, x] = n
        for b, c in q:
            for d in range(-1, 2):
                for e in range(-1, 2):
                    p = (b+d, c+e)
                    if 0 <= p[0] < g.shape[0] and 0 <= p[1] < g.shape[1] and g[p] and not seen[p]: seen[p] = n; q.append(p)
        size[n] = len(q)
    big = [k for k, v in size.items() if v >= max(size.values())*.02]; keep = np.isin(seen, big).repeat(S, 0).repeat(S, 1)[:h, :w]; a[~keep] = 0; return a
def panel(p, need):   # 看板や札の無地の面。札の色が横に長く続く行のまとまり
    ok = (p[..., 3] > 200) & (np.abs(p[..., :3].astype(int)-BED).max(-1) < 30); L = []
    for y, r in enumerate(ok):
        d = np.flatnonzero(np.diff(np.concatenate(([0], r, [0])))); s, e = d[::2], d[1::2]
        if len(s) and (e-s).max() >= need: i = (e-s).argmax(); L.append((y, s[i], e[i]))
    g = max(np.split(np.array(L), np.where(np.diff([l[0] for l in L]) > 3)[0]+1), key=len); x0, x1 = int(np.percentile(g[:, 1], 80)), int(np.percentile(g[:, 2], 20))
    return [x0, int(g[0, 0]), x1-x0, int(g[-1, 0]-g[0, 0]+1)]
for n, (kx, ky) in GRID.items():
    a = np.array(Image.open(RAW/f'{n}.png').convert('RGBA')); op = a[..., 3] > 40; h, w = op.shape; Y = cuts(op, ky, h/ky, 1); L = []
    for r in range(ky):
        X = cuts(op[Y[r]:Y[r+1]], kx, w/kx, 0)
        for q in range(kx):
            c = clean(a[Y[r]:Y[r+1], X[q]:X[q+1]].copy()); ys, xs = np.where(c[..., 3] > 40); c = c[ys.min():ys.max()+1, xs.min():xs.max()+1]; e = {'w': c.shape[1], 'h': c.shape[0]}
            if n[:6] == 'facade': e['sign'] = panel(c, 300)
            if n[:5] == 'verse': e['sign'] = panel(c, 120)
            if n == 'landmarks' and not L: e['sign'] = panel(c, 180)
            L.append((c, e))
    W = max(e['w'] for _, e in L)+4; T = max(e['h'] for _, e in L)+4; s = np.zeros((T*ky, W*kx, 4), 'uint8')
    for i, (c, e) in enumerate(L): x, y = i % kx*W+2, i//kx*T+2; s[y:y+e['h'], x:x+e['w']] = c; e['x'], e['y'] = x, y
    Image.fromarray(s).save(OUT/f'{n}.webp', quality=88, method=4); M[n] = [e for _, e in L]
def seamless(t, b=48):   # 端どうしを重ねて、並べたときの継ぎ目を消す
    t = t.astype(float)
    for _ in (0, 1):
        w = t.shape[1]; f = np.linspace(0, 1, b)[None, :, None]; o = t[:, :w-b].copy(); o[:, :b] = t[:, :b]*f+t[:, w-b:]*(1-f); t = o.transpose(1, 0, 2)
    return t.clip(0, 255).astype('uint8')
for f, N in {'tiles_1': ('sand', 'moss', 'pond', 'plank'), 'tiles_2': ('dirt', 'grass', 'u_floor', ''), 'under_wall': ('u_leaf', 'u_wave', 'u_geo', 'u_line'), 'wall_1': ('w_brick', 'w_timber', 'w_white', 'w_stone'), 'wall_2': ('w_tile', 'w_thatch', 'w_hedge', 'w_board'), 'room_tiles': ('r_wood', 'r_mat', 'r_brick', 'r_blue')}.items():
    a = np.array(Image.open(RAW/f'{f}.png').convert('RGB')); c = a.shape[0]//2
    for i, n in enumerate(N):
        if n: t = a[i//2*c+7:(i//2+1)*c-7, i % 2*c+7:(i % 2+1)*c-7]; Image.fromarray(seamless(t) if n in ('sand', 'moss', 'pond', 'dirt', 'grass', 'w_hedge') else t).resize((512, 512), Image.LANCZOS).save(OUT/f'{n}.webp', quality=86, method=4)
# 気球の画面で使う目印。上の段が街区、下の段が思想。街区は14個、思想は16個（15番目は「一本の糸」、16番目は「7本の横線」の絵）
S = np.zeros((192, 96*16, 4), 'uint8')
for r, f in enumerate(('icon_cat', 'icon_school')):
    a = np.array(Image.open(RAW/f'{f}.png').convert('RGBA')); a[a[..., 3] < 200] = 0; op = a[..., 3] > 0; h, w = op.shape; Y = cuts(op, 4, h/4, 1)
    for k in range(14+2*r):
        i = {14: 15, 15: 14}.get(k, k); X = cuts(op[Y[i//4]:Y[i//4+1]], 4, w/4, 0); c = clean(a[Y[i//4]:Y[i//4+1], X[i % 4]:X[i % 4+1]].copy()); ys, xs = np.where(c[..., 3] > 0); m = Image.fromarray(c[ys.min():ys.max()+1, xs.min():xs.max()+1]); m.thumbnail((92, 92), Image.LANCZOS)
        S[r*96+(96-m.height)//2:, k*96+(96-m.width)//2:][:m.height, :m.width] = np.array(m)
Image.fromarray(S).save(OUT/'icons.webp', quality=90, method=4)
Image.open(RAW/'sky_mountain.png').convert('RGB').save(OUT/'sky_mountain.webp', quality=88, method=4)
Image.open(RAW/'sky_sea.png').convert('RGB').save(OUT/'sky_sea.webp', quality=84, method=4)
Image.open(RAW/'sky_under.png').convert('RGB').save(OUT/'sky_under.webp', quality=84, method=4)
json.dump(M, open(OUT/'sprites.json', 'w'), separators=(',', ':'))
for n, l in M.items(): print(n, [(e['w'], e['h'], e.get('sign')) for e in l])
