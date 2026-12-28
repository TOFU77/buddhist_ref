"""しっぽり明朝（SIL OFL 1.1）から、句の街で使う字だけを抜き出して woff にする。
使い方: py walk-mode/assets/subset_font.py <ShipporiMincho-*.ttf のあるフォルダ>
句や画面の文言を変えたら、もう一度実行する。書体にない字があれば最後に表示する。"""
import struct, sys, zlib, shutil
from pathlib import Path
HERE = Path(__file__).resolve().parent; ROOT = HERE.parent.parent; SRC = Path(sys.argv[1]); OUT = HERE/'fonts'; OUT.mkdir(exist_ok=True)
files = [*ROOT.glob('db_*.js'), HERE.parent/'kakeku.json', HERE.parent/'wiki.json', HERE.parent/'context.json', HERE.parent/'layout/town-layout.json', *(HERE.parent/'prototype').glob('*.js'), HERE.parent/'prototype/index.html']
need = {ord(c) for f in files for c in f.read_text(encoding='utf-8')} | set(range(32, 127)) | set(range(0x3041, 0x30ff)) | set(range(0xff01, 0xff5f)); need = {c for c in need if c >= 32}
def u16(b, o): return struct.unpack_from('>H', b, o)[0]
def u32(b, o): return struct.unpack_from('>I', b, o)[0]
def read_cmap(b):   # 文字番号 → 字形番号
    m = {}
    for i in range(u16(b, 2)):
        o = u32(b, 4+i*8+4); f = u16(b, o)
        if f == 12:
            for k in range(u32(b, o+12)):
                s, e, g = struct.unpack_from('>III', b, o+16+k*12)
                for c in range(s, e+1): m[c] = g+c-s
        elif f == 4:
            n = u16(b, o+6)//2; E, S, D, R = o+14, o+16+n*2, o+16+n*4, o+16+n*6
            for k in range(n):
                e, s, d, r = u16(b, E+k*2), u16(b, S+k*2), u16(b, D+k*2), u16(b, R+k*2)
                for c in range(s, e+1):
                    if c == 0xffff: continue
                    g = (c+d) & 0xffff if r == 0 else u16(b, R+k*2+r+(c-s)*2)
                    if r and g: g = (g+d) & 0xffff
                    if g: m.setdefault(c, g)
    return m
def write_cmap(m):
    runs = []
    for c, g in sorted(m.items()):
        if runs and c == runs[-1][1]+1 and g == runs[-1][2]+c-runs[-1][0]: runs[-1][1] = c
        else: runs.append([c, c, g])
    s = struct.pack('>HHIII', 12, 0, 16+12*len(runs), 0, len(runs))+b''.join(struct.pack('>III', *r) for r in runs)
    return struct.pack('>HHHHI', 0, 1, 3, 10, 12)+s
def checksum(b): b += b'\0'*(-len(b) % 4); return sum(struct.unpack(f'>{len(b)//4}I', b)) & 0xffffffff
for w in 'Regular', 'Bold':
    d = (SRC/f'ShipporiMincho-{w}.ttf').read_bytes(); T = {}
    for i in range(u16(d, 4)): t, _, o, n = struct.unpack_from('>4sIII', d, 12+i*16); T[t] = d[o:o+n]
    N = u16(T[b'maxp'], 4); lf = u16(T[b'head'], 50); loca = [u32(T[b'loca'], i*4) if lf else u16(T[b'loca'], i*2)*2 for i in range(N+1)]; G = T[b'glyf']
    cm = read_cmap(T[b'cmap']); m = {c: cm[c] for c in need if c in cm}; keep = {0, *m.values()}; todo = list(keep)
    while todo:   # 部品を組み合わせた字は、部品も残す
        g = todo.pop(); b = G[loca[g]:loca[g+1]]
        if not b or struct.unpack_from('>h', b)[0] >= 0: continue
        o = 10
        while True:
            fl, c = u16(b, o), u16(b, o+2); o += 4+(4 if fl & 1 else 2)+(2 if fl & 8 else 4 if fl & 64 else 8 if fl & 128 else 0)
            if c not in keep: keep.add(c); todo.append(c)
            if not fl & 32: break
    nl = [0]
    parts = []; at = 0
    for g in range(N):
        b = G[loca[g]:loca[g+1]] if g in keep else b''; b += b'\0'*(-len(b) % 4); parts.append(b); at += len(b); nl.append(at)
    H = u16(T[b'hhea'], 34); hm = bytearray(T[b'hmtx'])
    for g in range(H-1):
        if g not in keep: hm[g*4:g*4+4] = b'\0'*4
    for g in range(H, N):
        if g not in keep: hm[H*4+(g-H)*2:H*4+(g-H)*2+2] = b'\0'*2
    head = bytearray(T[b'head']); head[8:12] = b'\0'*4; head[50:52] = b'\0\1'
    new = {b'OS/2': T[b'OS/2'], b'cmap': write_cmap(m), b'glyf': b''.join(parts), b'head': bytes(head), b'hhea': T[b'hhea'], b'hmtx': bytes(hm), b'loca': struct.pack(f'>{N+1}I', *nl), b'maxp': T[b'maxp'], b'name': T[b'name'], b'post': struct.pack('>I', 0x30000)+T[b'post'][4:32]}
    for t in b'cvt ', b'fpgm', b'prep', b'gasp':
        if t in T: new[t] = T[t]
    tags = sorted(new); k = len(tags); p = 1 << (k.bit_length()-1); sfnt = 12+16*k; o = sfnt; rec = b''
    for t in tags: rec += struct.pack('>4sIII', t, checksum(new[t]), o, len(new[t])); o += len(new[t])+(-len(new[t]) % 4)
    hdr = struct.pack('>IHHHH', 0x10000, k, p*16, p.bit_length()-1, k*16-p*16)+rec; total = o
    adj = (0xB1B0AFBA-checksum(hdr)-sum(checksum(new[t]) for t in tags)) & 0xffffffff; sums = {t: checksum(new[t]) for t in tags}; head[8:12] = struct.pack('>I', adj); new[b'head'] = bytes(head)
    o = 44+20*k; rec = body = b''
    for t in tags:
        z = zlib.compress(new[t], 9); z = z if len(z) < len(new[t]) else new[t]; rec += struct.pack('>4sIIII', t, o, len(z), len(new[t]), sums[t]); z += b'\0'*(-len(z) % 4); body += z; o += len(z)
    (OUT/f'ShipporiMincho-{w}.woff').write_bytes(struct.pack('>4sIIHHIHHIIIII', b'wOFF', 0x10000, o, k, 0, total, 1, 0, 0, 0, 0, 0, 0)+rec+body)
    print(w, len(m), '字', o//1024, 'KB', '書体にない字:', ''.join(chr(c) for c in sorted(need-set(cm))))
shutil.copy(SRC/'OFL-ShipporiMincho.txt', OUT)
