# raw/ の原本から、街と店の中で使う絵と、切り出し位置の一覧 sprites.json を ready/ に作る。py walk-mode/assets/prepare.py
# 12色への減色はまだしていない。dog.webp は univ-dept-browse/assets/mascot/dog/ の写し
import json, pathlib
import numpy as np
from PIL import Image
H = pathlib.Path(__file__).resolve().parent; RAW, OUT = H/'raw', H/'ready'; OUT.mkdir(exist_ok=True)
GRID = {'facade_1': (2, 2), 'facade_2': (2, 2), 'facade_3': (2, 2), 'facade_4': (2, 2), 'facade_5': (2, 2), 'back': (2, 2), 'landmarks': (2, 2), 'props': (4, 4), 'room_props': (4, 4), 'verse_1': (4, 2), 'verse_2': (4, 2), 'transport': (2, 2), 'under_props': (4, 4), 'icon_cat': (4, 4), 'ox_cart': (4, 4)}
BED = np.array([190, 210, 179]); M = {}; CUT = {}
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
    CUT[n] = [c for c, _ in L]
    W = max(e['w'] for _, e in L)+4; T = max(e['h'] for _, e in L)+4; s = np.zeros((T*ky, W*kx, 4), 'uint8')
    for i, (c, e) in enumerate(L): x, y = i % kx*W+2, i//kx*T+2; s[y:y+e['h'], x:x+e['w']] = c; e['x'], e['y'] = x, y
    Image.fromarray(s).save(OUT/f'{n}.webp', quality=88, method=4); M[n] = [e for _, e in L]
