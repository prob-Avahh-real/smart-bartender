/* 智能调酒师 · 装配层（状态 + 存储 + 传感器 + 计时，唯一有副作用的一层） */
(function (root) {
  'use strict';
  var D = root.SB.DATA, E = root.SB.Engine, UI = root.SB.UI;

  /* ── 存储（可替换边界） ── */
  var store = {
    get: function (k, fb) {
      try { var v = localStorage.getItem(k); return v == null ? fb : JSON.parse(v); }
      catch (e) { return fb; }
    },
    set: function (k, v) {
      try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 存储不可用不致命 */ }
    }
  };

  /* ── 语言检测：本地存储 > 浏览器语言（en* → 英文，其余中文） ── */
  function detectLocale() {
    var saved = store.get('sb.locale', null);
    if (saved === 'en' || saved === 'zh') return saved;
    var nav = (root.navigator && root.navigator.language ? root.navigator.language : '').toLowerCase();
    return nav.indexOf('en') === 0 ? 'en' : 'zh';
  }

  /* ── 状态 ── */
  var state = {
    tab: 'home',
    mode: 'browse',
    recipeId: null,
    stepIdx: 0,
    done: false,
    q: '',
    methodSel: null,
    tagSel: [],
    favOnly: false,
    locale: detectLocale(),
    unit: store.get('sb.unit', null),
    have: store.get('sb.have', {}),
    favs: store.get('sb.favs', []),
    abvCache: {},
    timer: null,
    shakes: 0,
    random: null,
    hintShown: false
  };
  state.abvCache = D.cocktails.reduce(function (acc, r) {
    acc[r.id] = E.abvOf(r, D.ingredients, D.DILUTION);
    return acc;
  }, {});

  /* 单位默认：英文世界 oz，中文 ml（用户手动切换过则永远以存储为准） */
  if (!state.unit) state.unit = state.locale === 'en' ? 'oz' : 'ml';

  var $screen = document.getElementById('screen');
  var $modal = document.getElementById('modal');
  var timerIv = null;
  var samples = [];   // 加速度样本 {t, m}
  var lastTilt = 0;

  function recipeById(id) { return D.cocktails.find(function (r) { return r.id === id; }); }

  /* ── UI 文案：按当前语言取 i18n；缺失回退中文，再缺失回退键名（可观测） ── */
  var I = root.SB.I18N;
  function T(k) {
    var dict = (I && I[state.locale]) || {};
    if (dict[k] != null) return dict[k];
    var zh = I && I.zh;
    if (zh && zh[k] != null) return zh[k];
    return k;
  }

  /* ── 渲染 ── */
  function render() {
    state.recipe = state.recipeId ? recipeById(state.recipeId) : null;
    var html;
    if (state.recipeId) {
      html = UI.recipe(state);
    } else if (state.tab === 'inventory') {
      html = UI.inventory(state);
    } else {
      html = UI.home(state);
    }
    $screen.innerHTML = html;

    document.getElementById('unit-btn').textContent = state.unit === 'oz' ? 'oz' : 'ml';
    document.getElementById('tab-home').className = state.tab === 'home' ? 'on' : '';
    document.getElementById('tab-inv').className = state.tab === 'inventory' ? 'on' : '';
    var subKey = state.tab === 'home' ? (state.mode === 'makeable' ? 'subMakeable' : 'subAll') : 'subBar';
    document.getElementById('topbar-sub').textContent = T(subKey).replace('{n}', D.cocktails.length);
    document.getElementById('app-title').textContent = T('appTitle');
    document.getElementById('tab-home-label').textContent = T('tabDrinks');
    document.getElementById('tab-inv-label').textContent = T('tabBar');
    document.getElementById('lang-btn').textContent = state.locale === 'en' ? 'EN' : '中';
    document.getElementById('lang-btn').setAttribute('aria-label', T('ariaLang'));
    document.getElementById('dice-btn').setAttribute('aria-label', T('ariaDice'));
    document.getElementById('unit-btn').setAttribute('aria-label', T('ariaUnit'));
    document.documentElement.lang = state.locale === 'en' ? 'en' : 'zh-CN';
    renderModal();
  }

  function renderModal() {
    if (state.random) {
      $modal.innerHTML = UI.modal(state);
      $modal.className = 'show';
    } else {
      $modal.className = '';
      $modal.innerHTML = '';
    }
  }

  function renderMake() {
    var r = recipeById(state.recipeId);
    if (!r) return;
    state.recipe = r;
    // 分步模式独占视图：直接替换主区并隐藏底栏
    var wrap = document.createElement('div');
    wrap.className = 'make';
    wrap.id = 'make-wrap';
    wrap.innerHTML = UI.make(state);
    var old = document.getElementById('make-wrap');
    if (old) old.remove();
    document.body.appendChild(wrap);
    document.body.style.overflow = 'hidden';
  }

  function closeMake() {
    var w = document.getElementById('make-wrap');
    if (w) w.remove();
    document.body.style.overflow = '';
    stopTimer();
    state.stepIdx = 0; state.done = false; state.shakes = 0; state.timer = null;
    samples = [];
    render();
  }

  /* ── 计时器 ── */
  function stopTimer() { if (timerIv) { clearInterval(timerIv); timerIv = null; } }

  function startTimer(total) {
    state.timer = { total: total, left: total, running: true, endAt: Date.now() + total * 1000 };
    stopTimer();
    timerIv = setInterval(function () {
      if (!state.timer || !state.timer.running) return;
      var left = Math.max(0, Math.ceil((state.timer.endAt - Date.now()) / 1000));
      state.timer.left = left;
      var num = document.querySelector('#make-wrap .t-num b');
      if (num) num.textContent = left;
      if (left <= 0) {
        buzz(3);
        nextStep(true);
      }
    }, 200);
  }

  function pauseTimer() {
    if (!state.timer) return;
    if (state.timer.running) {
      state.timer.left = Math.max(0, Math.ceil((state.timer.endAt - Date.now()) / 1000));
      state.timer.running = false;
    } else {
      state.timer.running = true;
      state.timer.endAt = Date.now() + state.timer.left * 1000;
    }
    refreshMake();
  }

  function refreshMake() {
    state.recipe = state.recipeId ? recipeById(state.recipeId) : null;
    var w = document.getElementById('make-wrap');
    if (w) w.innerHTML = UI.make(state);
  }

  /* ── 分步流程 ── */
  function enterStep() {
    var r = recipeById(state.recipeId);
    var st = r.steps[state.stepIdx];
    state.shakes = 0;
    samples = [];
    state.timer = null;
    if (st.time) startTimer(st.time);
    refreshMake();
  }

  function nextStep(auto) {
    var r = recipeById(state.recipeId);
    if (state.stepIdx >= r.steps.length - 1) { finish(); return; }
    state.stepIdx++;
    buzz(1);
    enterStep();
  }
  function prevStep() {
    if (state.stepIdx <= 0) return;
    state.stepIdx--;
    state.timer = null;
    samples = [];
    state.shakes = 0;
    buzz(1);
    enterStep();
  }
  function finish() {
    stopTimer();
    state.timer = null;
    state.done = true;
    buzz(4);
    refreshMake();
  }

  function buzz(n) {
    try { if (navigator.vibrate) navigator.vibrate(30 * n); } catch (e) { /* 桌面无振动 */ }
  }

  /* ── 摇一摇推荐 ── */
  function openRandom(pick) {
    state.random = pick || E.pickRandom(D.cocktails, Math.random);
    renderModal();
  }
  function closeRandom() { state.random = null; renderModal(); }

  /* ── 事件委托 ── */
  document.addEventListener('click', function (ev) {
    if (ev.target === $modal) { closeRandom(); return; }
    var el = ev.target.closest('[data-open],[data-ing],[data-tab],[data-gotomakeable],[data-mode-exit],' +
      '[data-back],[data-fav],[data-make],[data-method],[data-tag],[data-favonly],[data-step-prev],' +
      '[data-step-next],[data-step-pause],[data-make-exit],[data-done-restart],[data-done-exit],' +
      '[data-random-open],[data-random-again],[data-dice],[data-unit],[data-lang]');
    if (!el) return;

    if (el.hasAttribute('data-tab')) {
      state.tab = el.getAttribute('data-tab');
      state.mode = 'browse';
      state.recipeId = null;
      render();
    } else if (el.hasAttribute('data-open')) {
      state.recipeId = el.getAttribute('data-open');
      render();
    } else if (el.hasAttribute('data-back')) {
      state.recipeId = null;
      render();
    } else if (el.hasAttribute('data-fav')) {
      var id = el.getAttribute('data-fav');
      var i = state.favs.indexOf(id);
      if (i >= 0) state.favs.splice(i, 1); else state.favs.push(id);
      store.set('sb.favs', state.favs);
      render();
    } else if (el.hasAttribute('data-make')) {
      state.recipeId = el.getAttribute('data-make');
      state.stepIdx = 0; state.done = false; state.shakes = 0; state.timer = null;
      requestOrientation();
      renderMake();
      enterStep();
    } else if (el.hasAttribute('data-method')) {
      var m = el.getAttribute('data-method');
      state.methodSel = state.methodSel === m ? null : m;
      render();
    } else if (el.hasAttribute('data-tag')) {
      var t = el.getAttribute('data-tag');
      var idx = state.tagSel.indexOf(t);
      if (idx >= 0) state.tagSel.splice(idx, 1); else state.tagSel.push(t);
      render();
    } else if (el.hasAttribute('data-favonly')) {
      state.favOnly = !state.favOnly;
      render();
    } else if (el.hasAttribute('data-ing')) {
      var ingId = el.getAttribute('data-ing');
      if (state.have[ingId]) delete state.have[ingId]; else state.have[ingId] = 1;
      store.set('sb.have', state.have);
      render();
    } else if (el.hasAttribute('data-gotomakeable')) {
      state.tab = 'home'; state.mode = 'makeable';
      render();
    } else if (el.hasAttribute('data-mode-exit')) {
      state.mode = 'browse';
      render();
    } else if (el.hasAttribute('data-step-next')) {
      nextStep();
    } else if (el.hasAttribute('data-step-prev')) {
      prevStep();
    } else if (el.hasAttribute('data-step-pause')) {
      pauseTimer();
    } else if (el.hasAttribute('data-make-exit')) {
      closeMake();
    } else if (el.hasAttribute('data-done-restart')) {
      state.stepIdx = 0; state.done = false; state.shakes = 0; state.timer = null;
      enterStep();
    } else if (el.hasAttribute('data-done-exit')) {
      closeMake();
    } else if (el.hasAttribute('data-random-open')) {
      var rid = el.getAttribute('data-random-open');
      closeRandom();
      state.tab = 'home';
      state.recipeId = rid;
      render();
    } else if (el.hasAttribute('data-random-again')) {
      openRandom();
    } else if (el.hasAttribute('data-dice')) {
      openRandom();
    } else if (el.hasAttribute('data-unit')) {
      state.unit = state.unit === 'ml' ? 'oz' : 'ml';
      store.set('sb.unit', state.unit);
      render();
    } else if (el.hasAttribute('data-lang')) {
      state.locale = state.locale === 'zh' ? 'en' : 'zh';
      store.set('sb.locale', state.locale);
      /* 用户从未手动选过单位时，单位跟随语言默认 */
      if (store.get('sb.unit', null) == null) state.unit = state.locale === 'en' ? 'oz' : 'ml';
      render();
    }
  });

  var searchIv = null;
  document.addEventListener('input', function (ev) {
    if (ev.target && ev.target.id === 'search') {
      state.q = ev.target.value;
      clearTimeout(searchIv);
      searchIv = setTimeout(function () {
        render();
        var s = document.getElementById('search');
        if (s) { s.focus(); try { s.setSelectionRange(s.value.length, s.value.length); } catch (e) { /* noop */ } }
      }, 150);
    }
  });

  /* ── 传感器：加速度（摇一摇 + 摇动计数），严格 null 防护 ── */
  function onMotion(e) {
    var a = e.accelerationIncludingGravity || e.acceleration;
    if (!a) return;
    var x = a.x, y = a.y, z = a.z;
    if (typeof x !== 'number' || typeof y !== 'number' || typeof z !== 'number') return; // 幽灵事件
    var m = Math.sqrt(x * x + y * y + z * z);
    var t = Date.now();
    samples.push({ t: t, m: m });
    while (samples.length && t - samples[0].t > 2500) samples.shift();

    var inMake = !!document.getElementById('make-wrap');
    if (inMake && !state.done) {
      var r = recipeById(state.recipeId);
      var st = r && r.steps[state.stepIdx];
      if (st && st.action === 'shake' && state.timer && state.timer.running) {
        state.shakes = E.countShakes(samples, 22, 550);
        var el = document.querySelector('#make-wrap .shake-count b');
        if (el) el.textContent = state.shakes;
      }
    } else if (!inMake && state.tab === 'home' && state.mode === 'browse' && !state.random) {
      // 首页摇一摇：2.5s 内 3 个峰 → 推荐
      if (E.countShakes(samples, 22, 650) >= 3) {
        samples = [];
        openRandom();
      }
    }
  }

  /* ── 传感器：戒指倾斜（制作页切换步骤） ── */
  function onOrientation(e) {
    var g = e.gamma;
    if (typeof g !== 'number' || typeof e.beta !== 'number') return; // 幽灵事件
    if (!document.getElementById('make-wrap') || state.done) return;
    var now = Date.now();
    if (now - lastTilt < 500) return;
    if (g > 20) { lastTilt = now; nextStep(); }
    else if (g < -20) { lastTilt = now; prevStep(); }
  }

  function requestOrientation() {
    try {
      if (typeof DeviceOrientationEvent !== 'undefined' &&
        typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().catch(function () { /* 用户拒绝则无传感器 */ });
      }
    } catch (e) { /* 桌面浏览器无此 API */ }
  }

  window.addEventListener('devicemotion', onMotion);
  window.addEventListener('deviceorientation', onOrientation);

  render();
})(typeof globalThis !== 'undefined' ? globalThis : this);
