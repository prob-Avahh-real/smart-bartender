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
test('数据不变量：37+ 款酒、50+ 素材、双语齐全、引用合法', () => {
  assert.ok(recipes.length >= 37, `酒谱数 ${recipes.length} < 37`);
  assert.ok(Object.keys(ingTable).length >= 50, `素材数 < 50`);
  for (const r of recipes) {
    assert.ok(r.name.zh && r.name.en, `${r.id}: 缺名称`);
    assert.ok(r.blurb.zh && r.blurb.en, `${r.id}: 缺 blurb`);
    assert.ok(r.garnish.zh && r.garnish.en, `${r.id}: 缺 garnish`);
    assert.ok(DATA.METHODS[r.method]?.zh && DATA.METHODS[r.method]?.en, `${r.id}: 方法缺双语`);
    assert.ok(DATA.GLASSES[r.glass]?.zh && DATA.GLASSES[r.glass]?.en, `${r.id}: 杯型缺双语`);
    assert.ok(r.steps && r.steps.length >= 2, `${r.id}: 步骤过少`);
    for (const st of r.steps) assert.ok(st.t.zh && st.t.en, `${r.id}: 步骤缺双语`);
    for (const t of r.tags) assert.ok(DATA.TAGS[t], `${r.id}: 未知标签 ${t}`);
    for (const a of r.ingredients) {
      assert.ok(ingTable[a.id], `${r.id}: 素材不存在 ${a.id}`);
      assert.ok(a.v > 0, `${r.id}: 用量非正 ${a.id}`);
      assert.ok(['ml', 'dash', 'pc', 'leaf', 'spoon', 'cube'].includes(a.u), `${r.id}: 未知单位 ${a.u}`);
      if (a.note) assert.ok(a.note.zh && a.note.en, `${r.id}: 备注缺双语`);
    }
  }
  for (const [id, ing] of Object.entries(ingTable)) {
    assert.ok(ing.zh && ing.en, `${id}: 素材缺双语`);
    assert.ok(DATA.KINDS[ing.kind], `${id}: 未知 kind ${ing.kind}`);
    assert.ok(ing.abv >= 0 && ing.abv <= 100, `${id}: abv 越界`);
  }
});

test('英文世界代表酒已入库', () => {
  for (const id of ['sazerac', 'pimms_cup', 'paper_plane', 'long_island', 'bellini']) {
    assert.ok(byId[id]?.name.en, `${id} 缺失或缺英文名`);
  }
});

test('无死内容：每款酒满配必可调，abv 合法，无酒精款为 0', () => {
  for (const r of recipes) {
    const full = Object.fromEntries(r.ingredients.map(a => [a.id, 1]));
    assert.equal(E.makeable(r, full, false), 2, `${r.id}: 满配仍不可调`);
    assert.ok(E.canMake(r, full).ok, `${r.id}: 满配 canMake 失败`);
    const abv = abvCache[r.id];
    assert.ok(abv >= 0 && abv <= 45, `${r.id}: abv=${abv} 越界`);
    if (r.tags.includes('non_alcoholic')) assert.equal(abv, 0, `${r.id}: 标无酒精但 abv=${abv}`);
  }
});

test('代表作 abv 参考带（结构性判断依据）', () => {
  const bands = {
    negroni: [20, 28], old_fashioned: [28, 38], dry_martini: [25, 35],
    gin_tonic: [7, 14], aperol_spritz: [5, 12], daiquiri: [15, 20],
    margarita: [22, 30], mojito: [11, 17], last_word: [22, 30],
    sazerac: [28, 38], long_island: [15, 22], bellini: [4, 9]
  };
  for (const [id, [lo, hi]] of Object.entries(bands)) {
    assert.ok(byId[id], `${id} 应从库中`);
    const abv = abvCache[id];
    assert.ok(abv >= lo && abv <= hi, `${id}: abv=${abv.toFixed(1)} 不在 [${lo},${hi}]`);
  }
});

// ── 引擎行为 ─────────────────────────────────────────────
test('canMake：可选材料不计入缺料，缺必选给出 missing', () => {
  const ws = byId.whiskey_sour;
  const req = ws.ingredients.filter(a => !a.optional).map(a => a.id);
  assert.ok(req.length >= 2);
  const haveAllReq = Object.fromEntries(req.map(id => [id, 1]));
  assert.ok(E.canMake(ws, haveAllReq).ok, '缺可选蛋清应仍可调');

  const haveShort = Object.fromEntries(req.slice(1).map(id => [id, 1]));
  const c = E.canMake(ws, haveShort);
  assert.equal(c.ok, false);
  assert.deepEqual(c.missing, [req[0]]);
});

