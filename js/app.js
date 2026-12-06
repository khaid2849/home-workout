/*
 * app.js — giao diện: chọn buổi, xem bài, tập theo hiệp, nghỉ giữa hiệp, lịch sử, cài đặt.
 * Dữ liệu lưu trong localStorage của trình duyệt (mỗi thiết bị một bản riêng).
 */
(function () {
  'use strict';

  const EX = window.EXERCISES;
  const PROGRAM = window.PROGRAM;
  const $app = document.getElementById('app');

  /* ------------------------------ lưu trữ ------------------------------ */
  const KEY = { settings: 'tapnha.settings', history: 'tapnha.history', current: 'tapnha.current' };
  const load = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ } };

  const DEFAULTS = { restMain: 90, restCore: 45, sound: true, vibrate: true, speed: 1, wakeLock: true };
  let settings = Object.assign({}, DEFAULTS, load(KEY.settings, {}));
  let history = load(KEY.history, []);
  let cur = load(KEY.current, null);
  if (cur && Date.now() - cur.startedAt > 16 * 3600 * 1000) { cur = null; save(KEY.current, null); }

  /* ------------------------------ trạng thái màn hình ------------------------------ */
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

  /* ------------------------------ tiện ích ------------------------------ */
  const icon = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    hist: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>',
    gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
    yt: '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="#ff0000" d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8z"/><path fill="#fff" d="M9.8 15.1 15.5 12 9.8 8.9z"/></svg>',
  };

  function targetText(it) {
    let s;
    if (it.type === 'amrap') s = 'Gần kiệt sức';
    else if (it.type === 'time') s = it.min === it.max ? `${it.min} giây` : `${it.min}–${it.max} giây`;
    else s = it.min === it.max ? `${it.min} lần` : `${it.min}–${it.max} lần`;
    return it.side ? `${s} · ${it.side}` : s;
  }
  const unit = (it) => (it.type === 'time' ? 'giây' : 'lần');
  const fmtTime = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m ? `${m}:${String(s % 60).padStart(2, '0')}` : String(s); };
  const fmtDate = (ts) => new Date(ts).toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
  const restFor = (it) => (it.part === 'core' ? settings.restCore : settings.restMain);

  function estimateMinutes(sess) {
    let total = 0;
    sess.items.forEach((it, i) => {
      const work = it.type === 'time' ? ((it.min + it.max) / 2) * (it.perSide ? 2 : 1) + 10 : 45;
      total += it.sets * work + (it.sets - (i === sess.items.length - 1 ? 1 : 0)) * restFor(it);
    });
    return Math.round(total / 60);
  }

  /** số liệu lần trước của bài này (ưu tiên cùng buổi) */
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
    const t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ------------------------------ âm thanh / rung / giữ màn hình ------------------------------ */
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

  /* ------------------------------ figure helpers ------------------------------ */
  function clearFigs() { figs.forEach((f) => f.destroy()); figs = []; }
  function mountFig(host, exId, { play = true, still = false, onLabel } = {}) {
    const fv = new Figure.FigureView(host);
    fv.speed = settings.speed;
    if (onLabel) fv.onLabel = onLabel;
    fv.setExercise(EX[exId]);
    if (still) {
      const st = EX[exId].steps;
      let t = 0;
      for (let i = 0; i < Math.min(2, st.length); i++) { if (i > 0) t += st[i].move || 0; if (i === 1) t += (st[i].hold || 0) / 2; else t += st[i].hold || 0; }
      fv.seek(st.length > 1 ? t : 0);
    } else if (play) fv.play();
    figs.push(fv);
    return fv;
  }

  function stageHTML(exId, { ctrls = true, compact = false } = {}) {
    const ex = EX[exId];
    const vb = ex.viewBox || [-160, -12, 320, 190];
    return `<div class="stage${compact ? ' compact' : ''}">
      <div class="fig-host" data-fig="${exId}" style="aspect-ratio:${vb[2]} / ${vb[3] + (compact ? 8 : 34) * vb[2] / 360}"></div>
      ${ex.note ? `<div class="view-note">${ex.note}</div>` : ''}
      ${ctrls ? `<div class="ctrls"><button data-act="speed" aria-label="Tốc độ">${settings.speed === 1 ? '1×' : '0.5×'}</button><button data-act="pause" aria-label="Tạm dừng">❚❚</button></div>` : ''}
      <div class="phase" data-phase>&nbsp;</div>
    </div>`;
  }
  function wireStage(root, exId) {
    const host = root.querySelector(`[data-fig="${exId}"]`);
    const phase = root.querySelector('[data-phase]');
    const fv = mountFig(host, exId, { onLabel: (l) => { phase.textContent = l || ' '; } });
    const sp = root.querySelector('[data-act="speed"]');
    const pa = root.querySelector('[data-act="pause"]');
    if (sp) sp.onclick = () => { fv.speed = fv.speed === 1 ? 0.5 : 1; sp.textContent = fv.speed === 1 ? '1×' : '0.5×'; };
    if (pa) pa.onclick = () => { if (fv.playing) { fv.pause(); pa.textContent = '▶'; } else { fv.play(); pa.textContent = '❚❚'; } };
    return fv;
  }

  /* ------------------------------ điều hướng ------------------------------ */
  function go(v) {
    view = Object.assign({ session: view.session }, v);
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    clearFigs();
    if (ticker) { clearInterval(ticker); ticker = null; }
    if (view.name !== 'workout') keepAwake(false);
    ({ home, detail, workout, done, history: historyView, settings: settingsView })[view.name]();
  }

  /* ------------------------------ TRANG CHỦ ------------------------------ */
  function home() {
    const sess = PROGRAM[view.session];
    const tk = todayKey();
    const wd = new Date().getDay();
    const todayLine = tk
      ? `Hôm nay (${PROGRAM[tk].day}): <b>Buổi ${tk} – ${PROGRAM[tk].title}</b>`
      : `Hôm nay: <b>${(window.WEEK_NOTES[wd] || '').replace(/^.*?: /, '')}</b>. Buổi tập tiếp theo: <b>Buổi ${pickTodaySession()}</b>`;
    const resume = cur && cur.phase !== 'done'
      ? `<div class="banner"><p>Bạn đang tập dở <b>Buổi ${cur.session}</b> (bài ${cur.idx + 1}/${PROGRAM[cur.session].items.length}).</p>
         <button class="btn small" data-act="discard">Huỷ</button><button class="btn small primary" data-act="resume">Tiếp tục</button></div>` : '';

    const totalSets = sess.items.reduce((s, x) => s + x.sets, 0);
    $app.innerHTML = `
      <header class="topbar"><h1 class="brand"><i class="brand-mark"></i>Tập ở nhà</h1>
        <button class="icon-btn" data-act="history" aria-label="Lịch sử">${icon.hist}</button>
        <button class="icon-btn" data-act="settings" aria-label="Cài đặt">${icon.gear}</button></header>
      <div class="wrap">
        ${resume}
        <div class="tabs" role="tablist">
          ${Object.keys(PROGRAM).map((k) => `<button class="tab${k === view.session ? ' active' : ''}" data-sess="${k}" role="tab">
            <b>Buổi ${k}${k === tk ? '<i class="today-dot" title="Hôm nay"></i>' : ''}</b><span>${PROGRAM[k].day}</span></button>`).join('')}
        </div>
        <section class="hero">
          <p class="eyebrow">${fmtDate(Date.now())}</p>
          <h2 class="display">Buổi ${view.session}<span>${sess.title}</span></h2>
          <div class="hero-stats">
            <div><b>${sess.items.length}</b><span>bài</span></div>
            <div><b>${totalSets}</b><span>hiệp</span></div>
            <div><b>~${estimateMinutes(sess)}</b><span>phút</span></div>
          </div>
          <p class="hero-note">${todayLine}</p>
        </section>
        <div class="section-head"><h3 class="section-label">Danh sách bài</h3><span>Khởi động 5 phút trước khi tập</span></div>
        <div class="list">
          ${sess.items.map((it, i) => `
            <button class="item" data-open="${i}">
              <span class="num">${String(i + 1).padStart(2, '0')}</span>
              <span class="thumb" data-thumb="${it.ex}"></span>
              <span class="meta"><span class="en">${EX[it.ex].en}</span><span class="vi">${EX[it.ex].vi}</span>
                <span class="chip${it.part === 'core' ? ' core' : ''}">${it.sets} hiệp × ${targetText(it)}</span></span>
            </button>`).join('')}
        </div>
      </div>
      <div class="bottom-bar"><div class="inner"><button class="btn primary" data-act="start">Bắt đầu Buổi ${view.session}</button></div></div>`;

    $app.querySelectorAll('[data-thumb]').forEach((h) => mountFig(h, h.dataset.thumb, { still: true }));
    $app.querySelectorAll('[data-sess]').forEach((b) => (b.onclick = () => go({ name: 'home', session: b.dataset.sess })));
    $app.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => go({ name: 'detail', idx: +b.dataset.open })));
    on('history', () => go({ name: 'history' }));
    on('settings', () => go({ name: 'settings' }));
    on('start', () => {
      if (cur && cur.phase !== 'done' && !confirm(`Bạn đang tập dở Buổi ${cur.session}. Bắt đầu lại từ đầu Buổi ${view.session}?`)) return;
      unlockAudio(); startWorkout(view.session);
    });
    on('resume', () => { unlockAudio(); go({ name: 'workout', session: cur.session }); });
    on('discard', () => { if (confirm('Huỷ buổi đang tập dở? Các hiệp đã ghi sẽ không được lưu.')) { cur = null; save(KEY.current, null); render(); } });
  }
  function on(act, fn) { const b = $app.querySelector(`[data-act="${act}"]`); if (b) b.onclick = fn; }

  /* ------------------------------ CHI TIẾT BÀI ------------------------------ */
  function detail() {
    const sess = PROGRAM[view.session];
    const it = sess.items[view.idx];
    const ex = EX[it.ex];
    const prev = lastValues(sess.key, it.ex);
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="back" aria-label="Quay lại">${icon.back}</button>
        <h1>Bài ${view.idx + 1}/${sess.items.length}<span class="sub">Buổi ${sess.key} · ${sess.day}</span></h1></header>
      <div class="wrap">
        ${stageHTML(it.ex)}
        <h2 class="ex-title">${ex.en}</h2>
        <p class="ex-vi">${ex.vi}</p>
        <span class="chip${it.part === 'core' ? ' core' : ''}">${it.sets} hiệp × ${targetText(it)}</span>
        ${prev ? `<p class="prev" style="margin-top:8px">Lần trước: ${prev.map((v) => (v == null ? '–' : v)).join(' · ')} ${unit(it)}</p>` : ''}
        <div class="card"><h3>Lưu ý kỹ thuật</h3><ul class="cues">${ex.cues.map((c) => `<li>${c}</li>`).join('')}</ul></div>
        <a class="video-link" href="${ex.video}" target="_blank" rel="noopener">${icon.yt} Xem video hướng dẫn trên YouTube</a>
        <div class="nav-row">
          <button class="btn small" data-act="prev" ${view.idx === 0 ? 'disabled' : ''}>‹ Bài trước</button>
          <button class="btn small" data-act="next" ${view.idx === sess.items.length - 1 ? 'disabled' : ''}>Bài sau ›</button>
        </div>
      </div>`;
    wireStage($app, it.ex);
    on('back', () => go({ name: 'home' }));
    on('prev', () => go({ name: 'detail', idx: view.idx - 1 }));
    on('next', () => go({ name: 'detail', idx: view.idx + 1 }));
  }

  /* ------------------------------ BUỔI TẬP ------------------------------ */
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
    const ex = EX[it.ex];
    const prev = lastValues(sess.key, it.ex);
    const doneSets = cur.logs[cur.idx];
    const totalSets = sess.items.reduce((s, x) => s + x.sets, 0);
    const doneCount = cur.logs.reduce((s, l) => s + l.filter((v) => v != null).length, 0);

    // giá trị gợi ý: lần trước cùng hiệp → hiệp vừa làm → mức tối thiểu
    let suggest = (prev && prev[cur.set] != null ? prev[cur.set] : null);
    if (suggest == null && cur.set > 0 && doneSets[cur.set - 1] != null) suggest = doneSets[cur.set - 1];
    if (suggest == null) suggest = it.type === 'amrap' ? 10 : it.min;
    if (view.val == null) view.val = suggest;

    const isTime = it.type === 'time';
    if (isTime && !cur.timer) { cur.timer = { target: suggest, running: false, side: 0, endAt: 0, startAt: 0, held: [] }; persist(); }

    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="exit" aria-label="Thoát">${icon.close}</button>
        <h1>Bài ${cur.idx + 1}/${sess.items.length}<span class="sub">Buổi ${sess.key} · ${doneCount}/${totalSets} hiệp</span></h1></header>
      <div class="progress"><i style="width:${(doneCount / totalSets) * 100}%"></i></div>
      <div class="wrap workout-grid">
        <div>${stageHTML(it.ex)}</div>
        <div>
          <h2 class="ex-title">${ex.en}</h2>
          <p class="ex-vi">${ex.vi}</p>
          <div class="setline"><span class="set">Hiệp ${cur.set + 1}/${it.sets}</span><span class="target">${targetText(it)}</span></div>
          ${prev ? `<p class="prev">Lần trước: ${prev.map((v) => (v == null ? '–' : v)).join(' · ')} ${unit(it)}</p>` : ''}
          <div class="dots">${doneSets.map((v, i) => `<span class="${v != null ? 'done' : i === cur.set ? 'cur' : ''}">${v != null ? v : i + 1}</span>`).join('')}</div>
          ${isTime ? timerHTML(it) : stepperHTML(it)}
          <details class="card"><summary>Lưu ý kỹ thuật</summary><ul class="cues">${ex.cues.map((c) => `<li>${c}</li>`).join('')}</ul>
            <a class="video-link" href="${ex.video}" target="_blank" rel="noopener">${icon.yt} Xem video hướng dẫn</a></details>
          <div class="nav-row">
            <button class="btn small" data-act="prevEx" ${cur.idx === 0 ? 'disabled' : ''}>‹ Bài trước</button>
            <button class="btn small" data-act="skip">${cur.idx === sess.items.length - 1 ? 'Kết thúc buổi' : 'Bỏ qua bài ›'}</button>
          </div>
        </div>
      </div>
      <div class="bottom-bar"><div class="inner">${isTime
        ? `<button class="btn primary" data-act="timer">${cur.timer.running ? 'Dừng sớm & ghi lại' : '▶ Bắt đầu giữ'}</button>`
        : `<button class="btn ok" data-act="done">✓ Xong hiệp ${cur.set + 1}</button>`}</div></div>`;

    wireStage($app, it.ex);
    on('exit', () => { if (cur.timer && cur.timer.running) stopTimer(false); go({ name: 'home', session: cur.session }); toast('Đã lưu tiến độ, có thể tiếp tục sau'); });
    on('prevEx', () => { cur.idx--; cur.set = Math.min(cur.logs[cur.idx].filter((v) => v != null).length, itemAt(cur.idx).sets - 1); cur.timer = null; persist(); view.val = null; render(); });
    on('skip', () => {
      if (cur.idx === sess.items.length - 1) { if (confirm('Kết thúc buổi tập và lưu kết quả?')) finishWorkout(); return; }
      cur.idx++; cur.set = 0; cur.timer = null; persist(); view.val = null; render();
    });

    if (isTime) wireTimer(it); else wireStepper(it);
  }

  function stepperHTML(it) {
    return `<div class="stepper">
      <button data-act="minus" aria-label="Bớt">−</button>
      <div class="val"><b data-val>${view.val}</b><small>${unit(it)} đã làm</small></div>
      <button data-act="plus" aria-label="Thêm">+</button></div>`;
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
      <div class="side" data-side>${it.perSide ? (tm.running ? sideLabel(tm) : 'Làm 2 bên, mỗi bên ' + tm.target + ' giây') : '&nbsp;'}</div>
      <div class="big" data-clock>${fmtTime(tm.running ? (tm.endAt - Date.now()) / 1000 : tm.target)}</div>
      <div class="unit">${tm.running ? 'giây còn lại' : 'giây (chỉnh được)'}</div>
      <div class="adj" ${tm.running ? 'style="visibility:hidden"' : ''}>
        <button class="btn small" data-act="tminus">−5 giây</button><button class="btn small" data-act="tplus">+5 giây</button></div></div>`;
  }
  const sideLabel = (tm) => (tm.side === 0 ? 'Bên thứ nhất' : tm.side === 0.5 ? 'Đổi bên…' : 'Bên thứ hai');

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
      if (it.perSide && tm.side === 0) {          // hết bên 1 → 5 giây đổi bên
        tm.held.push(tm.target); tm.side = 0.5; tm.endAt = now + 5000; beep(988, 0.3); buzz([150, 60, 150]); persist();
      } else if (it.perSide && tm.side === 0.5) { // bắt đầu bên 2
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
    const c = 2 * Math.PI * 54;
    const newEx = cur.set === 0;
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="exit" aria-label="Thoát">${icon.close}</button>
        <h1>Nghỉ<span class="sub">Buổi ${sess.key}</span></h1></header>
      <div class="wrap workout-grid">
        <div class="rest">
          <div class="ring"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="54"/><circle class="fg" cx="60" cy="60" r="54" stroke-dasharray="${c}" stroke-dashoffset="0"/></svg>
            <div class="label"><div><b data-rest>${fmtTime((cur.restEnd - Date.now()) / 1000)}</b><span>nghỉ</span></div></div></div>
          <div class="row"><button class="btn small" data-act="add15">+15 giây</button><button class="btn small primary" data-act="skipRest">Bỏ qua nghỉ</button></div>
          <p class="next">${newEx ? 'Bài tiếp theo' : 'Tiếp theo'}: <b>${newEx ? EX[it.ex].en : 'Hiệp ' + (cur.set + 1) + '/' + it.sets}</b>${newEx ? '' : ' · ' + EX[it.ex].en}<br>${targetText(it)}</p>
        </div>
        <div>${stageHTML(it.ex, { ctrls: false, compact: true })}</div>
      </div>`;
    const host = $app.querySelector(`[data-fig="${it.ex}"]`);
    const phase = $app.querySelector('[data-phase]');
    mountFig(host, it.ex, { onLabel: (l) => { phase.textContent = l || ' '; } });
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

  /* ------------------------------ HOÀN THÀNH ------------------------------ */
  function logTable(entry) {
    return `<table class="log-table">${entry.items.filter((x) => x.sets.some((v) => v != null)).map((x) => {
      const it = PROGRAM[entry.session].items.find((i) => i.ex === x.ex) || { type: x.type };
      return `<tr><td>${EX[x.ex] ? EX[x.ex].en : x.ex}</td><td>${x.sets.map((v) => (v == null ? '–' : v)).join(' · ')} ${unit(it)}</td></tr>`;
    }).join('')}</table>`;
  }
  function done() {
    const e = view.entry;
    $app.innerHTML = `
      <div class="wrap">
        <div class="done-hero"><p class="eyebrow">${e ? 'Buổi tập đã lưu' : 'Kết thúc'}</p><h2>${e ? 'Hoàn thành Buổi ' + e.session : 'Đã kết thúc buổi tập'}</h2>
          <p class="prev">${e ? 'Thời gian: ' + Math.round(e.duration / 60) + ' phút. Nhớ ăn đủ bữa sau tập.' : 'Không có hiệp nào được ghi.'}</p></div>
        ${e ? `<div class="card">${logTable(e)}</div>` : ''}
      </div>
      <div class="bottom-bar"><div class="inner"><button class="btn primary" data-act="home">Về trang chủ</button></div></div>`;
    keepAwake(false);
    on('home', () => go({ name: 'home' }));
  }

  /* ------------------------------ LỊCH SỬ ------------------------------ */
  function historyView() {
    const list = history.slice().reverse();
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="back" aria-label="Quay lại">${icon.back}</button><h1>Lịch sử tập</h1></header>
      <div class="wrap">
        ${list.length ? list.map((h) => `
          <details class="card hist-item"><summary><span><b>Buổi ${h.session}</b> · ${Math.round(h.duration / 60)} phút</span><span class="when">${fmtDate(h.date)}</span></summary>
            ${logTable(h)}
            <div class="nav-row"><span></span><button class="btn small" data-del="${h.id}">Xoá buổi này</button></div></details>`).join('')
        : '<p class="empty">Chưa có buổi tập nào được lưu.<br>Tập xong một buổi, kết quả sẽ hiện ở đây.</p>'}
      </div>`;
    on('back', () => go({ name: 'home' }));
    $app.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => {
      if (!confirm('Xoá buổi tập này khỏi lịch sử?')) return;
      history = history.filter((h) => String(h.id) !== b.dataset.del); save(KEY.history, history); render();
    }));
  }

  /* ------------------------------ CÀI ĐẶT ------------------------------ */
  function settingsView() {
    const secure = window.isSecureContext;
    $app.innerHTML = `
      <header class="topbar"><button class="icon-btn" data-act="back" aria-label="Quay lại">${icon.back}</button><h1>Cài đặt</h1></header>
      <div class="wrap">
        <div class="card">
          <div class="field"><label for="s-main">Nghỉ giữa hiệp (bài chính)<small>giây</small></label><input id="s-main" type="number" min="10" max="600" step="5" value="${settings.restMain}"></div>
          <div class="field"><label for="s-core">Nghỉ giữa hiệp (bài bụng)<small>giây</small></label><input id="s-core" type="number" min="10" max="600" step="5" value="${settings.restCore}"></div>
          <div class="field"><label for="s-speed">Tốc độ animation mặc định</label><select id="s-speed"><option value="1"${settings.speed === 1 ? ' selected' : ''}>Bình thường</option><option value="0.5"${settings.speed === 0.5 ? ' selected' : ''}>Chậm (0.5×)</option></select></div>
          <div class="field"><label for="s-sound">Âm báo hết giờ</label><input id="s-sound" type="checkbox"${settings.sound ? ' checked' : ''}></div>
          <div class="field"><label for="s-vib">Rung (điện thoại Android)</label><input id="s-vib" type="checkbox"${settings.vibrate ? ' checked' : ''}></div>
          <div class="field"><label for="s-wake">Giữ màn hình sáng khi tập<small>${secure ? 'Được hỗ trợ trên địa chỉ này.' : 'Trình duyệt chỉ cho phép trên localhost hoặc https. Khi mở qua IP mạng LAN, hãy tăng thời gian tắt màn hình của điện thoại.'}</small></label><input id="s-wake" type="checkbox"${settings.wakeLock ? ' checked' : ''}></div>
        </div>
        <div class="card"><h3>Dữ liệu</h3><p class="prev">Lịch sử lưu trong trình duyệt của từng thiết bị (máy tính và điện thoại lưu riêng).</p>
          <div class="nav-row"><button class="btn small" data-act="export">Tải bản sao lưu</button><button class="btn small" data-act="import">Nhập bản sao lưu</button></div>
          <input type="file" accept="application/json" data-file hidden></div>
        <div class="card"><button class="btn small" data-act="test">Thử âm báo</button></div>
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
    on('back', () => { upd(); go({ name: 'home' }); });
    on('test', () => { unlockAudio(); beep(660, 0.12); setTimeout(() => beep(988, 0.35, 0.3), 300); buzz([200, 80, 200]); });
    on('export', () => {
      const blob = new Blob([JSON.stringify({ history, settings }, null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = `tap-o-nha-${new Date().toISOString().slice(0, 10)}.json`; a.click();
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
        toast(`Đã nhập ${data.history.length} buổi tập`);
      } catch (e) { toast('File không hợp lệ'); }
    };
  }

  render();
})();
