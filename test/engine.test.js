import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = require(path.join(root, 'js/data.js'));
const E = require(path.join(root, 'js/engine.js'));

const recipes = DATA.cocktails;
const ingTable = DATA.ingredients;
const byId = Object.fromEntries(recipes.map(r => [r.id, r]));
const abvCache = Object.fromEntries(recipes.map(r => [r.id, E.abvOf(r, ingTable, DATA.DILUTION)]));

// ── 数据不变量 ─────────────────────────────────────────────
test('数据不变量：素材引用、方法、杯型、标签、步骤齐全', () => {
  for (const r of recipes) {
    assert.ok(DATA.METHODS[r.method], `${r.id}: 未知方法 ${r.method}`);
    assert.ok(DATA.GLASSES[r.glass], `${r.id}: 未知杯型 ${r.glass}`);
    assert.ok(r.steps && r.steps.length >= 2, `${r.id}: 步骤过少`);
    assert.ok(r.name.zh && r.name.en, `${r.id}: 缺名称`);
    for (const t of r.tags) assert.ok(DATA.TAGS.includes(t), `${r.id}: 未知标签 ${t}`);
    for (const a of r.ingredients) {
      assert.ok(ingTable[a.id], `${r.id}: 素材不存在 ${a.id}`);
      assert.ok(a.v > 0, `${r.id}: 用量非正 ${a.id}`);
      assert.ok(['ml', 'dash', 'pc', 'leaf', 'spoon', 'cube'].includes(a.u), `${r.id}: 未知单位 ${a.u}`);
    }
  }
});

test('素材库完整：每个素材 kind 已知、abv 在 0-100', () => {
  for (const [id, ing] of Object.entries(ingTable)) {
    assert.ok(DATA.KINDS[ing.kind], `${id}: 未知 kind ${ing.kind}`);
    assert.ok(ing.abv >= 0 && ing.abv <= 100, `${id}: abv 越界`);
  }
});

test('无死内容：每款酒用自身完整素材集必可调出', () => {
  for (const r of recipes) {
    const have = Object.fromEntries(r.ingredients.map(a => [a.id, true]));
    const c = E.canMake(r, have);
    assert.ok(c.ok, `${r.id}: 满配仍不可调，缺 ${c.missing}`);
  }
});

test('abv 全部落在合理区间 (0, 45] 且无酒精款为 0', () => {
  for (const r of recipes) {
    const abv = abvCache[r.id];
    assert.ok(abv >= 0 && abv <= 45, `${r.id}: abv=${abv} 越界`);
    if (r.tags.includes('无酒精')) assert.equal(abv, 0, `${r.id}: 标无酒精但 abv=${abv}`);
  }
});

test('代表作 abv 参考带（结构性判断依据）', () => {
  const bands = {
    negroni: [20, 28], old_fashioned: [28, 38], dry_martini: [25, 35],
    gin_tonic: [7, 14], aperol_spritz: [5, 12], daiquiri: [15, 20],
    margarita: [22, 30], mojito: [11, 17], last_word: [22, 30]
  };
  for (const [id, [lo, hi]] of Object.entries(bands)) {
    const abv = abvCache[id];
    assert.ok(abv >= lo && abv <= hi, `${id}: abv=${abv.toFixed(1)} 不在 [${lo},${hi}]`);
  }
});

// ── 引擎行为 ─────────────────────────────────────────────
test('canMake：缺料识别 + optional 不计入', () => {
  const ws = byId.whiskey_sour;
  const have = { bourbon: 1, lemon_juice: 1, sugar_syrup: 1 }; // 缺可选蛋清
  const c = E.canMake(ws, have);
  assert.ok(c.ok, '缺可选蛋清应仍可调');
  assert.deepEqual(c.optionalMissing, ['egg_white']);

  const c2 = E.canMake(ws, { bourbon: 1 });
  assert.equal(c2.ok, false);
  assert.deepEqual(c2.missing.sort(), ['lemon_juice', 'sugar_syrup']);
});

