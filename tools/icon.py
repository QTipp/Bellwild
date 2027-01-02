"""The Home Screen icon: the bell of the title painting, cut out and hung in front of a low sun on the game's dark teal.

Needs Python 3 with Pillow and NumPy, and only if the icon is to change: python3 tools/icon.py
Reads art/paintings/title.jpg. Writes art/icon/home-1024.png, the master, and the sizes that phones ask for in assets/ui/.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PAINTING = Image.open(ROOT / 'art/paintings/title.jpg').convert('RGB')
# Outlines traced on the painting, in its own pixels
BELL = [(1294,80),(1285,86),(1277,92),(1268,99),(1262,103),(1255,108),(1250,114),(1245,120),(1240,127),(1236,135),(1234,142),(1231,150),(1230,160),(1228,172),(1227,182),(1225,192),(1223,205),(1221,216),(1219,228),(1217,236),(1213,247),(1209,258),(1205,268),(1201,278),(1195,285),(1189,294),(1184,303),(1177,312),(1173,321),(1167,331),(1162,341),(1158,350),(1155,359),(1151,367),(1150,374),(1150,381),(1153,389),(1159,395),(1166,400),(1176,404),(1187,407),(1200,410),(1212,412),(1225,415),(1240,417),(1258,418.5),(1280,419),(1300,419),(1320,418.5),(1340,418),(1360,415.5),(1380,413.5),(1394,412),(1408,410),(1420,408),(1440,404),(1460,400),(1480,395),(1500,389),(1512,385),(1522,380),(1532,375),(1540,368),(1545,361),(1547,352),(1547,343),(1545,333),(1542,324),(1539,315),(1535,308),(1531,301),(1526,293),(1521,285),(1515,277),(1509,269),(1504,261),(1500,253),(1496,244),(1492,236),(1489,226),(1486,216),(1483,206),(1481,197),(1479,187),(1477,176),(1474,165),(1473,155),(1471,144),(1470,134),(1467,126),(1463,118),(1460,110),(1455,103),(1449,97),(1441,91),(1432,86),(1422,81),(1412,78),(1409,75),(1400,71),(1391,67),(1380,65),(1366,63.5),(1350,64),(1336,66),(1322,70),(1308,74)]
STOCK = [(1290,38),(1293,35),(1296,33),(1305,32),(1305,26),(1302.5,24),(1301.5,20),(1301.5,15),(1304,13),(1306,10),(1313,9),(1316,5),(1326,4.5),(1330,9),(1332.5,13),(1332.5,20),(1340,20),(1343,14),(1347,10),(1352,7),(1360,5),(1362,3.5),(1370,3.5),(1376,7),(1381,11),(1383,16),(1390,16),(1391,11),(1396.5,11),(1398,16),(1398,41),(1391,43),(1395.5,50),(1396,55),(1392,60),(1390.5,66),(1391,72),(1300,82),(1295,80),(1294.5,72),(1290.5,66),(1289.5,60)]
ROPE = [(1333,386),(1334,395),(1332.5,404),(1332.5,412),(1332.5,418),(1331,423),(1327.5,428),(1326.5,436),(1326.5,443),(1322.5,450),(1319.5,457),(1317.5,464),(1313.5,470),(1312.5,477),(1307.5,485),(1304.5,492),(1300.5,500),(1296.5,507),(1293.5,515),(1289,522),(1285.5,530),(1281.5,538),(1280,543),(1273.5,549),(1269.5,556),(1266,566),(1296,566),(1303,552),(1308,540),(1312.5,530),(1317.5,522),(1319.5,512),(1324.5,506),(1326.5,495),(1332,487),(1334,480),(1339,472),(1341,464),(1347,456),(1349.5,446),(1349.5,436),(1352.5,431),(1357.5,427),(1358.5,418),(1359.5,410),(1360.5,400),(1361,392),(1360,386)]
PARTS = (BELL, STOCK, ROPE)
NIGHT = '06171b 081d22 0b262b 0f3035 153c40 1d4848 2b5048'
SUN = 'b9602a cf7a31 e0913b ecaa4b f5c160 fad47b fde49a fff1bf'
BAYER = np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]) / 16


def grey(a):
    return Image.fromarray(a.astype(np.uint8))


def grown(a, n):
    return np.asarray(grey(a * 255).filter(ImageFilter.MaxFilter(n))) > 0


def without_sky(src):
    """Bits of bright sky caught in the nicks along the edge take the tone of the bronze beside them."""
    a = np.asarray(src).astype(float); h, w = a.shape[:2]; m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for p in PARTS: d.polygon(p, fill=255)
    inside = np.asarray(m) > 0; edge = inside & ~(np.asarray(m.filter(ImageFilter.MinFilter(13))) > 0)
    y, x = np.mgrid[0:h, 0:w]; lit = (x > 1400) & (y > 70); light = a @ np.array([0.3, 0.59, 0.11])
    sky = edge & (((light > 118) & ~lit) | ((light > 188) & lit & (a[..., 2] > 110))); sky = grown(sky, 3) & edge
    good = inside & ~sky; todo = sky.copy()
    for _ in range(14):
        if not todo.any(): break
        total = np.zeros_like(a); n = np.zeros((h, w))
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if dx or dy: q = np.roll(np.roll(good, dy, 0), dx, 1); total += np.roll(np.roll(a, dy, 0), dx, 1) * q[..., None]; n += q
        now = todo & (n > 0); a[now] = total[now] / n[now][:, None] * 0.96; good |= now; todo &= ~now
    return grey(np.clip(a, 0, 255))


def steps(v, colours, soft):
    """0 to 1, as flat steps of a palette with a dithered edge between them."""
    pal = np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in colours.split()], np.uint8); h, w = v.shape; n = len(pal) - 1
    t = np.clip(v, 0, 1) * n; i = np.floor(t).astype(int); f = np.clip((t - i - (1 - soft) / 2) / soft, 0, 1)
    return pal[np.clip(i + (f > np.tile(BAYER, (h // 4 + 1, w // 4 + 1))[:h, :w]), 0, n)]


def sky(g, cx, cy, radius):
    y, x = np.mgrid[0:g, 0:g]; u = (x + 0.5) / g - cx; v = (y + 0.5) / g - cy; r = np.hypot(u, v)
    night = steps(1 - np.clip((r - radius) / 0.40, 0, 1), NIGHT, 0.7)
    sun = steps(np.clip(1 - np.hypot(u * 0.96, (v - 0.07) * 0.96) / (radius * 1.22), 0, 1) ** 0.8 * 1.12, SUN, 0.75)
    out = np.where((r < radius)[..., None], sun, night); out[(r >= radius - 1.1 / g) & (r < radius + 0.6 / g)] = (0x7c, 0x43, 0x24)
    return grey(out)


def icon(scale, radius, sun, side=1024):
    """scale: how many 512ths of the icon one pixel of the painting covers."""
    k = scale * side / 512; ox = side * 0.496 - 1349 * k; oy = side * 0.515 - 222 * k
    x0, y0, x1, y1 = 1100, 0, 1620, 620; art = SOURCE.crop((x0, y0, x1, y1)).resize((round((x1 - x0) * k), round((y1 - y0) * k)), Image.LANCZOS)
    art = art.filter(ImageFilter.UnsharpMask(1.5 * k, 60, 2)); art = ImageEnhance.Color(art).enhance(1.252); art = ImageEnhance.Contrast(art).enhance(1.126); art = ImageEnhance.Brightness(art).enhance(1.09)
    layer = Image.new('RGB', (side, side)); layer.paste(art, (round(x0 * k + ox), round(y0 * k + oy)))
    m = Image.new('L', (side * 3, side * 3), 0); d = ImageDraw.Draw(m)
    for p in PARTS: d.polygon([((x * k + ox) * 3, (y * k + oy) * 3) for x, y in p], fill=255)
    m = m.resize((side, side), Image.LANCZOS).filter(ImageFilter.MinFilter(max(1, round(0.85 * k)) * 2 + 1)).filter(ImageFilter.GaussianBlur(0.35 * k))
    # a dark line all round, as everything in the game has
    line = m.filter(ImageFilter.MaxFilter(int(1.9 * k) * 2 + 1)).filter(ImageFilter.GaussianBlur(0.35 * k))
    out = Image.composite(Image.new('RGB', (side, side), (13, 17, 18)), sky(256, *sun, radius).resize((side, side), Image.NEAREST), line); out = Image.composite(layer, out, m)
    # the light in the crack spills over what is round it
    a = np.asarray(out).astype(float); q = np.asarray(layer).astype(float); y, x = np.mgrid[0:side, 0:side]; px = (x - ox) / k; py = (y - oy) / k
    near = np.asarray(grey(((px > 1378) & (px < 1470) & (py > 96) & (py < 412)) * 255).filter(ImageFilter.GaussianBlur(5 * k))) / 255
    hot = np.clip((q.min(axis=2) * 0.25 + q[..., 0] * 0.45 + q[..., 1] * 0.55 - 212) / 45, 0, 1) * np.asarray(m) / 255 * near
    for blur, much, colour in ((2.5, 1.0, (255, 232, 150)), (10, 1.25, (255, 180, 74)), (30, 1.15, (255, 142, 42))):
        g = np.clip(np.asarray(grey(hot * 255).filter(ImageFilter.GaussianBlur(blur * k))) / 255 * much, 0, 1)[..., None]; a = 255 - (255 - a) * (1 - g * np.array(colour) / 255)
    return grey(np.clip(a, 0, 255))


def size(im, n):
    s = im.resize((n, n), Image.LANCZOS); return s.filter(ImageFilter.UnsharpMask(0.6, 45, 1)) if n < 300 else s


if __name__ == '__main__':
    SOURCE = without_sky(PAINTING); ui = ROOT / 'assets/ui'; (ROOT / 'art/icon').mkdir(exist_ok=True)
    whole = icon(1.045, 0.385, (0.498, 0.458)); whole.save(ROOT / 'art/icon/home-1024.png', optimize=True)
    for n in (180, 192, 512): size(whole, n).save(ui / f'home-{n}.png', optimize=True)
    # Android cuts its own shape out of this one, so everything keeps well inside a circle
    size(icon(0.80, 0.300, (0.498, 0.468)), 512).save(ui / 'home-round-512.png', optimize=True)
