"""Archa (herringbone) parket teksturasi: assets/textures/archa*.webp.

Taxta 60 x 10 sm, zigzag devorga parallel yuradi. Bitta takror 3,394 m, chetlari choksiz ulanadi.
Yog'och naqshi yogoch.webp dan olinadi. Ishga tushirish: python tools/build-archa.py
"""
import os
import numpy as np
from PIL import Image

HERE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'textures')
L, W, N = 0.6, 0.1, 2048
SIZE = 4 * np.sqrt(2) * L  # naqsh shu masofada takrorlanadi
LEVEL = 0.5  # js/materials.js dagi bilan bir xil


def load(name):
    return np.asarray(Image.open(os.path.join(HERE, name)).convert('RGB'), np.float32) / 255


wood = load('yogoch.webp').mean(2)
wood = (wood - wood.mean()) / wood.std()
rough = load('yogoch_r.webp').mean(2)

p = (np.arange(N) + 0.5) / N * SIZE
X, Y = np.meshgrid(p, p)
c = np.sqrt(0.5)
u, v = (X + Y) * c, (Y - X) * c  # 45 gradus burilgan taxta o'qlari
# Panjara: a = (W, W), b = (L, -L). Yotiq taxta [0,L]x[0,W], tik taxta [0,W]x[W,W+L].
plank = np.zeros((N, N), np.int64)
along, across = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32)
tall = np.zeros((N, N), bool)
found = np.zeros((N, N), bool)
m0 = np.floor((u - v) / (2 * L)).astype(int)
k0 = np.floor((u + v) / (2 * W)).astype(int)
for dm in (-1, 0, 1):
    for dk in range(-8, 9):
        m, k = m0 + dm, k0 + dk
        du, dv = u - k * W - m * L, v - k * W + m * L
        # Bir xil taxta takrorning narigi chetida ham bir xil raqam oladi: siljish (4*sqrt2*L, 0) va (0, 4*sqrt2*L)
        cell = (m % 4) * 24 + (k % 24)
        for up, inside, a, b in (
            (False, (du >= 0) & (du < L) & (dv >= 0) & (dv < W), du, dv),
            (True, (du >= 0) & (du < W) & (dv >= W) & (dv < W + L), dv - W, du),
        ):
            hit = inside & ~found
            plank[hit] = (cell * 2 + up)[hit]
            along[hit], across[hit], tall[hit] = a[hit], b[hit], up
            found |= inside
assert found.mean() > 0.9999, found.mean()

rnd = np.random.default_rng(5)
count = plank.max() + 1
tone = rnd.normal(0, 0.07, count).clip(-0.16, 0.16)
ou, ov = rnd.random(count), rnd.random(count)
H, WW = wood.shape


def pick(img):
    h, w = img.shape
    return img[((along / 1.0 + ov[plank]) % 1 * h).astype(int) % h, ((across / 0.8 + ou[plank]) % 1 * w).astype(int) % w]


edge = np.minimum(np.minimum(along, L - along), np.minimum(across, W - across))
gap = np.clip((edge - 0.0006) / 0.0014, 0, 1)
grain = pick(wood)
lum = LEVEL * (1 + tone[plank] + 0.085 * grain) * (0.38 + 0.62 * gap)
lum *= LEVEL / lum.mean()
warm = rnd.normal(0, 0.012, count)[plank]
Image.fromarray((np.stack([lum * (1 + warm), lum, lum * (1 - warm)], 2).clip(0, 1) * 255).astype(np.uint8)).save(os.path.join(HERE, 'archa.webp'), quality=66, method=6)

height = 0.5 * np.minimum(edge / 0.0025, 1) + 0.035 * grain
gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * 0.8
gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.8
n = np.stack([-gx, gy, np.ones_like(gx)], 2)
n /= np.linalg.norm(n, axis=2, keepdims=True)
Image.fromarray(((n * 0.5 + 0.5) * 255).astype(np.uint8)).resize((1024, 1024), Image.LANCZOS).save(os.path.join(HERE, 'archa_n.webp'), quality=84, method=6)
r = (0.36 + 0.10 * (pick(rough) - rough.mean()) / rough.std() * 0.4 + 0.25 * (1 - gap)).clip(0.2, 0.9)
Image.fromarray((np.repeat(r[..., None], 3, 2) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(os.path.join(HERE, 'archa_r.webp'), quality=80, method=6)
print('tayyor', SIZE)
