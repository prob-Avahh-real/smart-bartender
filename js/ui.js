/* 智能调酒师 · 界面层（渲染 + 交互标记；无业务规则，规则全在 engine.js） */
(function (root) {
  'use strict';
  var D = root.SB.DATA, E = root.SB.Engine;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var ICONS = { shake: '💪', stir: '🥄', muddle: '🌿', pour: '🥃', garnish: '🍊', blend: '🌀' };

  function icon(action) { return ICONS[action] || '🍸'; }

  function abvChip(abv) {
    var t = abv <= 0 ? '0%' : Math.round(abv) + '%';
    return '<span class="abv-chip">' + t + '</span>';
  }

  function cardHTML(r, abv, extra) {
    var tags = r.tags.slice(0, 3).map(function (t) { return '<span class="tag">' + t + '</span>'; }).join('');
    var miss = extra && extra.missing
      ? '<span class="miss">差 ' + extra.missing.map(function (id) { return D.ingredients[id].zh; }).join('、') + '</span>'
      : '';
    return '<button class="card" data-open="' + r.id + '">' +
      '<span class="l"><span class="zh">' + esc(r.name.zh) + '</span>' +
      '<span class="en">' + esc(r.name.en) + '</span>' +
      '<span class="tags">' + tags + '</span></span>' +
      '<span class="r"><span class="m-badge">' + D.METHODS[r.method].zh + '</span>' + abvChip(abv) + miss + '</span></button>';
  }

  function sectionHTML(title, list, abvCache, withMissing) {
    if (!list.length) return '';
    var body = list.map(function (item) {
      var r = withMissing ? item.recipe : item;
      return cardHTML(r, abvCache[r.id], withMissing ? item : null);
    }).join('');
    return '<div class="section-title">' + title + '<span class="count-pill">' + list.length + '</span></div>' +
      '<div class="list">' + body + '</div>';
  }

  /* ── 首页 ── */
  function home(s) {
    var html = '<input id="search" placeholder="搜索酒名 / 原料，如 “gin” “酸”…" value="' + esc(s.q) + '">';

    if (s.mode === 'makeable') {
      html += '<div class="chips"><button class="chip on" data-mode-exit>🍹 返回全部酒单</button></div>';
      var m = E.makeable(D.cocktails, s.have);
      html += sectionHTML('✅ 现在能调', m.ok, s.abvCache);
      html += sectionHTML('🍋 差一种材料', m.almost, s.abvCache, true);
      html += sectionHTML('❌ 还缺不少', m.blocked, s.abvCache, true);
      if (!m.ok.length && !m.almost.length && !m.blocked.length)
        html += '<div class="empty">酒柜还是空的，去「酒柜」勾选你有的材料吧</div>';
    } else {
      var methods = ['shake', 'stir', 'build', 'muddle', 'blend'];
      html += '<div class="chips">' + methods.map(function (mth) {
        return '<button class="chip' + (s.methodSel === mth ? ' on' : '') + '" data-method="' + mth + '">' +
          '<span class="m-badge">' + D.METHODS[mth].zh + '</span></button>';
      }).join('') + '</div>';
      var tags = ['酸', '甜', '苦', '清爽', '浓郁', '无酒精'];
      html += '<div class="chips">' + tags.map(function (t) {
        return '<button class="chip' + (s.tagSel.indexOf(t) >= 0 ? ' on' : '') + '" data-tag="' + t + '">' + t + '</button>';
      }).join('') +
        '<button class="chip' + (s.favOnly ? ' on' : '') + '" data-favonly>❤️ 收藏</button>' +
        '</div>';

      var list = E.filter(D.cocktails, {
        q: s.q, tags: s.tagSel, method: s.methodSel, glass: null,
        maxAbv: null, noAlcohol: s.tagSel.indexOf('无酒精') >= 0,
        favOnly: s.favOnly, favs: s.favs, abvCache: s.abvCache
      });
      if (!list.length) {
        html += '<div class="empty">没有匹配的酒 🤷<br>换个关键词或清除筛选试试</div>';
      } else {
        html += '<div class="section-title">共 ' + list.length + ' 款</div><div class="list">' +
          list.map(function (r) { return cardHTML(r, s.abvCache[r.id]); }).join('') + '</div>';
      }
    }
    if (s.hintShown !== true) {
      html += '<div class="empty" style="padding:14px 0 0">📳 摇一摇手机，随机推荐一杯</div>';
    }
    return html;
  }

  /* ── 酒柜 ── */
  function inventory(s) {
    var m = E.makeable(D.cocktails, s.have);
    var html = '<div class="summary">' +
      '<div class="nums">可调 <b>' + m.ok.length + '</b> 款' +
      (m.almost.length ? ' · <span class="almost">差一种 ' + m.almost.length + '</span>' : '') +
      '</div>' +
      '<button data-gotomakeable>查看可调清单</button></div>';

    var kindOrder = ['spirit', 'liqueur', 'juice', 'syrup', 'soft', 'other'];
    for (var k = 0; k < kindOrder.length; k++) {
      var kind = kindOrder[k];
      var ids = Object.keys(D.ingredients).filter(function (id) { return D.ingredients[id].kind === kind; });
      html += '<div class="kind-group"><div class="kind-label">' + D.KINDS[kind].zh + '</div><div class="ing-grid">' +
        ids.map(function (id) {
          var ing = D.ingredients[id];
          var on = !!s.have[id];
          return '<button class="ing' + (on ? ' on' : '') + '" data-ing="' + id + '">' +
            esc(ing.zh) + (ing.abv > 0 ? '<span class="abv-t">' + ing.abv + '%</span>' : '') + '</button>';
        }).join('') + '</div></div>';
    }
    return html;
  }

  /* ── 配方详情 ── */
  function recipe(s) {
    var r = s.recipe;
    var abv = s.abvCache[r.id];
    var fav = s.favs.indexOf(r.id) >= 0;
    var html = '<div class="recipe-top"><button class="back-btn" data-back>‹ 返回</button>' +
      '<button class="fav-btn' + (fav ? ' on' : '') + '" data-fav="' + r.id + '" aria-label="收藏">' + (fav ? '❤️' : '🤍') + '</button></div>' +
      '<div class="recipe-head"><h2>' + esc(r.name.zh) + '</h2>' +
      '<div class="en">' + esc(r.name.en) + '</div>' +
      '<div class="blurb">' + esc(r.blurb) + '</div>' +
      '<div class="meta-row">' +
      '<span class="meta">' + D.METHODS[r.method].zh + '</span>' +
      '<span class="meta">' + D.GLASSES[r.glass].zh + '</span>' +
      '<span class="meta">装饰：' + esc(r.garnish.zh) + '</span>' +
      '</div>' +
      '<div class="abv-bar-wrap"><div class="abv-bar-label"><span>酒精度</span><b>' + (abv <= 0 ? '0%' : Math.round(abv) + '%') + '</b></div>' +
      '<div class="abv-bar"><i style="width:' + Math.min(100, abv / 45 * 100) + '%"></i></div></div></div>';

    html += '<div class="panel"><h3>配方（' + (s.unit === 'oz' ? 'oz' : 'ml') + '）</h3>' +
      r.ingredients.map(function (a) {
        var ing = D.ingredients[a.id];
        return '<div class="ing-row"><span>' + esc(ing.zh) +
          (a.note ? ' <span class="note">' + esc(a.note) + '</span>' : '') +
          (a.optional ? ' <span class="note">可选</span>' : '') +
          '</span><span class="amt">' + E.fmtAmount(a, s.unit) + '</span></div>';
      }).join('') + '</div>';

    html += '<div class="panel"><h3>步骤</h3>' +
      r.steps.map(function (st, i) {
        var time = st.time ? '<span class="step-time">⏱ ' + st.time + 's</span>' : '';
        return '<div class="step-row"><span class="step-num">' + (i + 1) + '</span>' +
          '<span class="step-t">' + (st.action ? icon(st.action) + ' ' : '') + esc(st.t) + '</span>' + time + '</div>';
      }).join('') + '</div>';

    html += '<button class="cta" data-make="' + r.id + '">开始制作 🍸</button>';
    return html;
  }

  /* ── 分步制作 ── */
  function make(s) {
    var r = s.recipe;
    var st = r.steps[s.stepIdx];
    if (s.done) {
      return '<div class="done-wrap"><div class="big">🍸</div><h2>完成！' + esc(r.name.zh) + '</h2>' +
        '<div class="hint">最后一步：' + esc(r.garnish.zh) + '<br>干杯 🥂</div>' +
        '<div class="m-controls" style="margin-top:24px">' +
        '<button class="m-btn wide" data-done-restart>再来一杯</button>' +
        '<button class="m-btn primary wide" data-done-exit>回到酒单</button></div></div>';
    }
    var timed = !!st.time;
    var t = s.timer;
    var left = t ? t.left : 0;
    var ring = '';
    if (timed && t) {
      var C = 2 * Math.PI * 56;
      var frac = t.total > 0 ? left / t.total : 0;
      ring = '<div class="timer-ring">' +
        '<svg width="150" height="150" viewBox="0 0 120 120">' +
        '<circle cx="60" cy="60" r="56" fill="none" stroke="var(--card2)" stroke-width="6"/>' +
        '<circle cx="60" cy="60" r="56" fill="none" stroke="var(--accent)" stroke-width="6" stroke-linecap="round" ' +
        'stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - frac)).toFixed(1) + '"/></svg>' +
        '<div class="t-num"><b>' + left + '</b><span>秒 · ' + (t.running ? '计时中' : '已暂停') + '</span></div></div>';
    }
    var shakes = st.action === 'shake'
      ? '<div class="shake-count">摇了 <b>' + s.shakes + '</b> 下 💪</div>' : '';
    var dots = r.steps.map(function (_, i) {
      return '<i class="' + (i < s.stepIdx ? 'done' : (i === s.stepIdx ? 'cur' : '')) + '"></i>';
    }).join('');
    var controls = '<div class="m-controls">' +
      '<button class="m-btn" data-step-prev ' + (s.stepIdx === 0 ? 'disabled' : '') + '>‹ 上一步</button>' +
      (timed
        ? '<button class="m-btn primary" data-step-pause>' + (t.running ? '⏸ 暂停' : '▶ 继续') + '</button>'
        : '<button class="m-btn" data-step-prev-x style="visibility:hidden">.</button>') +
      '<button class="m-btn primary" data-step-next>' + (s.stepIdx === r.steps.length - 1 ? '完成 ✅' : '下一步 ›') + '</button>' +
      '</div>';
    return '<div class="m-top"><span class="m-title">' + esc(r.name.zh) + ' · 第 ' + (s.stepIdx + 1) + '/' + r.steps.length + ' 步</span>' +
      '<button class="m-exit" data-make-exit>✕ 退出</button></div>' +
      '<div class="m-body">' +
      '<div class="m-icon">' + icon(st.action) + '</div>' +
      '<div class="m-step">STEP ' + (s.stepIdx + 1) + '</div>' +
      '<div class="m-text">' + esc(st.t) + '</div>' +
      ring + shakes +
      '<div class="m-progress">' + dots + '</div>' +
      '</div>' + controls;
  }

  /* ── 摇一摇推荐 ── */
  function modal(s) {
    if (!s.random) return '';
    var r = s.random;
    return '<div class="modal-card"><div class="m-title2">🎲 摇一摇 · 今日推荐</div>' +
      '<h3>' + esc(r.name.zh) + '</h3><div class="en">' + esc(r.name.en) + '</div>' +
      '<div class="row"><span class="m-badge">' + D.METHODS[r.method].zh + '</span>' + abvChip(s.abvCache[r.id]) +
      '<span class="m-badge">' + D.GLASSES[r.glass].zh + '</span></div>' +
      '<button class="go" data-random-open="' + r.id + '">看看怎么做</button>' +
      '<br><button class="again" data-random-again>再摇一次</button></div>';
  }

  root.SB = root.SB || {};
  root.SB.UI = { home: home, inventory: inventory, recipe: recipe, make: make, modal: modal, esc: esc, icon: icon };
})(typeof globalThis !== 'undefined' ? globalThis : this);
