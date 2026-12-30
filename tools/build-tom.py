"""Tom qoplamalari teksturasi: profnastil, metallocherepitsa, shifer, bitum. python tools/build-tom.py

u - tom qirrasi bo'ylab, v - nishab bo'ylab tepaga. Rang neytral (o'rtachasi LEVEL), chetlari choksiz.
"""
import os
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'textures')
LEVEL, N = 0.5, 1024
rnd = np.random.default_rng(8)


def grid(size):
    p = (np.arange(N) + 0.5) / N * size
    return np.meshgrid(p, size - p)  # rasm tepasi - nishab tepasi


def noise(cells, amount):
    """Choksiz yumshoq dog'."""
    out = np.zeros((N, N))
    for c, a in zip(cells, amount):
        g = rnd.random((c, c))
        big = np.asarray(Image.fromarray(np.tile(g, (3, 3)).astype(np.float32)).resize((3 * N, 3 * N), Image.BICUBIC))
        out += (big[N:2 * N, N:2 * N] - 0.5) * a
    return out


def save(name, size, height, lum, rough, depth=1.0):
    step = size / N
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * step) * depth
    gy = (np.roll(height, 1, 0) - np.roll(height, -1, 0)) / (2 * step) * depth
    n = np.stack([-gx, -gy, np.ones_like(gx)], 2)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    lum = lum * LEVEL / lum.mean()
    for suffix, a, px, q in (('', np.repeat(lum[..., None], 3, 2), N, 82), ('_n', n * 0.5 + 0.5, N, 86), ('_r', np.repeat(rough[..., None], 3, 2), 512, 78)):
        im = Image.fromarray((a.clip(0, 1) * 255).astype(np.uint8))
        im.resize((px, px), Image.LANCZOS).save(os.path.join(OUT, f'{name}{suffix}.webp'), quality=q, method=6)


def shade(height, k):
    """Chuqurlar biroz to'qroq: soya."""
    h = (height - height.min()) / (np.ptp(height) + 1e-9)
    return 1 - k * (1 - h)


smooth = lambda t: t * t * (3 - 2 * t)

# Profnastil: trapetsiya qirralar har 20 sm, choklari har 1 m, vintlar
S = 2.0
u, v = grid(S)
t = np.abs(((u / 0.2) % 1) - 0.5) * 2
h = smooth(((1 - t) - 0.52).clip(0, 0.22) / 0.22) * 0.021
lap = (np.abs(((u + 0.1) % 1.0) - 0.5) < 0.004) * 1.0
screw = ((np.abs(((u / 0.4) % 1) - 0.0) * 0.4 < 0.009) | (np.abs(((u / 0.4) % 1) - 1) * 0.4 < 0.009)) & (np.abs(((v / 0.5) % 1) - 0.5) * 0.5 < 0.009)
lum = shade(h, 0.16) * (1 + noise([4, 11], [0.06, 0.05])) * (1 - 0.35 * lap) * (1 - 0.3 * screw)
save('profnastil', S, h + screw * 0.004, lum, (0.6 + noise([5, 17], [0.1, 0.08])).clip(0.45, 0.8), 0.8)

# Metallocherepitsa: to'lqin 18,3 sm, zina 35 sm
S = 2.2
u, v = grid(S)
wave = 0.5 + 0.5 * np.cos(u / S * 12 * 2 * np.pi)
row = (v / S * 6) % 1  # pastdan tepaga
h = smooth(wave) * 0.022 + (1 - row) * 0.016
edge = np.exp(-((row) / 0.05) ** 2) + np.exp(-((1 - row) / 0.03) ** 2)
lum = shade(smooth(wave), 0.22) * (1 - 0.38 * np.exp(-((1 - row) / 0.07) ** 2)) * (1 + noise([4, 13], [0.07, 0.05]))
save('metcher', S, h, lum, (0.6 + noise([5, 17], [0.1, 0.08])).clip(0.45, 0.8), 0.8)

# Shifer: to'lqin 15 sm, varaq 1,05 x 1,6 m, yomg'ir va chang izlari
S = 3.2
W = 21
u, v = grid(S)
wave = 0.5 + 0.5 * np.cos(u / S * W * 2 * np.pi)
row = (v / 1.6) % 1
sheet = np.floor(u / S * 3).astype(int) + 3 * np.floor(v / 1.6).astype(int)
tone = rnd.normal(0, 0.07, 6)[sheet]
side = np.abs(((u / S * 3) % 1) - 0.5) > 0.4965
h = wave * 0.042 + (1 - row) * 0.008
streak = noise([64], [1.0])
streak = np.asarray(Image.fromarray((streak * 127 + 128).clip(0, 255).astype(np.uint8)).resize((N, 6), Image.BOX).resize((N, N), Image.BICUBIC), float) / 255 - 0.5
lum = shade(wave, 0.42) * (1 + tone + streak * 0.35 + noise([5, 23, 90], [0.16, 0.12, 0.12])) * (1 - 0.45 * np.exp(-((1 - row) / 0.018) ** 2)) * (1 - 0.25 * side)
save('shifer', S, h, lum, (0.9 + noise([9, 40], [0.08, 0.08])).clip(0.75, 1), 0.75)

# Bitum (yumshoq) cherepitsa: 1 m li varaq, 14,5 sm qator, tangachali
S = 2.0
u, v = grid(S)
R = 14
j = np.floor(v / S * R).astype(int)
q = (v / S * R) % 1
uu = (u + (j % 2) * 0.1) % S
i = np.floor(uu / 0.2).astype(int)
x = (uu / 0.2) % 1
tab = rnd.normal(0, 0.12, (R, 10))[j % R, i % 10]
gap = (np.minimum(x, 1 - x) * 0.2 < 0.004) & (q < 0.86)
low = np.exp(-(q / 0.06) ** 2)
grit = rnd.normal(0, 0.13, (N, N))
grit = np.asarray(Image.fromarray((grit * 200 + 128).clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)), float) / 255 - 0.5
h = (1 - q) * 0.004 - gap * 0.004
lum = (1 + tab + grit * 0.7) * (1 - 0.45 * gap) * (1 - 0.35 * np.exp(-((1 - q) / 0.08) ** 2))
save('bitum', S, h + grit * 0.0012, lum, np.full((N, N), 0.95), 1.2)
print('tayyor')
