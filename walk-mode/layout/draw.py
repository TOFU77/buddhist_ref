# town-layout.json を配置図 town-map.png にする。py walk-mode/layout/draw.py
import json, pathlib
from PIL import Image, ImageDraw, ImageFont
H = pathlib.Path(__file__).resolve().parent
L = json.load(open(H / 'town-layout.json', encoding='utf-8'))
MONET = '#9c4941 #734534 #9e703c #c49853 #bed2b3 #76834a #536c45 #3d534f #30717c #46929e #6db7cd #be9c79'.split()
BG, WATER, INK = '#20302e', '#30717c', '#eef3e6'
KIND = dict(prom='#be9c79', street='#5f7773', lane='#5f7773', pocket='#76834a', alley='#9e703c', bridge='#c49853', plaza='#bed2b3', island='#bed2b3', gate='#be9c79')
ROLE = {'気球': '#9c4941', '舟': '#46929e', '階段': '#734534'}
xs = [p[0] for p in L['paths'] + L['shops']]; ys = [p[1] for p in L['paths'] + L['shops']]
C, M, TOP, FOOT = 24, 50, 90, 150
x0, y1 = min(xs), max(ys)
W, Ht = (max(xs) - x0 + 1) * C + 2 * M, (y1 - min(ys) + 1) * C + TOP + FOOT + 60
im = Image.new('RGB', (W, Ht), BG); d = ImageDraw.Draw(im)
font = lambda s: ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc', s)
at = lambda x, y: (M + (x - x0) * C, TOP + (y1 - y) * C)
def cell(x, y, c, m=0): a, b = at(x, y); d.rectangle([a + m, b + m, a + C - 1 - m, b + C - 1 - m], fill=c)
def text(x, y, s, z, c=INK, a='mm'): d.text((x, y), s, font=font(z), fill=c, anchor=a, stroke_width=3, stroke_fill=BG)
w, half = L['size']; prom = {}   # 池は回遊路の内側いっぱい
for x, y, k in L['paths']:
    if k == 'prom' or x in (0, w - 1): prom.setdefault(x, []).append(y)
for x in range(1, w - 1):
    up = min(y for y in prom[x] if y > 0); lo = max(y for y in prom[x] if y < 0)
    for y in range(lo + 1, up): cell(x, y, WATER)
for x, y, k in L['paths']: cell(x, y, KIND[k])
for x, y, f, i, c, s, t, anc in L['shops']:
    cell(x, y, '#c49853' if anc else ('#6db7cd' if s < 6 else '#9aa88f'), 1)
    if anc: p, q = at(x, y); d.rectangle([p + 1, q + 1, p + C - 2, q + C - 2], outline='#fff4d8', width=3)
for D in L['districts']:
    for x, y in D['vacant']: p, q = at(x, y); d.rectangle([p + 2, q + 2, p + C - 3, q + C - 3], outline='#c49853', width=2)
    p, q = at(D['plaza'] + 1, D['y'] - D['dir'] * 1.5); p += C // 2; q += C // 2
    d.ellipse([p - 15, q - 15, p + 15, q + 15], fill=ROLE[D['role']]); d.text((p, q), D['role'][0], font=font(17), fill=INK, anchor='mm')
    p, q = at(sum(D['streets']) / len(D['streets']), D['y'] + D['dir'] * (D['end'] + 2)); q += C // 2 - D['dir'] * 12
    a, *r = D['name'].split('・'); text(p + C // 2, q - 8, a, 26); text(p + C // 2, q + 16, '・'.join(r), 15, '#be9c79')
ix, iy, iw, ih = L['island']; p, q = at(ix, iy + ih - 1); text(p + iw * C / 2, q + ih * C / 2, '中央の島', 24)
p, q = at(*L['gate']); text(p + C, q + C + 16, '山門', 18)
text(M, 36, '句の街 配置図（516句・14街区）', 30, a='lm')
y = Ht - FOOT + 20
for i, (c, s) in enumerate([('#c49853', '誘導店舗 = 初期・北伝仏教の句'), ('#6db7cd', '大乗・密教・禅の句'), ('#9aa88f', '仏教以外の思想の句'), ('#be9c79', '経の道（回遊路）'), ('#5f7773', '街路'), ('#76834a', '余白（言葉のない場所）'), ('#9e703c', '裏道'), ('#c49853', '橋'), (WATER, '池'), (ROLE['気球'], '気球'), (ROLE['舟'], '時代の舟'), (ROLE['階段'], '地下への階段')]):
    a, b = M + (i % 4) * ((W - 2 * M) // 4), y + i // 4 * 36
    d.rectangle([a, b, a + 20, b + 20], fill=c, outline=INK if i == 0 else None, width=2); d.text((a + 30, b + 10), s, font=font(18), fill=INK, anchor='lm')
im.save(H / 'town-map.png'); print(im.size)
