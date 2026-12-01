/* 智能调酒师 · 渲染层（纯 HTML 字符串生成，无副作用、不读 localStorage）
 * 依赖：SB.DATA（内容）、SB.Engine（纯函数）、SB.I18N（UI 文案）。
 * 当前语言/单位从 state（由 main.js 注入）读取：state.locale、state.unit。
 * 渲染层不缓存全局语言，每次按 state.locale 取值，语言切换只需重渲染。
 */
(function (root) {
  'use strict';

  var D = root.SB.DATA;
  var E = root.SB.Engine;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 取文案：本语言缺失时回退中文，再缺失则返回键名（可观测） */
  function T(loc, k) {
    var dict = (root.SB.I18N && root.SB.I18N[loc]) || {};
    if (dict[k] != null) return dict[k];
    var zh = root.SB.I18N && root.SB.I18N.zh;
    if (zh && zh[k] != null) return zh[k];
    return k;
  }

  /* 双语显示：主语言在前，副语言（小字）在后。英文世界默认看英文名。 */
  function namePair(r, loc) {
    return loc === 'en'
      ? { big: r.name.en, sub: r.name.zh }
      : { big: r.name.zh, sub: r.name.en };
  }

  var ICONS = {
    muddle: '🌿', shake: '🔀', stir: '🌀', pour: '🍸', blend: '🌀', garnish: '🍒', glass: '🧊'
  };
  function icon(action) { return ICONS[action] || '🍸'; }

  function abvChip(abv) {
    if (!abv || abv <= 0) return '';
    var cls = abv > 30 ? 'hi' : (abv > 15 ? 'mid' : 'lo');
    return '<span class="abv ' + cls + '">' + abv.toFixed(1) + '%</span>';
  }

  /* ── 卡片（酒单网格）── */
  function cardHTML(r, abv, extra, s) {
    var loc = s.locale;
    var tags = r.tags.slice(0, 3).map(function (t) {
      return '<span class="tag">' + esc(D.TAGS[t] ? D.TAGS[t][loc] : t) + '</span>';
    }).join('');
    var nm = namePair(r, loc);
    var miss = '';
    if (extra && extra.missing && extra.missing.length) {
      var names = extra.missing.map(function (id) {
        return D.ingredients[id] ? D.ingredients[id][loc] : id;
      }).join(loc === 'en' ? ', ' : '、');
      miss = '<span class="miss">' + esc(T(loc, 'missLabel').replace('{items}', names)) + '</span>';
    }
    return '<button class="card" data-open="' + r.id + '">' +
      '<span class="l"><span class="nm">' + esc(nm.big) + '</span>' +
      '<span class="nm2">' + esc(nm.sub) + '</span>' +
      '<span class="tags">' + tags + '</span></span>' +
      '<span class="r"><span class="m-badge">' + esc(D.METHODS[r.method][loc]) + '</span>' +
      abvChip(abv) + miss + '</span></button>';
  }

  /* ── 首页：酒单 ── */
  function home(s) {
    var loc = s.locale;
    var list;
    if (s.mode === 'makeable') {
      list = E.filter(D.cocktails, {
        q: '', tags: [], method: null, maxAbv: null,
        favOnly: false, favs: s.favs, abvCache: s.abvCache, ingTable: D.ingredients
      });
    } else {
      list = E.filter(D.cocktails, {
        q: s.q, tags: s.tagSel, method: s.methodSel, maxAbv: null,
        favOnly: s.favOnly, favs: s.favs, abvCache: s.abvCache, ingTable: D.ingredients
      });
    }

    var ok = [], almost = [], blocked = [];
    list.forEach(function (r) {
      var m = E.makeable(r, s.have, false);
      if (m === 2) ok.push(r);
      else if (m === 1) almost.push(r);
      else blocked.push(r);
    });

    var html = '';
    if (s.mode === 'makeable') {
      html += '<p class="hint makeable-hint">' + T(loc, 'shakeHint') + '</p>' +
        '<div class="chips"><button class="chip on" data-mode-exit>' + T(loc, 'chipAll') + '</button></div>';
    } else {
      var chips = '';
      var tagIds = ['sour', 'sweet', 'bitter', 'refreshing', 'rich', 'non_alcoholic'];
      tagIds.forEach(function (id) {
        var on = s.tagSel.indexOf(id) >= 0;
        chips += '<button class="chip' + (on ? ' on' : '') + '" data-tag="' + id + '">' +
          esc(D.TAGS[id][loc]) + '</button>';
      });
      Object.keys(D.METHODS).forEach(function (m) {
        var on = s.methodSel === m;
        chips += '<button class="chip' + (on ? ' on' : '') + '" data-method="' + m + '">' +
          esc(D.METHODS[m][loc]) + '</button>';
      });
      chips += '<button class="chip' + (s.favOnly ? ' on' : '') + '" data-favonly>' + T(loc, 'favChip') + '</button>';
      html += '<input id="search" class="search" type="search" placeholder="' + esc(T(loc, 'searchPh')) +
        '" value="' + esc(s.q) + '">' +
        '<div class="chips">' + chips + '</div>';
    }

    if (!list.length) {
      html += '<div class="empty">' + T(loc, 'emptyList') + '</div>';
    } else {
      html += '<div class="count-pill">' + esc(T(loc, 'secCount').replace('{n}', list.length)) + '</div>';
      html += sectionHTML(T(loc, 'secOk'), ok, s);
      html += sectionHTML(T(loc, 'secAlmost'), almost, s);
      html += sectionHTML(T(loc, 'secBlocked'), blocked, s);
    }
    return html;
  }

  function sectionHTML(title, arr, s) {
    if (!arr.length) return '';
    var cards = arr.map(function (r) {
      var extra = {};
      if (s.mode === 'makeable') {
        var cm = E.canMake(r, s.have);
        if (!cm.ok) extra.missing = cm.missing;
      }
      return cardHTML(r, s.abvCache[r.id], extra, s);
    }).join('');
    return '<h3 class="sec">' + title + '<span class="sec-n">' + arr.length + '</span></h3>' +
      '<div class="grid">' + cards + '</div>';
  }

  /* ── 酒柜页 ── */
  function inventory(s) {
    var loc = s.locale;
    var makable = [], oneAway = 0;
    D.cocktails.forEach(function (r) {
      var m = E.makeable(r, s.have, false);
      if (m === 2) makable.push(r);
      else if (m === 1) oneAway++;
    });
    var html =
      '<div class="inv-summary">' +
      '<div class="nums">' + T(loc, 'invCan').replace('{n}', '<b>' + makable.length + '</b>') + '</div>' +
      (oneAway > 0 ? '<span class="almost"> · ' + T(loc, 'invAlmost').replace('{n}', oneAway) + '</span>' : '') +
      (makable.length ? '<button class="inv-view" data-gotomakeable>' + T(loc, 'invView') + '</button>' : '') +
      '</div>';

    var kindOrder = ['spirit', 'liqueur', 'juice', 'syrup', 'soft', 'other'];
    kindOrder.forEach(function (kind) {
      var rows = '';
      Object.keys(D.ingredients).forEach(function (id) {
        var ing = D.ingredients[id];
        if (ing.kind !== kind) return;
        var on = !!s.have[id];
        rows += '<label class="ing-row' + (on ? ' on' : '') + '">' +
          '<input type="checkbox" data-ing="' + id + '"' + (on ? ' checked' : '') + '>' +
          '<span class="ck">' + (on ? '✓' : '') + '</span>' +
          '<span class="ing-name">' + esc(ing[loc]) + '</span>' +
          (ing.abv > 0 ? '<span class="ing-abv">' + ing.abv + '%</span>' : '') +
          '</label>';
      });
      if (!rows) return;
      html += '<h3 class="sec">' + esc(D.KINDS[kind][loc]) + '</h3><div class="ing-list">' + rows + '</div>';
    });

    if (!Object.keys(s.have).length) {
      html += '<p class="hint">' + T(loc, 'emptyBar') + '</p>';
    }
    return html;
  }

  /* ── 配方页 ── */
  function recipe(s) {
    var loc = s.locale;
    var r = s.recipe;
    var nm = namePair(r, loc);
    var fav = s.favs.indexOf(r.id) >= 0;
    var html =
      '<div class="recipe-head">' +
      '<button class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + r.id + '" aria-label="' + T(loc, 'favAria') + '">' +
      (fav ? '❤️' : '🤍') + '</button>' +
      '<button class="back" data-back>' + T(loc, 'back') + '</button>' +
      '<h2>' + esc(nm.big) + '</h2>' +
      '<div class="nm2">' + esc(nm.sub) + '</div>' +
      '<div class="blurb">' + esc(r.blurb[loc]) + '</div>' +
      '<div class="meta">' +
      '<span class="m-badge">' + esc(D.METHODS[r.method][loc]) + '</span>' +
      '<span class="m-badge glass">' + (D.GLASSES[r.glass] ? esc(D.GLASSES[r.glass][loc]) : '') + '</span>' +
      '<span class="m-badge">' + esc(T(loc, 'garnishPrefix')) + esc(r.garnish[loc]) + '</span>' +
      '</div></div>';

    var abv = s.abvCache[r.id] || 0;
    html += '<div class="abv-bar-wrap"><span class="abv-label">' + T(loc, 'abvLabel') + '</span>' +
      '<div class="abv-bar"><i style="width:' + Math.min(100, abv * 2) + '%"></i></div>' +
      '<span class="abv-val">' + abv.toFixed(1) + '%</span></div>';

    var alc = E.totalAlcoholMl(r, D.ingredients);
    if (alc > 0) {
      var std = E.standardDrinks(r, D.ingredients, E.STANDARD_DRINK_ML.us);
      html += '<div class="alc-note">' +
        esc(T(loc, 'alcTotal').replace('{ml}', alc).replace('{n}', std)) + '</div>';
    }

    html += '<div class="recipe-panel">' +
      '<h3 class="sec">' + esc(T(loc, 'recipePanel').replace('{u}', s.unit === 'oz' ? 'oz' : 'ml')) + '</h3>' +
      '<ul class="ing-rows">';
    r.ingredients.forEach(function (a) {
      var ing = D.ingredients[a.id];
      var amt = E.fmtAmount(a, s.unit, loc);
      var note = a.note ? ' <span class="ing-note">' + esc(a.note[loc] || a.note.zh) + '</span>' : '';
      var opt = a.optional ? ' <span class="ing-opt">' + T(loc, 'optional') + '</span>' : '';
      html += '<li><span class="ing-name">' + (ing ? esc(ing[loc]) : esc(a.id)) + '</span>' +
        '<span class="ing-amt">' + esc(amt) + note + opt + '</span></li>';
    });
    html += '</ul></div>';

    html += '<div class="steps-panel"><h3 class="sec">' + T(loc, 'stepsTitle') + '</h3><ol class="steps">';
    r.steps.forEach(function (st) {
      var text = st.t[loc] || st.t.zh;
      var t = st.time ? ' <span class="st-time">⏱ ' + st.time + 's</span>' : '';
      html += '<li><span class="st-ico">' + icon(st.action) + '</span>' +
        '<span class="st-text">' + esc(text) + t + '</span></li>';
    });
    html += '</ol></div>';

    html += '<button class="cta" data-make="' + r.id + '">' + T(loc, 'ctaMake') + '</button>';
    return html;
  }

  /* ── 完成页 ── */
  function done(s) {
    var loc = s.locale;
    var r = s.recipe;
    return '<div class="done-wrap"><div class="done-ico">🥂</div>' +
      '<h2>' + T(loc, 'doneTitle') + esc(r.name[loc]) + '</h2>' +
      '<p class="hint">' + T(loc, 'doneHint').replace('{garnish}', esc(r.garnish[loc])) + '</p>' +
      '<div class="done-bar"><button class="m-btn main" data-done-restart>' + T(loc, 'doneRestart') + '</button>' +
      '<button class="m-btn" data-done-exit>' + T(loc, 'doneExit') + '</button></div></div>';
  }

  /* ── 制作页（分步计时；state.done 时渲染完成页）── */
  function make(s) {
    var loc = s.locale;
    if (s.done) return done(s);
    var r = s.recipe;
    var st = r.steps[s.stepIdx] || r.steps[r.steps.length - 1];
    var text = st.t[loc] || st.t.zh;
    var running = !!(s.timer && s.timer.running);
    var tLeft = s.timer ? s.timer.left : 0;
    var timerHtml = s.timer
      ? '<div class="timer-wrap"><span class="t-num">' + T(loc, 'mSecUnit') + '<b>' + tLeft + '</b></span>' +
        '<span class="t-state">' + (running ? T(loc, 'mTiming') : T(loc, 'mPaused')) + '</span></div>'
      : '';
    var html =
      '<div class="make-head"><button class="back" data-make-exit>' + T(loc, 'mExit') + '</button>' +
      '<span class="m-title">' + esc(T(loc, 'mTitle')
        .replace('{name}', r.name[loc])
        .replace('{i}', s.stepIdx + 1)
        .replace('{n}', r.steps.length)) + '</span></div>' +
      '<div class="step-card"><span class="step-n">STEP ' + (s.stepIdx + 1) + '</span>' +
      '<span class="st-ico big">' + icon(st.action) + '</span>' +
      '<p class="step-text">' + esc(text) + '</p>' + timerHtml;
    if (st.action === 'shake') {
      html += '<div class="shake-count">' + T(loc, 'shakes').replace('{n}', '<b>' + s.shakes + '</b>') + '</div>';
    }
    var pauseBtn = s.timer
      ? '<button class="m-btn main" data-step-pause>' + (running ? T(loc, 'mPause') : T(loc, 'mResume')) + '</button>'
      : '';
    html += '</div>' +
      '<div class="make-bar"><button class="m-btn" data-step-prev>' + T(loc, 'mPrev') + '</button>' +
      pauseBtn +
      '<button class="m-btn' + (s.timer ? '' : ' main') + '" data-step-next>' + T(loc, 'mNext') + '</button></div>';
    return html;
  }

  /* ── 随机推荐模态框 ── */
  function modal(s) {
    var loc = s.locale;
    var r = s.random;
    if (!r) return '';
    var nm = namePair(r, loc);
    return '<div class="modal-card"><h3>' + T(loc, 'randTitle') + '</h3>' +
      '<div class="modal-name">' + esc(nm.big) + '</div>' +
      '<div class="nm2">' + esc(nm.sub) + '</div>' +
      '<div class="modal-badges">' +
      '<span class="m-badge">' + esc(D.METHODS[r.method][loc]) + '</span>' +
      abvChip(s.abvCache[r.id]) +
      '<span class="tag">' + esc(D.TAGS[r.tags[0]] ? D.TAGS[r.tags[0]][loc] : '') + '</span>' +
      '</div>' +
      '<div class="modal-actions">' +
      '<button class="m-btn" data-random-again>' + T(loc, 'randAgain') + '</button>' +
      '<button class="m-btn main" data-random-open="' + r.id + '">' + T(loc, 'randGo') + '</button>' +
      '</div></div>';
  }

  root.SB.UI = {
    home: home,
    inventory: inventory,
    recipe: recipe,
    make: make,
    done: done,
    modal: modal
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