# 店の側面。正面の絵の一間を裏返して二間に並べ、柱・帯・足元・上の階の窓を正面とそろえる。下の階の柱のあいだには、煉瓦や石や板をはめる
# 正面の絵と升, 裏返すか, 左端, 上の階の (中心, 上端), 下の階の中心, 看板の (上端, 帯の上端, 下端), 帯の手本の列, 看板の跡をうめる漆喰 (x, y, 幅, 高さ) か素材, はめる所 (x, y, 右, 下), 素材, 石の色, 端に足す柱 (下の左, 右, 続きの左, 上の左, 右, 続きの左)
SIDE = [
    ('facade_1', 0, 1, 47, (212, 0), 203, (318, 380, 380), 0, 'w_brick', (40, 402, 184, 570), 'w_brick', (178, 108, 78)),
    ('facade_1', 2, 0, 36, (210, 0), 218, (300, 335, 374), 60, (76, 415, 14, 60)),
    ('facade_2', 0, 0, 42, (229, 0), 212, (312, 342, 390), 74, (95, 440, 60, 30)),
    ('facade_2', 1, 0, 40, (228, 0), 218, (302, 326, 383), 82, (48, 430, 14, 60), (72, 405, 200, 545), 'w_board'),
    ('facade_2', 2, 0, 40, (305, 205), 218, (300, 362, 362), 0, 'w_stone', (88, 405, 199, 550), 'w_stone'),
    ('facade_2', 3, 0, 50, (228, 180), 220, (294, 354, 354), 0, (250, 225, 90, 50), (79, 382, 205, 548), 'w_board'),
    ('facade_3', 0, 0, 42, (230, 0), 208, (300, 362, 372), 58, 'w_stone', (79, 412, 196, 562), 'w_stone', (222, 186, 146)),
    ('facade_3', 1, 0, 38, (220, 0), 210, (300, 300, 370), 58, None),
    ('facade_3', 2, 0, 24, (222, 0), 208, (306, 306, 376), 56, (95, 440, 60, 30)),
    ('facade_3', 3, 0, 42, (215, 0), 217, (308, 308, 374), 64, None, (72, 412, 200, 572), 'w_board'),
    ('facade_4', 0, 1, 87, (249, 255), 239, (345, 405, 405), 0, 'w_board', (111, 414, 226, 540), 'w_board', None, (87, 88, 88, 239, 259, 118)),
    ('facade_4', 1, 0, 45, (232, 0), 230, (336, 336, 403), 86, None, (108, 404, 203, 572), 'w_stone', (222, 204, 176), (203, 258, 108, 203, 262, 102)),
    ('facade_4', 2, 0, 20, (216, 0), 220, (343, 343, 410), 76, None, (72, 428, 200, 570), 'w_brick', (178, 108, 78)),
    ('facade_4', 3, 0, 45, (194, 195), 191, (350, 350, 412), 72, None, (84, 416, 180, 556), 'w_stone', (214, 178, 142), (180, 203, 84, 183, 205, 90)),
    ('facade_1', 3, 0, 43, (226, 0), 220, (300, 350, 366), 66, (78, 430, 14, 60)),
    ('facade_5', 0, 1, 38, (214, 215), 210, (331, 331, 398), 66, None, (74, 420, 192, 556), 'w_brick', (178, 108, 78)),
]
def tone(n, rgb):   # 壁の素材を、側面と同じドットの大きさにする。煉瓦と石は、正面の色に寄せる
    f, k = {'w_brick': ('wall_1', 0), 'w_stone': ('wall_1', 3), 'w_board': ('wall_2', 3)}[n]; a = np.array(Image.open(RAW/f'{f}.png').convert('RGB')); c = a.shape[0]//2
    t = np.array(Image.fromarray(a[k//2*c+7:(k//2+1)*c-7, k % 2*c+7:(k % 2+1)*c-7]).resize((400, 400), Image.LANCZOS)).astype(float)[130:, 150:]; t = np.concatenate([t, t[:, ::-1]], 1); t = np.concatenate([t, t[::-1]], 0)
    if rgb: g = t.mean(2, keepdims=True); g = 1+(g/g.mean()-1)*.6; t = g*np.array(rgb)*.94*.75+t*.25
    return t.clip(0, 255)
def side(n, i, flip, x0, up, l, band, c, fill, box=None, mat=None, rgb=None, pre=None):
    a = CUT[n][i].copy(); a = a[:, ::-1] if flip else a; h = a.shape[0]; (u, top), (t, m, b) = up, band; tile = tone(mat, rgb)[..., :3] if mat else None
    if isinstance(fill, tuple): x, y, w, k = fill; q = a[y:y+k, x:x+w, :3]; q = np.repeat(q.mean(1, keepdims=True), w, 1) if w < 20 else q; q = np.concatenate([q, q[:, ::-1]], 1); q = np.tile(np.concatenate([q, q[::-1]], 0), (3, 40, 1))
    elif fill: q = np.tile(tile, (1, 3, 1))
    if m > t: a[t:m, x0:, :3] = q[:m-t, :a.shape[1]-x0]; a[t:m, x0:, 3] = 255
    if c:   # 葉の緑がかかった行は、近くの行でおぎなう
        v = a[m:b, c-4:c, :3].astype(float).mean(1); o = np.flatnonzero(v[:, 1] <= v[:, 0]+2); a[m:b, c:, :3] = v[[o[abs(o-r).argmin()] for r in range(b-m)]][:, None]; a[m:b, c:, 3] = 255
    if box:
        x, y, r, k = box; q = tile[:k-y, :r-x].copy(); q[:10] *= np.linspace(.55, 1, 10)[:, None, None]; q[:, :7] *= np.linspace(.6, 1, 7)[None, :, None]; a[y:k, x:r, :3] = q; a[y:k, x:r, 3] = 255
        for o in (np.s_[y:y+3, x:r], np.s_[k-3:k, x:r], np.s_[y:k, x:x+3], np.s_[y:k, r-3:r]): a[o] = (61, 60, 60, 255)
    for r in a:   # 絵のない所は、すぐ右の色でうめる
        o = np.flatnonzero(r[x0:, 3] > 200)+x0
        if len(o) and o[0] > x0: r[:o[0]+7] = r[min(o[0]+7, a.shape[1]-1)]
    def two(z, e, p): z = np.concatenate([z[:, p[0]:p[1]], z[:, p[2]:e]], 1) if p else z[:, x0:e]; return Image.fromarray(np.concatenate([z, z[:, ::-1]], 1)[..., :3])
    A = two(a[top or h-432:t], u, pre and pre[3:]).resize((400, t-(h-432)), Image.LANCZOS); B = two(a[t:h-2], l, pre and pre[:3]).resize((400, h-2-t), Image.LANCZOS)
    return np.concatenate([np.array(A), np.array(B)])
S = np.zeros((432*4, 1600, 3), 'uint8')
for k, p in enumerate(SIDE): q = side(*p); S[k//4*432:, k % 4*400:][:432, :400] = np.array(Image.fromarray(q).resize((400, 432), Image.LANCZOS))
Image.fromarray(S).save(OUT/'sides.webp', quality=86, method=4)
# 軒下の板に貼る、垂木の並び。正面の絵から取る
Image.fromarray(CUT['facade_3'][3][101:127, 105:497, :3]).resize((512, 48), Image.LANCZOS).save(OUT/'eaves.webp', quality=90, method=4)
# 地下街の梁と柱の木目（横向き。左右は裏返してつなぐ）と、柱頭と足元の石。これも正面の絵から取る
w = np.array(Image.fromarray(CUT['facade_3'][3][440:540, 206:226, :3]).rotate(90, expand=True).resize((256, 56), Image.LANCZOS)); w = np.concatenate([w, w[:, ::-1]], 1).astype(float)
w[4:9] = w[4:9]*.6+np.array((236, 170, 104))*.4; w[-12:-4] *= .82; w[:4] = w[-4:] = (52, 58, 60); Image.fromarray(w.clip(0, 255).astype('uint8')).save(OUT/'u_beam.webp', quality=90, method=4)
b = np.array(Image.fromarray(CUT['facade_2'][2][561:583, 194:239, :3]).resize((128, 64), Image.LANCZOS)); b[:4] = b[-4:] = b[:, :4] = b[:, -4:] = (52, 58, 60); Image.fromarray(b).save(OUT/'u_block.webp', quality=90, method=4)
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
