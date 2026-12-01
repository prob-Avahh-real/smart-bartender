/* 智能调酒师 · 引擎层（纯函数，无 DOM / 无 localStorage / 无 Date.now）
 * 所有副作用（本地存储、定时器、传感器）由 main.js 注入。
 * UMD：浏览器挂在 window.SB.Engine；Node 直接 require。
 */
(function (root, factory) {
  var mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  else { root.SB = root.SB || {}; root.SB.Engine = mod; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var OZ_FACTOR = 1 / 29.5735;

  /* 标准杯：美制 14g 纯酒精（≈17.7ml），英制 8g（≈10ml）。英文世界用美制。 */
  var STANDARD_DRINK_ML = { us: 17.7, uk: 10 };

  function abvOf(recipe, ingTable, dilution) {
    var d = dilution || {};
    var alcohol = 0, volume = 0;
    for (var i = 0; i < recipe.ingredients.length; i++) {
      var a = recipe.ingredients[i];
      var ing = ingTable[a.id];
      if (!ing) return -1; /* 数据缺失：显式失败，不伪装 */
      if (a.u === 'ml') { volume += a.v; alcohol += a.v * (ing.abv / 100); }
      else if (a.u === 'dash') { volume += a.v; alcohol += a.v * (ing.abv / 100); } /* 1 dash ≈ 1 ml */
    }
    if (volume <= 0) return 0;
    var f = d[recipe.method] || 1.15;
    return Math.round((alcohol / (volume * f)) * 1000) / 10;
  }

  /* 纯酒精量（ml），用于标准杯换算。单位不可换算的素材（片/个）不参与。 */
  function totalAlcoholMl(recipe, ingTable) {
    var alcohol = 0;
    for (var i = 0; i < recipe.ingredients.length; i++) {
      var a = recipe.ingredients[i];
      var ing = ingTable[a.id];
      if (!ing) return -1;
      if (a.u === 'ml' || a.u === 'dash') alcohol += a.v * (ing.abv / 100);
    }
    return Math.round(alcohol * 10) / 10;
  }

  function standardDrinks(recipe, ingTable, stdMl) {
    var ml = totalAlcoholMl(recipe, ingTable);
    if (ml < 0) return -1;
    return Math.round((ml / (stdMl || STANDARD_DRINK_ML.us)) * 10) / 10;
  }

  /* canMake：非可选材料全有 → {ok:true}；缺的给出 missing（可观测失败） */
  function canMake(recipe, have) {
    var missing = [];
    for (var i = 0; i < recipe.ingredients.length; i++) {
      var a = recipe.ingredients[i];
      if (a.optional) continue;
      if (!have[a.id]) missing.push(a.id);
    }
    if (!missing.length) return { ok: true, missing: [] };
    return { ok: false, missing: missing };
  }

  /* 库存状态机三档：可调(2) / 差一种(1) / 不可调(0)。onlyRequired=true 时忽略可选材料。 */
  function makeable(recipe, have, onlyRequired) {
    var required = [], optionalMissing = 0;
    for (var i = 0; i < recipe.ingredients.length; i++) {
      var a = recipe.ingredients[i];
      if (a.optional) { if (!have[a.id]) optionalMissing++; continue; }
      required.push(a);
    }
    var missing = 0;
    for (var j = 0; j < required.length; j++) if (!have[required[j].id]) missing++;
    if (missing === 0) return optionalMissing > 0 && !onlyRequired ? 1 : 2;
    if (missing === 1 && !onlyRequired) return 1;
    return 0;
  }

  function convertAmount(amount, unit) {
    /* 只有 ml 参与 oz 换算；dash/片/个/块/茶匙 等可数单位保持原样 */
    if (amount.u !== 'ml') return { v: amount.v, u: amount.u };
    if (unit === 'oz') return { v: Math.round(amount.v * OZ_FACTOR * 10) / 10, u: 'oz' };
    return { v: amount.v, u: 'ml' };
  }

  /* 用量显示（locale 感知）：
   * 45 ml / 1½ oz / 2 滴 / 2 dashes / 8 片 / 8 leaves / 1 pc / 2 tsp / 1 cube
   * 英文世界习惯：oz 用分数（½ ¾ ⅓ ⅔）；单复数（1 dash / 2 dashes）。
   */
  var UNIT_NAMES = {
    ml:    { zh: 'ml', en: 'ml' },
    oz:    { zh: 'oz', en: 'oz' },
    dash:  { zh: '滴', en: 'dash' },
    leaf:  { zh: '片', en: 'leaf' },
    pc:    { zh: '个', en: 'pc' },
    spoon: { zh: '茶匙', en: 'tsp' },
    cube:  { zh: '块', en: 'cube' }
  };
  var OZ_FRACS = { 0.25: '¼', 0.5: '½', 0.75: '¾', 0.33: '⅓', 0.67: '⅔' };

  function ozText(v) {
    var whole = Math.floor(v + 1e-9);
    var rem = Math.round((v - whole) * 100) / 100;
    if (rem === 0) return String(whole);
    var f = OZ_FRACS[rem];
    if (f != null) return (whole > 0 ? String(whole) : '') + f;
    return String(Math.round(v * 10) / 10);
  }

  function fmtAmount(amount, unit, locale) {
    var a = convertAmount(amount, unit);
    var en = locale === 'en';
    var v;
    if (a.u === 'oz') v = en ? ozText(a.v) : String(Math.round(a.v * 10) / 10);
    else if (a.u === 'ml') v = String(a.v);
    else v = String(Math.round(a.v));
    var name = UNIT_NAMES[a.u][en ? 'en' : 'zh'];
    if (en && (a.u === 'dash' || a.u === 'leaf')) {
      /* 英文单复数：1 dash / 2 dashes；1 leaf / 8 leaves */
      name = a.v === 1 ? name : (a.u === 'dash' ? 'dashes' : 'leaves');
    }
    return v + ' ' + name;
  }

  /* 筛选：q 同时匹配双语名称/blurb/原料名（须传 ingTable）；tags 为标签 id 数组；
   * favOnly / method / maxAbv 为可选条件。abvCache 用于 maxAbv 快速判定（miss 时不筛除）。 */
  function filter(recipes, opt) {
    opt = opt || {};
    var q = (opt.q || '').trim().toLowerCase();
    var tags = opt.tags || [];
    var ingTable = opt.ingTable || null;
    var out = [];
    for (var i = 0; i < recipes.length; i++) {
      var r = recipes[i];
      if (opt.method && r.method !== opt.method) continue;
      if (opt.glass && r.glass !== opt.glass) continue;
      if (opt.maxAbv != null) {
        var abv = opt.abvCache ? opt.abvCache[r.id] : null;
        if (abv != null && abv > opt.maxAbv) continue;
      }
      if (opt.favOnly && (!opt.favs || opt.favs.indexOf(r.id) < 0)) continue;
      if (tags.length) {
        var hit = false;
        for (var t = 0; t < tags.length; t++) {
          if (r.tags.indexOf(tags[t]) >= 0) { hit = true; break; }
        }
        if (!hit) continue;
      }
      if (q) {
        /* 整串统一小写：名称+blurb+原料名（先拼接后小写，原料名大小写也要可搜） */
        var hay = r.name.zh + ' ' + r.name.en + ' ' + r.blurb.zh + ' ' + r.blurb.en;
        if (ingTable) {
          for (var a = 0; a < r.ingredients.length; a++) {
            var ing = ingTable[r.ingredients[a].id];
            if (ing) hay += ' ' + ing.zh + ' ' + ing.en;
          }
        }
        if (hay.toLowerCase().indexOf(q) < 0) continue;
      }
      out.push(r);
    }
    return out;
  }

  function pickRandom(arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  /* 摇晃检测：时间窗（windowMs）内相邻采样幅度差超过阈值计 1 下。
   * samples: [{t, m}]，由调用方（传感器层）构造；引擎不依赖采样率。 */
  function countShakes(samples, threshold, windowMs) {
    if (!samples || !samples.length) return 0;
    var end = samples[samples.length - 1].t;
    var n = 0;
    for (var i = 1; i < samples.length; i++) {
      if (windowMs && end - samples[i].t > windowMs) continue;
      if (Math.abs(samples[i].m - samples[i - 1].m) > (threshold || 2)) n++;
    }
    return n;
  }

  return {
    OZ_FACTOR: OZ_FACTOR,
    STANDARD_DRINK_ML: STANDARD_DRINK_ML,
    abvOf: abvOf,
    totalAlcoholMl: totalAlcoholMl,
    standardDrinks: standardDrinks,
    canMake: canMake,
    makeable: makeable,
    convertAmount: convertAmount,
    fmtAmount: fmtAmount,
    filter: filter,
    pickRandom: pickRandom,
    countShakes: countShakes
  };
});