test('makeable 三档：可调(2)/差一种(1)/不可调(0)', () => {
  const gt = byId.gin_tonic;
  assert.ok(!gt.ingredients.some(a => a.optional), 'gin_tonic 不应有可选材料，否则本测试需改写');
  const full = Object.fromEntries(gt.ingredients.map(a => [a.id, 1]));
  assert.equal(E.makeable(gt, full, false), 2);
  const oneShort = Object.fromEntries(gt.ingredients.slice(1).map(a => [a.id, 1]));
  assert.equal(E.makeable(gt, oneShort, false), 1);
  const twoShort = Object.fromEntries(gt.ingredients.slice(2).map(a => [a.id, 1]));
  assert.equal(E.makeable(gt, twoShort, false), 0);

  // 验收场景：gin + dry_vermouth + campari → 干马天尼可调、尼格罗尼差甜味美思
  const have = { gin: 1, dry_vermouth: 1, campari: 1 };
  const dm = byId.dry_martini;
  const dmReq = dm.ingredients.filter(a => !a.optional).map(a => a.id);
  assert.ok(dmReq.every(id => have[id]), '干马天尼必选应为 gin + dry_vermouth');
  assert.equal(E.makeable(dm, have, false), 2, '干马天尼应可调');
  assert.equal(E.makeable(byId.negroni, have, false), 1, '尼格罗尼应差一种（甜味美思）');
  assert.equal(E.makeable(byId.negroni, { gin: 1 }, false), 0);

  // onlyRequired=true：缺可选不计入
  const ws = byId.whiskey_sour;
  const wsReq = Object.fromEntries(ws.ingredients.filter(a => !a.optional).map(a => [a.id, 1]));
  assert.equal(E.makeable(ws, wsReq, true), 2, '缺可选时 onlyRequired 应视为可调');
});

test('convertAmount：ml↔oz、可数单位原样返回', () => {
  assert.deepEqual(E.convertAmount({ v: 45, u: 'ml' }, 'oz'), { v: 1.5, u: 'oz' });
  assert.deepEqual(E.convertAmount({ v: 30, u: 'ml' }, 'oz'), { v: 1, u: 'oz' });
  assert.deepEqual(E.convertAmount({ v: 2, u: 'dash' }, 'oz'), { v: 2, u: 'dash' });
  assert.deepEqual(E.convertAmount({ v: 1, u: 'pc' }, 'oz'), { v: 1, u: 'pc' });
  assert.deepEqual(E.convertAmount({ v: 8, u: 'leaf' }, 'oz'), { v: 8, u: 'leaf' });
  assert.deepEqual(E.convertAmount({ v: 45, u: 'ml' }, 'ml'), { v: 45, u: 'ml' });
});

test('fmtAmount：oz 分数、英文单复数、中英单位名', () => {
  assert.equal(E.fmtAmount({ v: 45, u: 'ml' }, 'oz', 'en'), '1½ oz');
  assert.equal(E.fmtAmount({ v: 30, u: 'ml' }, 'oz', 'en'), '1 oz');
  assert.equal(E.fmtAmount({ v: 15, u: 'ml' }, 'oz', 'en'), '½ oz');
  assert.equal(E.fmtAmount({ v: 60, u: 'ml' }, 'oz', 'en'), '2 oz');
  assert.equal(E.fmtAmount({ v: 45, u: 'ml' }, 'oz', 'zh'), '1.5 oz');
  assert.equal(E.fmtAmount({ v: 45, u: 'ml' }, 'ml', 'zh'), '45 ml');
  assert.equal(E.fmtAmount({ v: 45, u: 'ml' }, 'ml', 'en'), '45 ml');
  assert.equal(E.fmtAmount({ v: 2, u: 'dash' }, 'ml', 'zh'), '2 滴');
  assert.equal(E.fmtAmount({ v: 2, u: 'dash' }, 'ml', 'en'), '2 dashes');
  assert.equal(E.fmtAmount({ v: 1, u: 'dash' }, 'ml', 'en'), '1 dash');
  // 英文世界：可数单位永不显示为 oz 小数
  assert.equal(E.fmtAmount({ v: 2, u: 'dash' }, 'oz', 'en'), '2 dashes');
  assert.equal(E.fmtAmount({ v: 8, u: 'leaf' }, 'ml', 'zh'), '8 片');
  assert.equal(E.fmtAmount({ v: 8, u: 'leaf' }, 'ml', 'en'), '8 leaves');
  assert.equal(E.fmtAmount({ v: 1, u: 'leaf' }, 'ml', 'en'), '1 leaf');
});

test('totalAlcoholMl / standardDrinks：计算自洽且按美制标准杯', () => {
  for (const r of recipes) {
    const alc = E.totalAlcoholMl(r, ingTable);
    assert.ok(alc >= 0, `${r.id}: totalAlcoholMl 为负`);
    const manual = r.ingredients.reduce((s, a) => {
      const ing = ingTable[a.id];
      return s + ((a.u === 'ml' || a.u === 'dash') ? a.v * ing.abv / 100 : 0);
    }, 0);
    assert.ok(Math.abs(alc - manual) < 0.1, `${r.id}: totalAlcoholMl=${alc} 与手算 ${manual.toFixed(2)} 不一致`);
    const us = E.standardDrinks(r, ingTable, E.STANDARD_DRINK_ML.us);
    assert.ok(Math.abs(us - alc / E.STANDARD_DRINK_ML.us) < 0.1, `${r.id}: standardDrinks=${us} 不一致`);
  }
});

