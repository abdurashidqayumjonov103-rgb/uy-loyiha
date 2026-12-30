import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { ROOMS } from '../js/tur.js';

test("sayrdagi har xonaning surati bor va bosh sahifadan havola qilingan", () => {
  for (const { id } of ROOMS) assert.ok(existsSync(new URL(`../assets/tur/${id}.webp`, import.meta.url)), id);
  assert.match(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), /href="tur\.html"/);
});
