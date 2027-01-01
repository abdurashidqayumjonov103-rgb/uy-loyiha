// Ekran fayllari testda ishga tushmaydi, shuning uchun hech bo'lmasa yozilishi tekshiriladi.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

test("hamma js fayl xatosiz o'qiladi", () => {
  for (const dir of ['js', 'server', 'functions/api']) {
    for (const f of fs.readdirSync(dir).filter((v) => v.endsWith('.js'))) {
      const r = spawnSync(process.execPath, ['--check', `${dir}/${f}`]);
      assert.equal(r.status, 0, `${dir}/${f}: ${r.stderr}`);
    }
  }
});