test('filter：双语搜索（含英文原料）、标签、方法、收藏', () => {
  const opt = { abvCache, favs: [], tags: [], q: '', method: null, maxAbv: null, favOnly: false, ingTable };
  assert.ok(E.filter(recipes, { ...opt, q: 'negroni' }).some(r => r.id === 'negroni'));
  assert.ok(E.filter(recipes, { ...opt, q: 'old fashioned' }).some(r => r.id === 'old_fashioned'));

  // 英文原料名搜索（大小写不敏感）：命中集必须与「原料双语含 vermouth 的酒」完全一致
  const expectVermouth = recipes
    .filter(r => r.ingredients.some(a => String(ingTable[a.id].en).toLowerCase().includes('vermouth')))
    .map(r => r.id).sort();
  const gotLower = E.filter(recipes, { ...opt, q: 'vermouth' }).map(r => r.id).sort();
  const gotUpper = E.filter(recipes, { ...opt, q: 'VERMOUTH' }).map(r => r.id).sort();
  assert.ok(expectVermouth.length >= 5, `期望命中过少: ${expectVermouth}`);
  assert.deepEqual(gotLower, expectVermouth, '小写英文原料搜索漏匹配');
  assert.deepEqual(gotUpper, expectVermouth, '大写英文原料搜索漏匹配');
  // 中文原料搜索同样完整
  const expectWm = recipes
    .filter(r => r.ingredients.some(a => String(ingTable[a.id].zh).includes('味美思')))
    .map(r => r.id).sort();
  assert.deepEqual(E.filter(recipes, { ...opt, q: '味美思' }).map(r => r.id).sort(), expectWm);

  // 英文原料名搜索：命中集合里每款酒的检索面（名称+简介+原料双语）都含 gin
  const hay = r => (r.name.zh + ' ' + r.name.en + ' ' + r.blurb.zh + ' ' + r.blurb.en + ' ' +
    r.ingredients.map(a => ingTable[a.id].zh + ' ' + ingTable[a.id].en).join(' ')).toLowerCase();
  const ginHits = E.filter(recipes, { ...opt, q: 'gin' });
  assert.ok(ginHits.length >= 3, `gin 命中过少: ${ginHits.length}`);
  assert.ok(ginHits.every(r => hay(r).includes('gin')));

  // 中文原料搜索
  assert.ok(E.filter(recipes, { ...opt, q: '金酒' }).length >= 1);

  // 无酒精标签
  const na = E.filter(recipes, { ...opt, tags: ['non_alcoholic'] });
  assert.ok(na.length >= 1);
  assert.ok(na.every(r => r.tags.includes('non_alcoholic')));

  // 方法
  assert.ok(E.filter(recipes, { ...opt, method: 'stir' }).every(r => r.method === 'stir'));

  // 收藏
  assert.deepEqual(E.filter(recipes, { ...opt, favOnly: true, favs: ['mojito'] }).map(r => r.id), ['mojito']);
});

test('pickRandom：空数组 null，返回数组成员', () => {
  assert.equal(E.pickRandom([]), null);
  const arr = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.ok(arr.includes(E.pickRandom(arr)));
});

test('countShakes：阈值 + 时间窗（samples 为 {t, m}，右端点超窗跳过）', () => {
  // 窗口 1000ms、终点 1400：有效区 t≥400。25、20 两次真实摇晃；17/18/16/17 均未过阈
  const s1 = [
    { t: 600, m: 0 }, { t: 700, m: 25 }, { t: 750, m: 5 },
    { t: 1000, m: 22 }, { t: 1050, m: 4 }, { t: 1300, m: 20 }, { t: 1400, m: 3 }
  ];
  assert.equal(E.countShakes(s1, 18, 1000), 2);
  // 全部低于阈值
  assert.equal(E.countShakes([{ t: 600, m: 5 }, { t: 700, m: 8 }], 18, 1000), 0);
  // 旧采样（右端点超窗）不参与计数
  const s3 = [
    { t: 0, m: 0 }, { t: 100, m: 25 }, { t: 150, m: 5 },
    { t: 300, m: 22 }, { t: 350, m: 4 }, { t: 1400, m: 20 }, { t: 1450, m: 3 }
  ];
  assert.equal(E.countShakes(s3, 18, 1000), 0);
  // 无窗口限制：每个超阈值差都计
  const d = [{ t: 0, m: 0 }, { t: 100, m: 25 }, { t: 200, m: 0 }, { t: 300, m: 25 }];
  assert.equal(E.countShakes(d, 18, null), 3);
  // 空输入
  assert.equal(E.countShakes([], 18, 1000), 0);
  assert.equal(E.countShakes(null, 18, 1000), 0);
});
