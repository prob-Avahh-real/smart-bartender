/* 智能调酒师 · 引擎层（纯逻辑：无 DOM / 无 localStorage / 无 Date.now）
 * UMD：浏览器挂在 window.SB.Engine；Node 直接 require。
 * 所有副作用（存储、时钟、传感器）由 main.js 注入。
 */
(function (root, factory) {
  var mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  else { root.SB = root.SB || {}; root.SB.Engine = mod; }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var OZ_FACTOR = 1 / 29.5735; // ml → oz

  /* 单款酒对「我有什么」的判断。optional 素材不计入缺料。 */
  function canMake(recipe, have) {
    var missing = [];
    var optionalMissing = [];
    for (var i = 0; i < recipe.ingredients.length; i++) {
      var ing = recipe.ingredients[i];
      if (!have[ing.id]) {
        if (ing.optional) optionalMissing.push(ing.id);
        else missing.push(ing.id);
      }
    }
    return { ok: missing.length === 0, missing: missing, optionalMissing: optionalMissing };
  }

  /* 库存 → 三档清单：ok 可调 / almost 差一种 / blocked 缺更多。 */
  function makeable(recipes, have) {
    var ok = [], almost = [], blocked = [];
    for (var i = 0; i < recipes.length; i++) {
      var r = recipes[i];
      var c = canMake(r, have);
      if (c.ok) ok.push(r);
      else if (c.missing.length === 1) almost.push({ recipe: r, missing: c.missing });
      else blocked.push({ recipe: r, missing: c.missing });
    }
    return { ok: ok, almost: almost, blocked: blocked };
  }

  /* 实测估算酒精度：酒精总量 /（原料体积 × 方法稀释系数）。
   * 非 ml 单位（方糖/薄荷叶/苦精滴）体积贡献计 0，dash 近似 1ml。 */
  function abvOf(recipe, ingTable, dilution) {
    var alcohol = 0, volume = 0;
    for (var i = 0; i < recipe.ingredients.length; i++) {
      var a = recipe.ingredients[i];
      var ing = ingTable[a.id];
      if (!ing) return -1; // 数据错误显式暴露，禁止静默
      var ml;
      if (a.u === 'ml') ml = a.v;
      else if (a.u === 'dash') ml = a.v;
      else ml = 0;
      alcohol += ml * (ing.abv / 100);
      volume += ml;
    }
    if (volume === 0) return 0;
    var dil = (dilution && dilution[recipe.method] != null) ? dilution[recipe.method] : 1.25;
    return alcohol / (volume * dil) * 100;
  }

  /* 单位换算：仅 ml 用量参与。返回 {v, u} 或原样。 */
  function convertAmount(amount, unit) {
    if (amount.u !== 'ml') return amount;
    if (unit === 'oz') return { v: Math.round(amount.v * OZ_FACTOR * 10) / 10, u: 'oz' };
    return { v: amount.v, u: 'ml' };
  }

  /* 用量显示文案：45 ml / 1.5 oz / 2 滴 / 8 片 / 1 个 / 2 茶匙 / 1 块 */
  function fmtAmount(amount, unit) {
    var a = convertAmount(amount, unit);
    var uZh = { ml: 'ml', oz: 'oz', dash: '滴', leaf: '片', pc: '个', spoon: '茶匙', cube: '块' }[a.u] || a.u;
    var v = (a.u === 'ml' || a.u === 'oz') ? a.v : Math.round(a.v);
    return v + ' ' + uZh;
  }

  /* 列表筛选：q 命中中英文名/blurb；tags 取交集；method/glass 单选；abv 区间。 */
  function filter(recipes, opt) {
    opt = opt || {};
    var q = (opt.q || '').trim().toLowerCase();
    var tags = opt.tags || [];
    var out = [];
    for (var i = 0; i < recipes.length; i++) {
      var r = recipes[i];
      if (opt.method && r.method !== opt.method) continue;
      if (opt.glass && r.glass !== opt.glass) continue;
      if (opt.maxAbv != null) {
        var abv = opt.abvCache[r.id];
        if (abv != null && abv > opt.maxAbv) continue;
      }
      if (opt.noAlcohol && opt.abvCache[r.id] !== 0) continue;
      if (opt.favOnly && (!opt.favs || opt.favs.indexOf(r.id) < 0)) continue;
      if (tags.length) {
        var hit = false;
        for (var t = 0; t < tags.length; t++) if (r.tags.indexOf(tags[t]) >= 0) { hit = true; break; }
        if (!hit) continue;
      }
      if (q) {
        var hay = (r.name.zh + ' ' + r.name.en + ' ' + r.blurb).toLowerCase();
        if (hay.indexOf(q) < 0) continue;
      }
      out.push(r);
    }
    return out;
  }

  function pickRandom(recipes, rng) {
    var r = rng || Math.random;
    return recipes[Math.floor(r() * recipes.length)];
  }

  /* 摇动检测（纯函数）：喂加速度模长序列，返回 1 秒窗口内的峰数。
   * threshold 为模长阈值（m/s²），samples: [{t, m}] 已按时间升序。 */
  function countShakes(samples, threshold, windowMs) {
    threshold = threshold || 18;
    windowMs = windowMs || 1000;
    var peaks = [];
    var rising = false;
    var last = null;
    for (var i = 0; i < samples.length; i++) {
      var s = samples[i];
      if (last && s.m >= threshold && last.m < threshold && !rising) {
        rising = true; // 上升沿
      } else if (last && s.m < threshold && last.m >= threshold && rising) {
        // 下降沿：确认一次峰
        peaks.push(s.t);
        rising = false;
      }
      last = s;
    }
    // 滑动窗口去重：1 秒内只记一次
    var count = 0, winStart = -Infinity;
    for (var j = 0; j < peaks.length; j++) {
      if (peaks[j] - winStart >= windowMs) { count++; winStart = peaks[j]; }
    }
    return count;
  }

  return {
    OZ_FACTOR: OZ_FACTOR,
    canMake: canMake,
    makeable: makeable,
    abvOf: abvOf,
    convertAmount: convertAmount,
    fmtAmount: fmtAmount,
    filter: filter,
    pickRandom: pickRandom,
    countShakes: countShakes
  };
});
