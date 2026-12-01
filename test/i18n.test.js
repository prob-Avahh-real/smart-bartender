import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const I18N = require(path.join(root, 'js/i18n.js'));
const DATA = require(path.join(root, 'js/data.js'));

/* 占位符集合（排序后拼接），用于断言两种语言的占位符一致 */
const ph = s => ((String(s).match(/\{[a-zA-Z]+\}/g)) || []).slice().sort().join(',');

test('i18n：zh/en 键完全对齐且占位符一致', () => {
  const zh = Object.keys(I18N.zh).sort();
  const en = Object.keys(I18N.en).sort();
  assert.deepEqual(en, zh, '键集合不一致');
  for (const k of zh) {
    assert.equal(ph(I18N.en[k]), ph(I18N.zh[k]), `${k}: 占位符不一致`);
    assert.ok(String(I18N.en[k]).length > 0, `${k}: en 为空`);
    assert.ok(String(I18N.zh[k]).length > 0, `${k}: zh 为空`);
  }
});

test('UI 层引用的每个文案键在两种语言中都存在', () => {
  const used = new Set();
  for (const f of ['js/ui.js', 'js/main.js']) {
    const txt = fs.readFileSync(path.join(root, f), 'utf8');
    for (const m of txt.matchAll(/T\(([^)]*)\)/g)) {
      const mm = m[1].match(/'([a-zA-Z]+)'/);
      if (mm) used.add(mm[1]);
    }
  }
  assert.ok(used.size > 10, `引用的键过少（${used.size}），扫描可能失效`);
  for (const k of used) {
    assert.ok(I18N.zh[k] != null, `zh 缺键 ${k}`);
    assert.ok(I18N.en[k] != null, `en 缺键 ${k}`);
  }
});

test('内容双语完整：TAGS/METHODS/GLASSES/KINDS/素材/酒谱/备注', () => {
  for (const [id, v] of Object.entries(DATA.TAGS)) assert.ok(v.zh && v.en, `TAG ${id} 缺双语`);
  for (const [id, v] of Object.entries(DATA.METHODS)) assert.ok(v.zh && v.en, `METHOD ${id} 缺双语`);
  for (const [id, v] of Object.entries(DATA.GLASSES)) assert.ok(v.zh && v.en, `GLASS ${id} 缺双语`);
  for (const [id, v] of Object.entries(DATA.KINDS)) assert.ok(v.zh && v.en, `KIND ${id} 缺双语`);
  for (const [id, ing] of Object.entries(DATA.ingredients)) assert.ok(ing.zh && ing.en, `素材 ${id} 缺双语`);
  for (const r of DATA.cocktails) {
    assert.ok(r.name.zh && r.name.en, `${r.id} 缺名称`);
    assert.ok(r.blurb.zh && r.blurb.en, `${r.id} 缺 blurb`);
    assert.ok(r.garnish.zh && r.garnish.en, `${r.id} 缺 garnish`);
    r.steps.forEach((st, i) => assert.ok(st.t.zh && st.t.en, `${r.id} 步骤 ${i} 缺双语`));
    r.ingredients.forEach(a => {
      if (a.note) assert.ok(a.note.zh && a.note.en, `${r.id} 备注缺双语`);
    });
  }
});