test('makeable 三档分流', () => {
  const have = { gin: 1, tonic_water: 1, lime_juice: 1, vodka: 1, ginger_beer: 1 };
  const m = E.makeable(recipes, have);
  assert.ok(m.ok.some(r => r.id === 'gin_tonic'), '金汤力应在可调档');
  assert.ok(m.ok.some(r => r.id === 'moscow_mule'), '莫斯科骡子应在可调档');
  const dry = m.almost.find(x => x.recipe.id === 'dry_martini');
  assert.ok(dry && dry.missing[0] === 'dry_vermouth', '干马天尼应差干味美思');
  const negroni = m.blocked.find(x => x.recipe.id === 'negroni');
  assert.ok(negroni && negroni.missing.length === 2, '尼格罗尼应缺 2 种');
});

test('单位换算：45ml = 1.5oz；非 ml 单位不换算', () => {
  assert.deepEqual(E.convertAmount({ v: 45, u: 'ml' }, 'oz'), { v: 1.5, u: 'oz' });
  assert.equal(E.fmtAmount({ v: 45, u: 'ml' }, 'oz'), '1.5 oz');
  assert.equal(E.fmtAmount({ v: 30, u: 'ml' }, 'ml'), '30 ml');
  assert.equal(E.fmtAmount({ v: 2, u: 'dash' }, 'oz'), '2 滴');
  assert.equal(E.fmtAmount({ v: 8, u: 'leaf' }, 'ml'), '8 片');
});

test('filter：搜索、标签、方法、无酒精', () => {
  const opt = { abvCache, favs: [], tags: [], q: '', method: null, glass: null, maxAbv: null, noAlcohol: false, favOnly: false };
  assert.ok(E.filter(recipes, { ...opt, q: 'negroni' }).some(r => r.id === 'negroni'));
  assert.ok(E.filter(recipes, { ...opt, tags: ['无酒精'] }).every(r => r.tags.includes('无酒精')));
  assert.ok(E.filter(recipes, { ...opt, method: 'shake' }).every(r => r.method === 'shake'));
  assert.ok(E.filter(recipes, { ...opt, noAlcohol: true }).length === 2);
  assert.ok(E.filter(recipes, { ...opt, favOnly: true, favs: ['mojito'] }).every(r => r.id === 'mojito'));
});

test('pickRandom 用注入 rng 可确定', () => {
  assert.equal(E.pickRandom(recipes, () => 0).id, recipes[0].id);
  assert.equal(E.pickRandom(recipes, () => 0.999).id, recipes[recipes.length - 1].id);
});

test('countShakes：峰检测 + 1s 窗口去重', () => {
  // 两个清晰峰间隔 300ms → 计 1；再隔 1.2s 一个峰 → 计 2
  const s = [];
  const add = (t, m) => s.push({ t, m });
  [0, 30, 60, 90, 60, 30, 0, 30, 60, 90, 60, 30, 0, 30, 60, 90, 60, 30].forEach((m, i) => add(i * 30, m));
  // 峰1 @90ms, 峰2 @390ms(1s窗口内→合并), 峰3 @... 手动构造更清晰：
  const s2 = [
    { t: 0, m: 0 }, { t: 100, m: 25 }, { t: 150, m: 5 },   // 峰1 @100
    { t: 300, m: 22 }, { t: 350, m: 4 },                    // 峰2 @300 (与峰1差200ms → 合并)
    { t: 1400, m: 20 }, { t: 1450, m: 3 }                   // 峰3 @1400 (差1100ms → 记)
  ];
  assert.equal(E.countShakes(s2, 18, 1000), 2);
  // 无峰
  assert.equal(E.countShakes([{ t: 0, m: 5 }, { t: 100, m: 8 }], 18, 1000), 0);
});
