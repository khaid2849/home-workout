/*
 * app.js — UI: pick a session, view exercises, work through sets, rest timer, history, settings.
 * Data lives in the browser's localStorage (each device keeps its own copy).
 * All user-facing text goes through t() / the locale files in js/locales/.
 */
(function () {
  'use strict';

  const EXERCISES = window.EXERCISES;
  const PROGRAM = window.PROGRAM;
  const WEEK_NOTES = window.WEEK_NOTES;
  const LOCALES = window.LOCALES;
  const $app = document.getElementById('app');

  /* ------------------------------ storage ------------------------------ */
  const KEY = { settings: 'homeWorkout.settings', history: 'homeWorkout.history', current: 'homeWorkout.current' };
  // Storage keys used by the first release. Copied over once so existing history is kept.
  const LEGACY_KEY = { settings: 'tapnha.settings', history: 'tapnha.history', current: 'tapnha.current' };
  const load = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked */ } };

  function migrateLegacyKeys() {
    Object.keys(KEY).forEach((k) => {
      try {
        const old = localStorage.getItem(LEGACY_KEY[k]);
        if (old == null) return;
        if (localStorage.getItem(KEY[k]) == null) localStorage.setItem(KEY[k], old);
        localStorage.removeItem(LEGACY_KEY[k]);
      } catch (e) { /* storage blocked */ }
    });
  }
  migrateLegacyKeys();

  const DEFAULTS = { restMain: 90, restCore: 45, sound: true, vibrate: true, speed: 1, wakeLock: true, lang: null };
  let settings = Object.assign({}, DEFAULTS, load(KEY.settings, {}));
  let history = load(KEY.history, []);
  let cur = load(KEY.current, null);
  if (cur && Date.now() - cur.startedAt > 16 * 3600 * 1000) { cur = null; save(KEY.current, null); }

  /* ------------------------------ language ------------------------------ */
  function detectLang() {
    const prefs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'en'];
    for (const p of prefs) { const code = String(p).slice(0, 2).toLowerCase(); if (LOCALES[code]) return code; }
    return 'en';
  }
  let lang = LOCALES[settings.lang] ? settings.lang : detectLang();
  const LANG_CODES = Object.keys(LOCALES);

  /** Translate a UI key. Falls back to English, then to the key itself. */
  function t(key, params) {
    let v = LOCALES[lang].ui[key];
    if (v == null) v = LOCALES.en.ui[key];
    if (v == null) return key;
    if (typeof v === 'function') return v(params || {});
    return params ? v.replace(/\{(\w+)\}/g, (m, k) => (params[k] != null ? params[k] : m)) : v;
  }
  /** Look up a non-UI locale group (weekdays, sessionTitles, sides, weekNotes) with English fallback. */
  function loc(group, key) {
    const g = LOCALES[lang][group] || {};
    if (g[key] != null) return g[key];
    const e = LOCALES.en[group] || {};
    return e[key] != null ? e[key] : '';
  }

  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t('appName');
  }
  function setLang(next) {
    if (!LOCALES[next] || next === lang) return;
    lang = next; settings.lang = next; save(KEY.settings, settings);
    exCache = {};
    applyLang();
    render();
  }
  applyLang();

  /** Exercise with text in the current language (English data + locale overrides). */
  let exCache = {};
  function exercise(id) {
    if (exCache[id]) return exCache[id];
    const base = EXERCISES[id];
    const tr = (LOCALES[lang].exercises || {})[id];
    let out = base;
    if (tr) {
      const steps = tr.steps || [];
      const props = tr.props || [];
      out = Object.assign({}, base, {
        alias: tr.alias || base.alias,
        cues: tr.cues || base.cues,
        note: tr.note || base.note,
        props: base.props && base.props.map((p, i) => Object.assign({}, p, { label: props[i] || p.label })),
        steps: base.steps.map((s, i) => {
          const l = steps[i] || [];
          return Object.assign({}, s, { label: l[0] || s.label, holdLabel: l[1] || s.holdLabel });
        }),
      });
    }
    exCache[id] = out;
    return out;
  }

  const sessionDay = (sess) => loc('weekdays', sess.weekday);
  const sessionTitle = (sess) => loc('sessionTitles', sess.title);

  /* ------------------------------ screen state ------------------------------ */
  let view = { name: 'home', session: pickTodaySession() };
  let figs = [];
  let ticker = null;

  function pickTodaySession() {
    const wd = new Date().getDay();
    let best = 'A', bestD = 99;
    for (const k in PROGRAM) {
      const d = (PROGRAM[k].weekday - wd + 7) % 7;
      if (d < bestD) { bestD = d; best = k; }
    }
    return best;
  }
  const todayKey = () => { const wd = new Date().getDay(); for (const k in PROGRAM) if (PROGRAM[k].weekday === wd) return k; return null; };

  /* ------------------------------ utilities ------------------------------ */
  const icon = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    yt: '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#ff0000" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8z"/><path fill="#fff" d="M9.8 15.1 15.5 12 9.8 8.9z"/></svg>',
  };

  function targetText(it) {
    let s;
    if (it.type === 'amrap') s = t('nearFailure');
    else if (it.type === 'time') s = it.min === it.max ? t('targetSec', it) : t('targetSecRange', it);
    else s = it.min === it.max ? t('targetReps', it) : t('targetRepsRange', it);
    return it.side ? `${s} · ${loc('sides', it.side)}` : s;
  }
  const unit = (it) => (it.type === 'time' ? t('unitSec') : t('unitReps'));
  const setsTimes = (it) => t('setsTimes', { sets: it.sets, target: targetText(it) });
  const fmtTime = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m ? `${m}:${String(s % 60).padStart(2, '0')}` : String(s); };
  const fmtDate = (ts) => new Date(ts).toLocaleDateString(LOCALES[lang].dateLocale, { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const restFor = (it) => (it.part === 'core' ? settings.restCore : settings.restMain);
  const fmtValues = (vals) => vals.map((v) => (v == null ? '–' : v)).join(' · ');

  function estimateMinutes(sess) {
    let total = 0;
    sess.items.forEach((it, i) => {
      const work = it.type === 'time' ? ((it.min + it.max) / 2) * (it.perSide ? 2 : 1) + 10 : 45;
      total += it.sets * work + (it.sets - (i === sess.items.length - 1 ? 1 : 0)) * restFor(it);
    });
    return Math.round(total / 60);
  }

  /** Values from the last time this exercise was done (same session preferred). */
  function lastValues(sessKey, exId) {
    for (let i = history.length - 1; i >= 0; i--) {
      const h = history[i];
      if (h.session !== sessKey) continue;
      const e = h.items.find((x) => x.ex === exId && x.sets.some((v) => v != null));
      if (e) return e.sets;
    }
    for (let i = history.length - 1; i >= 0; i--) {
      const e = history[i].items.find((x) => x.ex === exId && x.sets.some((v) => v != null));
      if (e) return e.sets;
    }
    return null;
  }

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 2200);
  }

  /* ------------------------------ sound / vibration / wake lock ------------------------------ */
  let actx = null;
  function unlockAudio() {
    if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (C) actx = new C();
  }
  function beep(freq = 660, dur = 0.12, vol = 0.25) {
    if (!settings.sound || !actx) return;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
    o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + dur + 0.02);
  }
  const buzz = (p) => { if (settings.vibrate && navigator.vibrate) navigator.vibrate(p); };

  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && settings.wakeLock && 'wakeLock' in navigator && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => { wakeLock = null; });
      } else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { wakeLock = null; }
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && view.name === 'workout') { keepAwake(true); tick(); }
  });

  /* ------------------------------ install (PWA) + service worker ------------------------------ */
  let installPrompt = null;
  const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; if (view.name === 'settings') render(); });
  window.addEventListener('appinstalled', () => { installPrompt = null; if (view.name === 'settings') render(); });
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* app still works without it */ });
  }

  /** Escape user-entered text before putting it into innerHTML. */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* ------------------------------ figure helpers ------------------------------ */
  function clearFigs() { figs.forEach((f) => f.destroy()); figs = []; }
  function mountFig(host, exId, { play = true, still = false, onLabel } = {}) {
    const ex = exercise(exId);
    const fv = new Figure.FigureView(host);
    fv.speed = settings.speed;
    if (onLabel) fv.onLabel = onLabel;
    fv.setExercise(ex);
    if (still) {
      const st = ex.steps;
      let time = 0;
      for (let i = 0; i < Math.min(2, st.length); i++) { if (i > 0) time += st[i].move || 0; if (i === 1) time += (st[i].hold || 0) / 2; else time += st[i].hold || 0; }
      fv.seek(st.length > 1 ? time : 0);
    } else if (play) fv.play();
    figs.push(fv);
    return fv;
  }

  function stageHTML(exId, { ctrls = true, compact = false } = {}) {
    const ex = exercise(exId);
    const vb = ex.viewBox || [-160, -12, 320, 190];
    return `<div class="stage${compact ? ' compact' : ''}">
      <div class="fig-host" data-fig="${exId}" style="aspect-ratio:${vb[2]} / ${vb[3] + (compact ? 8 : 34) * vb[2] / 360}"></div>
      ${ex.note ? `<div class="view-note">${ex.note}</div>` : ''}
      ${ctrls ? `<div class="ctrls"><button data-act="speed" aria-label="${t('speed')}">${settings.speed === 1 ? '1×' : '0.5×'}</button><button data-act="pause" aria-label="${t('pause')}">❚❚</button></div>` : ''}
      <div class="phase" data-phase>&nbsp;</div>
    </div>`;
  }
  function wireStage(root, exId) {
    const host = root.querySelector(`[data-fig="${exId}"]`);
    const phase = root.querySelector('[data-phase]');
    const fv = mountFig(host, exId, { onLabel: (l) => { phase.textContent = l || ' '; } });
    const sp = root.querySelector('[data-act="speed"]');
    const pa = root.querySelector('[data-act="pause"]');
    if (sp) sp.onclick = () => { fv.speed = fv.speed === 1 ? 0.5 : 1; sp.textContent = fv.speed === 1 ? '1×' : '0.5×'; };
    if (pa) pa.onclick = () => { if (fv.playing) { fv.pause(); pa.textContent = '▶'; } else { fv.play(); pa.textContent = '❚❚'; } };
    return fv;
  }

  /* ------------------------------ navigation ------------------------------ */
  function go(v) {
    view = Object.assign({ session: view.session }, v);
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    clearFigs();
    if (ticker) { clearInterval(ticker); ticker = null; }
    if (view.name !== 'workout') keepAwake(false);
    ({ home, detail, workout, done, history: historyView, settings: settingsView,
      reminders: remindersView, reminderEdit: reminderEditView })[view.name]();
  }

  /* ------------------------------ HOME ------------------------------ */
  function home() {
    const sess = PROGRAM[view.session];
    const tk = todayKey();
    const wd = new Date().getDay();
    const todayLine = tk
      ? t('todaySession', { day: sessionDay(PROGRAM[tk]), key: tk, title: sessionTitle(PROGRAM[tk]) })
      : t('todayOther', { note: WEEK_NOTES[wd] ? loc('weekNotes', WEEK_NOTES[wd]) : t('noPlan'), next: pickTodaySession() });
    const resume = cur && cur.phase !== 'done'
      ? `<div class="banner"><p>${t('resumeBanner', { key: cur.session, i: cur.idx + 1, n: PROGRAM[cur.session].items.length })}</p>
         <button class="btn small" data-act="discard">${t('discard')}</button><button class="btn small primary" data-act="resume">${t('resume')}</button></div>` : '';
    const nextLang = LANG_CODES[(LANG_CODES.indexOf(lang) + 1) % LANG_CODES.length];

    const totalSets = sess.items.reduce((s, x) => s + x.sets, 0);
    $app.innerHTML = `
      <header class="topbar"><h1 class="brand"><i class="brand-mark"></i>${t('appName')}</h1>
        <button class="icon-btn lang-btn" data-act="lang" aria-label="${t('switchLanguage')}: ${LOCALES[nextLang].languageName}" title="${LOCALES[nextLang].languageName}">${nextLang.toUpperCase()}</button>
        <button class="icon-btn" data-act="history" aria-label="${t('history')}">${icon.hist}</button>
        <button class="icon-btn" data-act="settings" aria-label="${t('settings')}">${icon.gear}</button></header>
      <div class="wrap">
        ${resume}
        <div class="tabs" role="tablist">
          ${Object.keys(PROGRAM).map((k) => `<button class="tab${k === view.session ? ' active' : ''}" data-sess="${k}" role="tab">
            <b>${t('session', { key: k })}${k === tk ? `<i class="today-dot" title="${t('today')}"></i>` : ''}</b><span>${sessionDay(PROGRAM[k])}</span></button>`).join('')}
        </div>
        <section class="hero">
          <p class="eyebrow">${fmtDate(Date.now())}</p>
          <h2 class="display">${t('session', { key: view.session })}<span>${sessionTitle(sess)}</span></h2>
          <div class="hero-stats">
            <div><b>${sess.items.length}</b><span>${t('statExercises')}</span></div>
            <div><b>${totalSets}</b><span>${t('statSets')}</span></div>
            <div><b>~${estimateMinutes(sess)}</b><span>${t('statMinutes')}</span></div>
          </div>
          <p class="hero-note">${todayLine}</p>
        </section>
        <div class="section-head"><h3 class="section-label">${t('exerciseList')}</h3><span>${t('warmUp')}</span></div>
        <div class="list">
          ${sess.items.map((it, i) => `
            <button class="item" data-open="${i}">
              <span class="num">${String(i + 1).padStart(2, '0')}</span>
              <span class="thumb" data-thumb="${it.ex}"></span>
              <span class="meta"><span class="en">${exercise(it.ex).name}</span><span class="vi">${exercise(it.ex).alias}</span>
                <span class="chip${it.part === 'core' ? ' core' : ''}">${setsTimes(it)}</span></span>
            </button>`).join('')}
        </div>
      </div>
      <div class="bottom-bar"><div class="inner"><button class="btn primary" data-act="start">${t('startSession', { key: view.session })}</button></div></div>`;

    $app.querySelectorAll('[data-thumb]').forEach((h) => mountFig(h, h.dataset.thumb, { still: true }));
    $app.querySelectorAll('[data-sess]').forEach((b) => (b.onclick = () => go({ name: 'home', session: b.dataset.sess })));
    $app.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => go({ name: 'detail', idx: +b.dataset.open })));
    on('lang', () => setLang(nextLang));
    on('history', () => go({ name: 'history' }));
    on('settings', () => go({ name: 'settings' }));
    on('start', () => {
      if (cur && cur.phase !== 'done' && !confirm(t('confirmRestart', { cur: cur.session, next: view.session }))) return;
      unlockAudio(); startWorkout(view.session);
    });
    on('resume', () => { unlockAudio(); go({ name: 'workout', session: cur.session }); });
    on('discard', () => { if (confirm(t('confirmDiscard'))) { cur = null; save(KEY.current, null); render(); } });
  }
  function on(act, fn) { const b = $app.querySelector(`[data-act="${act}"]`); if (b) b.onclick = fn; }

  /* ------------------------------ EXERCISE DETAIL ------------------------------ */
  function detail() {
    const sess = PROGRAM[view.session];
    const it = sess.items[view.idx];
    const ex = exercise(it.ex);
    const prev = lastValues(sess.key, it.ex);
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="back" aria-label="${t('back')}">${icon.back}</button>
        <h1>${t('exerciseOf', { i: view.idx + 1, n: sess.items.length })}<span class="sub">${t('session', { key: sess.key })} · ${sessionDay(sess)}</span></h1></header>
      <div class="wrap">
        ${stageHTML(it.ex)}
        <h2 class="ex-title">${ex.name}</h2>
        <p class="ex-vi">${ex.alias}</p>
        <span class="chip${it.part === 'core' ? ' core' : ''}">${setsTimes(it)}</span>
        ${prev ? `<p class="prev" style="margin-top:8px">${t('lastTime', { values: fmtValues(prev), unit: unit(it) })}</p>` : ''}
        <div class="card"><h3>${t('techniqueTips')}</h3><ul class="cues">${ex.cues.map((c) => `<li>${c}</li>`).join('')}</ul></div>
        <a class="video-link" href="${ex.video}" target="_blank" rel="noopener">${icon.yt} ${t('watchVideoYouTube')}</a>
        <div class="nav-row">
          <button class="btn small" data-act="prev" ${view.idx === 0 ? 'disabled' : ''}>${t('prevExercise')}</button>
          <button class="btn small" data-act="next" ${view.idx === sess.items.length - 1 ? 'disabled' : ''}>${t('nextExercise')}</button>
        </div>
      </div>`;
    wireStage($app, it.ex);
    on('back', () => go({ name: 'home' }));
    on('prev', () => go({ name: 'detail', idx: view.idx - 1 }));
    on('next', () => go({ name: 'detail', idx: view.idx + 1 }));
  }

  /* ------------------------------ WORKOUT ------------------------------ */
  function startWorkout(key) {
    const sess = PROGRAM[key];
    cur = { session: key, startedAt: Date.now(), idx: 0, set: 0, phase: 'work',
      logs: sess.items.map((it) => new Array(it.sets).fill(null)), timer: null, restEnd: 0, restTotal: 0 };
    persist();
    go({ name: 'workout', session: key });
  }
  const persist = () => save(KEY.current, cur);

  function workout() {
    if (!cur) return go({ name: 'home' });
    keepAwake(true);
    if (cur.phase === 'rest') return restScreen();
    workScreen();
  }

  function itemAt(i) { return PROGRAM[cur.session].items[i]; }

  function workScreen() {
    const sess = PROGRAM[cur.session];
    const it = itemAt(cur.idx);
    const ex = exercise(it.ex);
    const prev = lastValues(sess.key, it.ex);
    const doneSets = cur.logs[cur.idx];
    const totalSets = sess.items.reduce((s, x) => s + x.sets, 0);
    const doneCount = cur.logs.reduce((s, l) => s + l.filter((v) => v != null).length, 0);

    // suggested value: same set last time → the set just done → the minimum target
    let suggest = (prev && prev[cur.set] != null ? prev[cur.set] : null);
    if (suggest == null && cur.set > 0 && doneSets[cur.set - 1] != null) suggest = doneSets[cur.set - 1];
    if (suggest == null) suggest = it.type === 'amrap' ? 10 : it.min;
    if (view.val == null) view.val = suggest;

    const isTime = it.type === 'time';
    if (isTime && !cur.timer) { cur.timer = { target: suggest, running: false, side: 0, endAt: 0, startAt: 0, held: [] }; persist(); }

    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="exit" aria-label="${t('exit')}">${icon.close}</button>
        <h1>${t('exerciseOf', { i: cur.idx + 1, n: sess.items.length })}<span class="sub">${t('sessionProgress', { key: sess.key, done: doneCount, total: totalSets })}</span></h1></header>
      <div class="progress"><i style="width:${(doneCount / totalSets) * 100}%"></i></div>
      <div class="wrap workout-grid">
        <div>${stageHTML(it.ex)}</div>
        <div>
          <h2 class="ex-title">${ex.name}</h2>
          <p class="ex-vi">${ex.alias}</p>
          <div class="setline"><span class="set">${t('setOf', { i: cur.set + 1, n: it.sets })}</span><span class="target">${targetText(it)}</span></div>
          ${prev ? `<p class="prev">${t('lastTime', { values: fmtValues(prev), unit: unit(it) })}</p>` : ''}
          <div class="dots">${doneSets.map((v, i) => `<span class="${v != null ? 'done' : i === cur.set ? 'cur' : ''}">${v != null ? v : i + 1}</span>`).join('')}</div>
          ${isTime ? timerHTML(it) : stepperHTML(it)}
          <details class="card"><summary>${t('techniqueTips')}</summary><ul class="cues">${ex.cues.map((c) => `<li>${c}</li>`).join('')}</ul>
            <a class="video-link" href="${ex.video}" target="_blank" rel="noopener">${icon.yt} ${t('watchVideo')}</a></details>
          <div class="nav-row">
            <button class="btn small" data-act="prevEx" ${cur.idx === 0 ? 'disabled' : ''}>${t('prevExercise')}</button>
            <button class="btn small" data-act="skip">${cur.idx === sess.items.length - 1 ? t('finishSession') : t('skipExercise')}</button>
          </div>
        </div>
      </div>
      <div class="bottom-bar"><div class="inner">${isTime
        ? `<button class="btn primary" data-act="timer">${cur.timer.running ? t('stopAndLog') : t('startHold')}</button>`
        : `<button class="btn ok" data-act="done">${t('doneSet', { n: cur.set + 1 })}</button>`}</div></div>`;

    wireStage($app, it.ex);
    on('exit', () => { if (cur.timer && cur.timer.running) stopTimer(false); go({ name: 'home', session: cur.session }); toast(t('progressSaved')); });
    on('prevEx', () => { cur.idx--; cur.set = Math.min(cur.logs[cur.idx].filter((v) => v != null).length, itemAt(cur.idx).sets - 1); cur.timer = null; persist(); view.val = null; render(); });
    on('skip', () => {
      if (cur.idx === sess.items.length - 1) { if (confirm(t('confirmFinish'))) finishWorkout(); return; }
      cur.idx++; cur.set = 0; cur.timer = null; persist(); view.val = null; render();
    });

    if (isTime) wireTimer(it); else wireStepper(it);
  }

  function stepperHTML(it) {
    return `<div class="stepper">
      <button data-act="minus" aria-label="${t('decrease')}">−</button>
      <div class="val"><b data-val>${view.val}</b><small>${t('repsDone')}</small></div>
      <button data-act="plus" aria-label="${t('increase')}">+</button></div>`;
  }
  function wireStepper(it) {
    const v = $app.querySelector('[data-val]');
    const set = (n) => { view.val = Math.max(0, Math.min(200, n)); v.textContent = view.val; };
    on('minus', () => set(view.val - 1));
    on('plus', () => set(view.val + 1));
    on('done', () => { unlockAudio(); completeSet(view.val); });
  }

  function timerHTML(it) {
    const tm = cur.timer;
    return `<div class="timer${tm.running ? ' running' : ''}">
      <div class="side" data-side>${it.perSide ? (tm.running ? sideLabel(tm) : t('bothSides', { n: tm.target })) : '&nbsp;'}</div>
      <div class="big" data-clock>${fmtTime(tm.running ? (tm.endAt - Date.now()) / 1000 : tm.target)}</div>
      <div class="unit">${tm.running ? t('secondsLeft') : t('secondsAdjustable')}</div>
      <div class="adj" ${tm.running ? 'style="visibility:hidden"' : ''}>
        <button class="btn small" data-act="tminus">${t('minus5')}</button><button class="btn small" data-act="tplus">${t('plus5')}</button></div></div>`;
  }
  const sideLabel = (tm) => (tm.side === 0 ? t('firstSide') : tm.side === 0.5 ? t('switchSides') : t('secondSide'));

  function wireTimer(it) {
    const tm = cur.timer;
    on('tminus', () => { tm.target = Math.max(5, tm.target - 5); persist(); render(); });
    on('tplus', () => { tm.target = Math.min(300, tm.target + 5); persist(); render(); });
    on('timer', () => {
      unlockAudio();
      if (tm.running) return stopTimer(true);
      tm.running = true; tm.side = 0; tm.held = []; tm.startAt = Date.now(); tm.endAt = Date.now() + tm.target * 1000;
      persist(); buzz(60); beep(880, 0.15); render();
    });
    if (tm.running) startTicker();
  }

  function stopTimer(record) {
    const tm = cur.timer; const it = itemAt(cur.idx);
    if (!tm || !tm.running) return;
    const elapsed = Math.round((Date.now() - tm.startAt) / 1000);
    tm.running = false;
    if (!record) { tm.side = 0; persist(); return; }
    if (tm.side !== 0.5) tm.held.push(Math.min(elapsed, tm.target));
    const val = tm.held.length ? Math.min(...tm.held) : 0;
    cur.timer = null; persist();
    completeSet(val, it);
  }

  function startTicker() {
    if (ticker) clearInterval(ticker);
    ticker = setInterval(tick, 200);
    tick();
  }

  let lastBeepSec = null;
  function tick() {
    if (!cur) return;
    const now = Date.now();
    if (cur.phase === 'rest') {
      const left = (cur.restEnd - now) / 1000;
      const lab = $app.querySelector('[data-rest]'); const ring = $app.querySelector('.ring .fg');
      if (lab) lab.textContent = fmtTime(Math.ceil(left));
      if (ring) { const c = 2 * Math.PI * 54; ring.style.strokeDashoffset = String(c * (1 - Math.max(0, left) / cur.restTotal)); }
      countBeeps(left);
      if (left <= 0) { beep(988, 0.35, 0.3); buzz([200, 80, 200]); cur.phase = 'work'; persist(); view.val = null; render(); }
      return;
    }
    const tm = cur.timer;
    if (!tm || !tm.running) return;
    let left = (tm.endAt - now) / 1000;
    const clock = $app.querySelector('[data-clock]'); const side = $app.querySelector('[data-side]');
    if (clock) clock.textContent = fmtTime(Math.ceil(left));
    if (side && itemAt(cur.idx).perSide) side.textContent = sideLabel(tm);
    countBeeps(left);
    if (left <= 0) {
      const it = itemAt(cur.idx);
      if (it.perSide && tm.side === 0) {          // first side done → 5 seconds to switch
        tm.held.push(tm.target); tm.side = 0.5; tm.endAt = now + 5000; beep(988, 0.3); buzz([150, 60, 150]); persist();
      } else if (it.perSide && tm.side === 0.5) { // start the second side
        tm.side = 1; tm.startAt = now; tm.endAt = now + tm.target * 1000; beep(880, 0.15); buzz(60); persist();
      } else {
        beep(988, 0.35, 0.3); buzz([200, 80, 200]);
        tm.held.push(tm.target); tm.running = false;
        const val = Math.min(...tm.held); cur.timer = null; persist();
        completeSet(val, it);
      }
    }
  }
  function countBeeps(left) {
    const s = Math.ceil(left);
    if (s <= 3 && s >= 1 && s !== lastBeepSec) { lastBeepSec = s; beep(660, 0.1); }
    if (s > 3) lastBeepSec = null;
  }

  function completeSet(val) {
    const sess = PROGRAM[cur.session];
    const it = itemAt(cur.idx);
    cur.logs[cur.idx][cur.set] = val;
    view.val = null;
    let nIdx = cur.idx, nSet = cur.set + 1;
    if (nSet >= it.sets) { nIdx++; nSet = 0; }
    if (nIdx >= sess.items.length) { persist(); return finishWorkout(); }
    cur.idx = nIdx; cur.set = nSet; cur.timer = null;
    cur.phase = 'rest'; cur.restTotal = restFor(it); cur.restEnd = Date.now() + cur.restTotal * 1000;
    persist(); buzz(40); render();
  }

  function restScreen() {
    const sess = PROGRAM[cur.session];
    const it = itemAt(cur.idx);
    const ex = exercise(it.ex);
    const c = 2 * Math.PI * 54;
    const newEx = cur.set === 0;
    const nextLine = newEx
      ? `${t('nextExerciseLabel')}: <b>${ex.name}</b>`
      : `${t('upNext')}: <b>${t('setOf', { i: cur.set + 1, n: it.sets })}</b> · ${ex.name}`;
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="exit" aria-label="${t('exit')}">${icon.close}</button>
        <h1>${t('rest')}<span class="sub">${t('session', { key: sess.key })}</span></h1></header>
      <div class="wrap workout-grid">
        <div class="rest">
          <p class="eyebrow">${t('restBetweenSets')}</p>
          <div class="ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="54"/><circle class="fg" cx="60" cy="60" r="54" stroke-dasharray="${c}" stroke-dashoffset="0"/></svg>
            <div class="label"><div><b data-rest>${fmtTime((cur.restEnd - Date.now()) / 1000)}</b><span>${t('restLabel')}</span></div></div></div>
          <div class="row"><button class="btn small" data-act="add15">${t('plus15')}</button><button class="btn small primary" data-act="skipRest">${t('skipRest')}</button></div>
          <p class="next">${nextLine}<br>${targetText(it)}</p>
        </div>
        <div>${stageHTML(it.ex, { ctrls: false, compact: true })}</div>
      </div>`;
    const host = $app.querySelector(`[data-fig="${it.ex}"]`);
    const phase = $app.querySelector('[data-phase]');
    mountFig(host, it.ex, { onLabel: (l) => { phase.textContent = l || ' '; } });
    on('exit', () => go({ name: 'home', session: cur.session }));
    on('add15', () => { cur.restEnd += 15000; cur.restTotal += 15; persist(); tick(); });
    on('skipRest', () => { cur.phase = 'work'; persist(); view.val = null; render(); });
    startTicker();
  }

  function finishWorkout() {
    const sess = PROGRAM[cur.session];
    const entry = {
      id: Date.now(), session: cur.session, date: cur.startedAt, duration: Math.round((Date.now() - cur.startedAt) / 1000),
      items: sess.items.map((it, i) => ({ ex: it.ex, type: it.type, sets: cur.logs[i] })),
    };
    const any = entry.items.some((x) => x.sets.some((v) => v != null));
    if (any) { history.push(entry); save(KEY.history, history); }
    cur = null; save(KEY.current, null);
    go({ name: 'done', entry: any ? entry : null });
  }

  /* ------------------------------ DONE ------------------------------ */
  function logTable(entry) {
    return `<table class="log-table">${entry.items.filter((x) => x.sets.some((v) => v != null)).map((x) => {
      const it = PROGRAM[entry.session].items.find((i) => i.ex === x.ex) || { type: x.type };
      return `<tr><td>${EXERCISES[x.ex] ? exercise(x.ex).name : x.ex}</td><td>${fmtValues(x.sets)} ${unit(it)}</td></tr>`;
    }).join('')}</table>`;
  }
  function done() {
    const e = view.entry;
    $app.innerHTML = `
      <div class="wrap">
        <div class="done-hero"><p class="eyebrow">${e ? t('sessionSaved') : t('finished')}</p><h2>${e ? t('sessionComplete', { key: e.session }) : t('sessionEnded')}</h2>
          <p class="prev">${e ? t('durationNote', { min: Math.round(e.duration / 60) }) : t('noSetsLogged')}</p></div>
        ${e ? `<div class="card">${logTable(e)}</div>` : ''}
      </div>
      <div class="bottom-bar"><div class="inner"><button class="btn primary" data-act="home">${t('backHome')}</button></div></div>`;
    keepAwake(false);
    on('home', () => go({ name: 'home' }));
  }

  /* ------------------------------ HISTORY ------------------------------ */
  function historyView() {
    const list = history.slice().reverse();
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="back" aria-label="${t('back')}">${icon.back}</button><h1>${t('workoutHistory')}</h1></header>
      <div class="wrap">
        ${list.length ? list.map((h) => `
          <details class="card hist-item"><summary><span>${t('historySummary', { key: h.session, min: Math.round(h.duration / 60) })}</span><span class="when">${fmtDate(h.date)}</span></summary>
            ${logTable(h)}
            <div class="nav-row"><span></span><button class="btn small" data-del="${h.id}">${t('deleteSession')}</button></div></details>`).join('')
        : `<p class="empty">${t('noHistory')}</p>`}
      </div>`;
    on('back', () => go({ name: 'home' }));
    $app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => {
      if (!confirm(t('confirmDelete'))) return;
      history = history.filter((h) => String(h.id) !== b.dataset.del); save(KEY.history, history); render();
    }));
  }

  /* ------------------------------ SETTINGS ------------------------------ */
  function settingsView() {
    const secure = window.isSecureContext;
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="back" aria-label="${t('back')}">${icon.back}</button><h1>${t('settings')}</h1></header>
      <div class="wrap">
        <button class="card link-card" data-act="reminders"><span><h3>${t('reminders')}</h3><span class="prev">${t('remindersSub')}</span></span></button>
        ${installCardHTML()}
        <div class="card">
          <div class="field"><label for="s-lang">${t('language')}</label><select id="s-lang">${LANG_CODES.map((c) => `<option value="${c}"${c === lang ? ' selected' : ''}>${LOCALES[c].languageName}</option>`).join('')}</select></div>
          <div class="field"><label for="s-main">${t('restMain')}<small>${t('seconds')}</small></label><input id="s-main" type="number" min="10" max="600" step="5" value="${settings.restMain}"></div>
          <div class="field"><label for="s-core">${t('restCore')}<small>${t('seconds')}</small></label><input id="s-core" type="number" min="10" max="600" step="5" value="${settings.restCore}"></div>
          <div class="field"><label for="s-speed">${t('defaultSpeed')}</label><select id="s-speed"><option value="1"${settings.speed === 1 ? ' selected' : ''}>${t('speedNormal')}</option><option value="0.5"${settings.speed === 0.5 ? ' selected' : ''}>${t('speedSlow')}</option></select></div>
          <div class="field"><label for="s-sound">${t('timerSound')}</label><input id="s-sound" type="checkbox"${settings.sound ? ' checked' : ''}></div>
          <div class="field"><label for="s-vib">${t('vibration')}</label><input id="s-vib" type="checkbox"${settings.vibrate ? ' checked' : ''}></div>
          <div class="field"><label for="s-wake">${t('keepAwake')}<small>${secure ? t('keepAwakeOk') : t('keepAwakeNo')}</small></label><input id="s-wake" type="checkbox"${settings.wakeLock ? ' checked' : ''}></div>
        </div>
        <div class="card"><h3>${t('data')}</h3><p class="prev">${t('dataNote')}</p>
          <div class="nav-row"><button class="btn small" data-act="export">${t('exportBackup')}</button><button class="btn small" data-act="import">${t('importBackup')}</button></div>
          <input type="file" accept="application/json" data-file hidden></div>
        <div class="card"><button class="btn small" data-act="test">${t('testSound')}</button></div>
      </div>`;
    const upd = () => {
      settings.restMain = Math.max(10, +$app.querySelector('#s-main').value || DEFAULTS.restMain);
      settings.restCore = Math.max(10, +$app.querySelector('#s-core').value || DEFAULTS.restCore);
      settings.speed = +$app.querySelector('#s-speed').value;
      settings.sound = $app.querySelector('#s-sound').checked;
      settings.vibrate = $app.querySelector('#s-vib').checked;
      settings.wakeLock = $app.querySelector('#s-wake').checked;
      save(KEY.settings, settings);
    };
    $app.querySelectorAll('input,select').forEach((i) => (i.onchange = upd));
    $app.querySelector('#s-lang').onchange = (e) => { upd(); setLang(e.target.value); };
    on('back', () => { upd(); go({ name: 'home' }); });
    on('reminders', () => { upd(); go({ name: 'reminders' }); });
    on('install', async () => {
      if (!installPrompt) return;
      installPrompt.prompt();
      try { await installPrompt.userChoice; } catch (e) { /* dismissed */ }
      installPrompt = null; render();
    });
    on('test', () => { unlockAudio(); beep(660, 0.12); setTimeout(() => beep(988, 0.35, 0.3), 300); buzz([200, 80, 200]); });
    on('export', () => {
      const blob = new Blob([JSON.stringify({ history, settings }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `home-workout-${new Date().toISOString().slice(0, 10)}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    const file = $app.querySelector('[data-file]');
    on('import', () => file.click());
    file.onchange = async () => {
      try {
        const data = JSON.parse(await file.files[0].text());
        if (!Array.isArray(data.history)) throw new Error('bad');
        const ids = new Set(history.map((h) => h.id));
        data.history.forEach((h) => { if (!ids.has(h.id)) history.push(h); });
        history.sort((a, b) => a.date - b.date); save(KEY.history, history);
        toast(t('imported', { n: data.history.length }));
      } catch (e) { toast(t('invalidFile')); }
    };
  }

  function installCardHTML() {
    let body;
    if (isStandalone()) body = `<p class="prev">${t('installDone')}</p>`;
    else if (installPrompt) body = `<p class="prev">${t('installHint')}</p><button class="btn small primary" data-act="install">${t('installApp')}</button>`;
    else if (!window.isSecureContext) body = `<p class="prev">${t('installNeedsHttps')}</p>`;
    else if (isIOS()) body = `<p class="prev">${t('installIOS')}</p>`;
    else body = `<p class="prev">${t('installBrowserMenu')}</p>`;
    return `<div class="card"><h3>${t('installTitle')}</h3>${body}</div>`;
  }

  /* ------------------------------ REMINDERS ------------------------------ */
  async function api(method, path, body) {
    const res = await fetch('api/' + path, {
      method, cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw Object.assign(new Error(data.error || String(res.status)), { status: res.status });
    return data;
  }

  // status: server /api/status; list: reminders; sub: this device's PushSubscription (or null)
  const rem = { loaded: false, loading: false, status: null, list: [], sub: null, error: false, busy: false };
  const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  async function loadReminders() {
    if (rem.loading) return;
    rem.loading = true;
    try {
      const [status, data] = await Promise.all([api('GET', 'status'), api('GET', 'reminders')]);
      rem.status = status; rem.list = data.reminders; rem.error = false;
      if (status.push && window.isSecureContext && pushSupported()) {
        const reg = await navigator.serviceWorker.ready;
        rem.sub = await reg.pushManager.getSubscription();
        // keep the server in sync if it lost this device (e.g. its data folder was reset)
        if (rem.sub && !(await api('POST', 'subscriptions/check', { endpoint: rem.sub.endpoint })).subscribed) {
          await api('POST', 'subscriptions', { subscription: rem.sub.toJSON() });
        }
      }
    } catch (e) {
      rem.error = true;
    }
    rem.loaded = true; rem.loading = false;
    if (view.name === 'reminders') render();
  }

  function pushState() {
    if (!rem.loaded) return 'loading';
    if (rem.error) return 'noApi';
    if (!rem.status.push) return 'noServer';
    if (!window.isSecureContext) return 'needsHttps';
    if (isIOS() && !isStandalone()) return 'iosInstall';
    if (!pushSupported()) return 'unsupported';
    if (Notification.permission === 'denied') return 'denied';
    return rem.sub ? 'on' : 'off';
  }

  function b64ToBytes(b64) {
    const pad = '='.repeat((4 - (b64.length % 4)) % 4);
    const raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from(raw, (c) => c.charCodeAt(0));
  }

  async function enablePush() {
    rem.busy = true; render();
    try {
      const perm = await Notification.requestPermission(); // must be the first await (iOS needs the tap)
      if (perm !== 'granted') throw new Error('permission');
      const reg = await navigator.serviceWorker.ready;
      const old = await reg.pushManager.getSubscription();
      if (old) await old.unsubscribe();
      rem.sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(rem.status.publicKey) });
      await api('POST', 'subscriptions', { subscription: rem.sub.toJSON() });
      toast(t('notificationsOn'));
    } catch (e) {
      if (Notification.permission !== 'denied') toast(t('enableFailed'));
    }
    rem.busy = false; render();
  }

  async function disablePush() {
    rem.busy = true; render();
    try {
      const endpoint = rem.sub.endpoint;
      await rem.sub.unsubscribe();
      rem.sub = null;
      await api('POST', 'subscriptions/delete', { endpoint });
      toast(t('notificationsOff'));
    } catch (e) { toast(t('saveFailed')); }
    rem.busy = false; render();
  }

  async function saveReminders(list) {
    const data = await api('PUT', 'reminders', { reminders: list });
    rem.list = data.reminders;
  }

  const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // Monday first
  function daysText(days) {
    const set = new Set(days);
    if (set.size === 7) return t('everyDay');
    if (set.size === 5 && [1, 2, 3, 4, 5].every((d) => set.has(d))) return t('weekdaysOnly');
    if (set.size === 2 && set.has(0) && set.has(6)) return t('weekends');
    return DAY_ORDER.filter((d) => set.has(d)).map((d) => loc('weekdaysShort', d)).join(', ');
  }

  function remindersView() {
    if (!rem.loaded) loadReminders();
    const state = pushState();
    const msgKey = { loading: 'loading', noApi: 'pushNoApi', noServer: 'pushNoServer', needsHttps: 'pushNeedsHttps',
      iosInstall: 'pushIosInstall', unsupported: 'pushUnsupported', denied: 'pushDenied', off: 'pushOff', on: 'pushOn' }[state];
    const dis = rem.busy ? ' disabled' : '';
    const buttons = state === 'off'
      ? `<div class="nav-row"><button class="btn small primary" data-act="pushOn"${dis}>${t('turnOn')}</button></div>`
      : state === 'on'
        ? `<div class="nav-row"><button class="btn small" data-act="pushTest"${dis}>${t('sendTest')}</button><button class="btn small" data-act="pushOff"${dis}>${t('turnOff')}</button></div>`
        : '';
    const canEdit = rem.loaded && !rem.error;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || (rem.status && rem.status.serverTimeZone) || '';

    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="back" aria-label="${t('back')}">${icon.back}</button><h1>${t('reminders')}</h1></header>
      <div class="wrap">
        <div class="card device push-${state}"><h3>${t('thisDevice')}</h3><p class="prev">${t(msgKey)}</p>${buttons}</div>
        ${canEdit ? `
        <div class="section-head"><h3 class="section-label">${t('yourReminders')}</h3></div>
        <div class="list">
          ${rem.list.length ? rem.list.map((r) => `
            <div class="reminder${r.enabled ? '' : ' off'}">
              <button class="reminder-main" data-edit="${esc(r.id)}">
                <span class="reminder-time">${esc(r.time)}</span>
                <span class="reminder-text"><b>${esc(r.title)}</b>${r.body ? `<span>${esc(r.body)}</span>` : ''}<small>${daysText(r.days)}</small></span>
              </button>
              <label class="switch"><input type="checkbox" data-toggle="${esc(r.id)}"${r.enabled ? ' checked' : ''} aria-label="${t('enabled')}"><i></i></label>
            </div>`).join('') : `<p class="empty">${t('noReminders')}</p>`}
        </div>
        <p class="footnote">${t('remindersNote', { tz: esc(tz) })}</p>` : ''}
      </div>
      ${canEdit ? `<div class="bottom-bar"><div class="inner"><button class="btn primary" data-act="addReminder">${t('addReminder')}</button></div></div>` : ''}`;

    on('back', () => go({ name: 'settings' }));
    on('pushOn', enablePush);
    on('pushOff', disablePush);
    on('pushTest', async () => {
      try { await api('POST', 'test', { endpoint: rem.sub.endpoint, title: t('appName'), body: t('testBody') }); toast(t('testSent')); }
      catch (e) { toast(t('testFailed')); }
    });
    on('addReminder', () => go({ name: 'reminderEdit', id: null }));
    $app.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => go({ name: 'reminderEdit', id: b.dataset.edit })));
    $app.querySelectorAll('[data-toggle]').forEach((input) => (input.onchange = async () => {
      const list = rem.list.map((r) => (r.id === input.dataset.toggle ? Object.assign({}, r, { enabled: input.checked }) : r));
      try { await saveReminders(list); } catch (e) { toast(t('saveFailed')); }
      render();
    }));
  }

  function reminderEditView() {
    const existing = rem.list.find((r) => r.id === view.id);
    const r = existing || { time: '10:00', title: '', body: '', days: [0, 1, 2, 3, 4, 5, 6], enabled: true };
    const days = new Set(r.days);
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="back" aria-label="${t('back')}">${icon.back}</button><h1>${existing ? t('editReminder') : t('newReminder')}</h1></header>
      <div class="wrap">
        <div class="card form">
          <label class="form-row"><span>${t('time')}</span><input type="time" id="r-time" value="${esc(r.time)}" required></label>
          <label class="form-row"><span>${t('reminderTitle')}</span><input type="text" id="r-title" maxlength="80" value="${esc(r.title)}" placeholder="${t('titlePlaceholder')}"></label>
          <label class="form-row"><span>${t('message')}</span><textarea id="r-body" maxlength="200" rows="2" placeholder="${t('messagePlaceholder')}">${esc(r.body)}</textarea></label>
          <div class="form-row"><span>${t('repeat')}</span>
            <div class="day-picker">${DAY_ORDER.map((d) => `<button type="button" class="day${days.has(d) ? ' on' : ''}" data-day="${d}" aria-pressed="${days.has(d)}">${loc('weekdaysShort', d)}</button>`).join('')}</div>
            <div class="day-presets"><button type="button" class="btn small" data-preset="all">${t('everyDay')}</button><button type="button" class="btn small" data-preset="weekdays">${t('weekdaysOnly')}</button><button type="button" class="btn small" data-preset="weekends">${t('weekends')}</button></div>
          </div>
        </div>
        ${existing ? `<div class="nav-row"><span></span><button class="btn small" data-act="deleteReminder">${t('deleteReminder')}</button></div>` : ''}
      </div>
      <div class="bottom-bar"><div class="inner"><button class="btn primary" data-act="saveReminder">${t('save')}</button></div></div>`;

    const paintDays = () => $app.querySelectorAll('[data-day]').forEach((b) => {
      const on = days.has(+b.dataset.day); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
    $app.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => {
      const d = +b.dataset.day; if (days.has(d)) days.delete(d); else days.add(d); paintDays();
    }));
    const PRESETS = { all: [0, 1, 2, 3, 4, 5, 6], weekdays: [1, 2, 3, 4, 5], weekends: [0, 6] };
    $app.querySelectorAll('[data-preset]').forEach((b) => (b.onclick = () => {
      days.clear(); PRESETS[b.dataset.preset].forEach((d) => days.add(d)); paintDays();
    }));

    on('back', () => go({ name: 'reminders' }));
    on('saveReminder', async () => {
      const item = {
        id: existing ? existing.id : undefined,
        time: $app.querySelector('#r-time').value,
        title: $app.querySelector('#r-title').value.trim(),
        body: $app.querySelector('#r-body').value.trim(),
        days: [...days].sort(),
        enabled: existing ? existing.enabled : true,
        tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
      };
      if (!/^\d{2}:\d{2}$/.test(item.time)) return toast(t('needTime'));
      if (!item.title) return toast(t('needTitle'));
      if (!item.days.length) return toast(t('needDays'));
      const list = existing ? rem.list.map((x) => (x.id === existing.id ? item : x)) : rem.list.concat(item);
      list.sort((a, b) => a.time.localeCompare(b.time));
      try { await saveReminders(list); toast(t('reminderSaved')); go({ name: 'reminders' }); }
      catch (e) { toast(t('saveFailed')); }
    });
    on('deleteReminder', async () => {
      if (!confirm(t('confirmDeleteReminder'))) return;
      try { await saveReminders(rem.list.filter((x) => x.id !== existing.id)); go({ name: 'reminders' }); }
      catch (e) { toast(t('saveFailed')); }
    });
  }

  render();
})();
