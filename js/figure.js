/*
 * figure.js — draws the stick figure in SVG and interpolates its motion.
 *
 * "World" coordinates: arbitrary units, floor at y = 0, y points UP.
 * Angles are in degrees: 0 = right (+x), 90 = up, -90 = down.
 *
 * A pose:
 *   hip:   [x, y]          hip position
 *   torso: degrees         direction from hip to shoulder
 *   head:  degrees (opt.)  neck → head direction, defaults to torso
 *   sup:   true            lying on the back (face up, feet flipped)
 *   spread: number         shoulder/hip width (used for the top-down view)
 *   lift:  0..1            shadow when arms/legs are lifted off the floor (top-down view)
 *   a1, a2: near arm / far arm;  l1, l2: near leg / far leg
 *     { p: [x, y], h: elbow/knee direction hint }  → inverse kinematics (IK), limb end pinned at p
 *     { a: [upperAngle, lowerAngle] }             → forward kinematics (FK), absolute angles
 *     f: foot angle (legs only, optional)
 */
(function (global) {
  'use strict';

  const L = { torso: 52, neck: 8, headR: 9, upper: 28, fore: 27, thigh: 42, shin: 40, foot: 13 };
  const HINTS = { f: 0, b: 180, u: 90, d: -90 };
  const rad = (d) => (d * Math.PI) / 180;
  const deg = (r) => (r * 180) / Math.PI;
  const dir = (a) => [Math.cos(rad(a)), Math.sin(rad(a))];
  const add = (p, v, s = 1) => [p[0] + v[0] * s, p[1] + v[1] * s];
  const lerp = (a, b, t) => a + (b - a) * t;
  const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const angOf = (from, to) => deg(Math.atan2(to[1] - from[1], to[0] - from[0]));

  /** Two-segment IK: returns [middle joint, limb end] */
  function ik(root, target, a, b, hint) {
    const dx = target[0] - root[0];
    const dy = target[1] - root[1];
    let d = Math.hypot(dx, dy);
    const maxD = a + b - 0.001;
    const minD = Math.abs(a - b) + 0.001;
    const theta = Math.atan2(dy, dx);
    let end = target;
    if (d > maxD) { d = maxD; end = [root[0] + Math.cos(theta) * d, root[1] + Math.sin(theta) * d]; }
    if (d < minD) d = minD;
    const cosA = Math.min(1, Math.max(-1, (a * a + d * d - b * b) / (2 * a * d)));
    const A = Math.acos(cosA);
    const m1 = [root[0] + a * Math.cos(theta + A), root[1] + a * Math.sin(theta + A)];
    const m2 = [root[0] + a * Math.cos(theta - A), root[1] + a * Math.sin(theta - A)];
    const hv = dir(typeof hint === 'string' ? HINTS[hint] : hint);
    const mid = [(root[0] + end[0]) / 2, (root[1] + end[1]) / 2];
    const s1 = (m1[0] - mid[0]) * hv[0] + (m1[1] - mid[1]) * hv[1];
    const s2 = (m2[0] - mid[0]) * hv[0] + (m2[1] - mid[1]) * hv[1];
    const m = s1 >= s2 ? m1 : m2;
    // actual limb end = middle joint + b towards the target
    const e = add(m, dir(angOf(m, end)), b);
    return [m, e];
  }

  function limbEnd(root, spec, a, b, defHint) {
    if (spec.p) return ik(root, spec.p, a, b, spec.h != null ? spec.h : defHint);
    const m = add(root, dir(spec.a[0]), a);
    return [m, add(m, dir(spec.a[1]), b)];
  }

  /**
   * Normalise: a pose may be declared from a support point instead of the hip
   *   body: { ankle:[x,y], ang }  → body + legs in one straight line from the ankle (push-up, plank)
   *   sh:   [x,y] + torso          → shoulders fixed on the floor (hip raises lying on the back)
   */
  function norm(pose) {
    if (pose.body) {
      const hip = add(pose.body.ankle, dir(pose.body.ang), L.thigh + L.shin);
      return Object.assign({}, pose, { hip, torso: pose.body.ang + (pose.body.dt || 0) });
    }
    if (pose.sh) return Object.assign({}, pose, { hip: add(pose.sh, dir(pose.torso), -L.torso) });
    return pose;
  }

  /** Solve a pose → joint coordinates */
  function solve(pose) {
    pose = norm(pose);
    const hip = pose.hip;
    const torsoA = pose.torso;
    const headA = pose.head != null ? pose.head : torsoA;
    const shoulder = add(hip, dir(torsoA), L.torso);
    const neckTop = add(shoulder, dir(headA), L.neck);
    const head = add(neckTop, dir(headA), L.headR);
    const face = pose.face != null ? pose.face : headA + (pose.sup ? 90 : -90);
    const sp = pose.spread || 0;
    const perp = dir(torsoA - 90);
    const hsp = pose.hipSpread != null ? pose.hipSpread : sp * 0.6;
    const sh1 = add(shoulder, perp, sp), sh2 = add(shoulder, perp, -sp);
    const hp1 = add(hip, perp, hsp), hp2 = add(hip, perp, -hsp);
    const fs = pose.sup ? -1 : 1;

    const arm = (root, spec) => {
      const [e, w] = limbEnd(root, spec, L.upper, L.fore, 'b');
      return { root, mid: e, end: w };
    };
    const leg = (root, spec) => {
      const [k, an] = limbEnd(root, spec, L.thigh, L.shin, 'f');
      const fa = spec.f != null ? spec.f : angOf(k, an) + 90 * fs;
      return { root, mid: k, end: an, toe: add(an, dir(fa), L.foot) };
    };
    return {
      hip, shoulder, neckTop, head, face,
      a1: arm(sh1, pose.a1), a2: arm(sh2, pose.a2),
      l1: leg(hp1, pose.l1), l2: leg(hp2, pose.l2),
    };
  }

  /** convert a limb to IK form (target point) so the two forms can be interpolated */
  function limbAsPoint(root, spec, a, b) {
    if (spec.p) return spec;
    const m = add(root, dir(spec.a[0]), a);
    const e = add(m, dir(spec.a[1]), b);
    const c = [(root[0] + e[0]) / 2, (root[1] + e[1]) / 2];
    return { p: e, h: angOf(c, m), f: spec.f };
  }

  function lerpLimb(A, B, t, rootA, rootB, a, b) {
    if (A.a && B.a) {
      const out = { a: [lerp(A.a[0], B.a[0], t), lerp(A.a[1], B.a[1], t)] };
      if (A.f != null || B.f != null) out.f = lerp(A.f != null ? A.f : B.f, B.f != null ? B.f : A.f, t);
      return out;
    }
    const pa = A.p ? A : limbAsPoint(rootA, A, a, b);
    const pb = B.p ? B : limbAsPoint(rootB, B, a, b);
    const out = { p: lerp2(pa.p, pb.p, t) };
    const ha = pa.h != null ? pa.h : null;
    const hb = pb.h != null ? pb.h : null;
    if (ha != null || hb != null) {
      const na = typeof ha === 'string' ? HINTS[ha] : ha;
      const nb = typeof hb === 'string' ? HINTS[hb] : hb;
      out.h = na == null ? nb : nb == null ? na : lerpAngle(na, nb, t);
    }
    if (A.f != null || B.f != null) out.f = lerp(A.f != null ? A.f : B.f, B.f != null ? B.f : A.f, t);
    return out;
  }

  function lerpAngle(a, b, t) {
    let d = ((b - a + 540) % 360) - 180;
    return a + d * t;
  }

  function lerpPose(A0, B0, t) {
    const A = norm(A0), B = norm(B0);
    const out = {
      hip: lerp2(A.hip, B.hip, t),
      torso: lerp(A.torso, B.torso, t),
      sup: t < 0.5 ? A.sup : B.sup,
      spread: lerp(A.spread || 0, B.spread || 0, t),
      lift: lerp(A.lift || 0, B.lift || 0, t),
    };
    if (A.hipSpread != null || B.hipSpread != null)
      out.hipSpread = lerp(A.hipSpread != null ? A.hipSpread : (A.spread || 0) * 0.6, B.hipSpread != null ? B.hipSpread : (B.spread || 0) * 0.6, t);
    if (A.head != null || B.head != null)
      out.head = lerp(A.head != null ? A.head : A.torso, B.head != null ? B.head : B.torso, t);
    if (A.face != null || B.face != null) {
      const fa = A.face != null ? A.face : (A.head != null ? A.head : A.torso) + (A.sup ? 90 : -90);
      const fb = B.face != null ? B.face : (B.head != null ? B.head : B.torso) + (B.sup ? 90 : -90);
      out.face = lerpAngle(fa, fb, t);
    }
    if (A0.body && B0.body) {
      out.body = { ankle: lerp2(A0.body.ankle, B0.body.ankle, t), ang: lerp(A0.body.ang, B0.body.ang, t),
        dt: lerp(A0.body.dt || 0, B0.body.dt || 0, t) };
    } else if (A0.sh && B0.sh) {
      out.sh = lerp2(A0.sh, B0.sh, t);
    }
    const sA = solve(A), sB = solve(B);
    out.a1 = lerpLimb(A.a1, B.a1, t, sA.a1.root, sB.a1.root, L.upper, L.fore);
    out.a2 = lerpLimb(A.a2, B.a2, t, sA.a2.root, sB.a2.root, L.upper, L.fore);
    out.l1 = lerpLimb(A.l1, B.l1, t, sA.l1.root, sB.l1.root, L.thigh, L.shin);
    out.l2 = lerpLimb(A.l2, B.l2, t, sA.l2.root, sB.l2.root, L.thigh, L.shin);
    return out;
  }

  const ease = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

  /**
   * Timeline: array of steps { pose, move: seconds to reach this pose, hold: seconds to hold, label }
   * The first step is the starting pose (its move is ignored). Loops: last step → first step.
   */
  function timelineDuration(steps) {
    return steps.reduce((s, st, i) => s + (i === 0 ? 0 : st.move || 0) + (st.hold || 0), 0) + (steps[0].move || 0.8);
  }

  function sample(steps, time) {
    const total = timelineDuration(steps);
    let t = ((time % total) + total) % total;
    // hold the first pose
    for (let i = 0; i < steps.length; i++) {
      const st = steps[i];
      if (i > 0) {
        const mv = st.move || 0;
        if (t < mv) {
          return { pose: lerpPose(steps[i - 1].pose, st.pose, ease(t / mv)), label: st.label || steps[i - 1].label || '' , phase: i};
        }
        t -= mv;
      }
      const hd = st.hold || 0;
      if (t < hd) return { pose: st.pose, label: st.holdLabel || st.label || '', phase: i };
      t -= hd;
    }
    const back = steps[0].move || 0.8;
    const last = steps[steps.length - 1];
    return { pose: lerpPose(last.pose, steps[0].pose, ease(Math.min(1, t / back))), label: steps[0].label || '', phase: 0 };
  }

  /* ------------------------------ SVG drawing ------------------------------ */
  const NS = 'http://www.w3.org/2000/svg';
  function el(name, attrs, parent) {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  class FigureView {
    /**
     * @param {SVGElement|HTMLElement} host container element
     * @param {object} opts { view: {x,y,w,h} }
     */
    constructor(host, opts = {}) {
      this.host = host;
      this.svg = el('svg', { class: 'fig-svg', preserveAspectRatio: 'xMidYMid meet' });
      host.appendChild(this.svg);
      this.speed = 1;
      this.playing = false;
      this.time = 0;
      this._raf = null;
      this._last = 0;
      this.onLabel = null;
    }

    setExercise(ex) {
      this.ex = ex;
      this.time = 0;
      const vb = ex.viewBox || [-160, -12, 320, 190];
      this.vb = vb;
      this.svg.setAttribute('viewBox', `${vb[0]} ${-(vb[1] + vb[3])} ${vb[2]} ${vb[3]}`);
      this.svg.innerHTML = '';
      this.svg.classList.toggle('same-color', !!ex.sameColor);
      const g = el('g', {}, this.svg);
      // background
      if (ex.view === 'top') {
        el('rect', { x: vb[0] + 45, y: -(vb[1] + vb[3]) + 4, width: vb[2] - 90, height: vb[3] - 8, rx: 10, class: 'mat' }, g);
      } else {
        el('line', { x1: vb[0], y1: 0, x2: vb[0] + vb[2], y2: 0, class: 'ground' }, g);
      }
      this.propLayer = el('g', {}, g);
      (ex.props || []).forEach((p) => this._drawProp(p, this.propLayer));
      this.shadow = el('g', { class: 'shadow' }, g);
      this.layer = el('g', { class: 'figure' }, g);
      this.attach = el('g', {}, g);
      this._build(this.shadow, true);
      this._build(this.layer, false);
      this.render();
    }

    _drawProp(p, g) {
      if (p.type === 'box') {
        // box: x, w, h (top face at y = h)
        el('rect', { x: p.x, y: -p.h, width: p.w, height: p.h, rx: 3, class: 'prop' }, g);
        if (p.label) {
          const t = el('text', { x: p.x + p.w / 2, y: -p.h / 2 + 4, class: 'prop-label', 'text-anchor': 'middle' }, g);
          t.textContent = p.label;
        }
      }
    }

    _build(g, isShadow) {
      const mk = (cls) => el('polyline', { class: cls, fill: 'none' }, g);
      const parts = {};
      parts.a2 = mk('limb far');
      parts.l2 = mk('limb far');
      parts.l2f = mk('foot far');
      parts.torso = mk('torso');
      parts.l1 = mk('limb near');
      parts.l1f = mk('foot near');
      parts.a1 = mk('limb near');
      parts.h1 = el('circle', { r: 3.2, class: 'hand near' }, g);
      parts.h2 = el('circle', { r: 3.2, class: 'hand far' }, g);
      parts.head = el('circle', { r: L.headR, class: 'head' }, g);
      parts.eye = el('circle', { r: 1.8, class: 'eye' }, g);
      if (isShadow) this.shadowParts = parts; else this.parts = parts;
    }

    render() {
      if (!this.ex) return;
      const s = sample(this.ex.steps, this.time);
      const pose = s.pose;
      const j = solve(pose);
      this._apply(this.parts, j, 0, 0);
      const lift = pose.lift || 0;
      if (this.ex.view === 'top' && lift > 0.01) {
        this.shadow.style.display = '';
        this.shadow.style.opacity = String(0.25 * lift);
        this._apply(this.shadowParts, j, 5 * lift, -5 * lift);
      } else {
        this.shadow.style.display = 'none';
      }
      // items attached to a joint (e.g. socks sliding under the heels)
      this.attach.innerHTML = '';
      (this.ex.attach || []).forEach((a) => {
        const p = a.joint === 'l1' ? j.l1.end : j.l2.end;
        el('ellipse', { cx: p[0], cy: -(p[1] - 1.5), rx: 6, ry: 2.6, class: 'sock' }, this.attach);
      });
      if (this.onLabel && s.label !== this._lastLabel) { this._lastLabel = s.label; this.onLabel(s.label); }
    }

    _apply(P, j, ox, oy) {
      const pt = (p) => `${p[0] + ox},${-(p[1] + oy)}`;
      const line = (...ps) => ps.map(pt).join(' ');
      P.torso.setAttribute('points', line(j.hip, j.shoulder, j.neckTop));
      P.a1.setAttribute('points', line(j.a1.root, j.a1.mid, j.a1.end));
      P.a2.setAttribute('points', line(j.a2.root, j.a2.mid, j.a2.end));
      P.l1.setAttribute('points', line(j.l1.root, j.l1.mid, j.l1.end));
      P.l2.setAttribute('points', line(j.l2.root, j.l2.mid, j.l2.end));
      P.l1f.setAttribute('points', line(j.l1.end, j.l1.toe));
      P.l2f.setAttribute('points', line(j.l2.end, j.l2.toe));
      const c = (e, p) => { e.setAttribute('cx', p[0] + ox); e.setAttribute('cy', -(p[1] + oy)); };
      c(P.h1, j.a1.end); c(P.h2, j.a2.end); c(P.head, j.head);
      const fv = dir(j.face);
      c(P.eye, [j.head[0] + fv[0] * 5, j.head[1] + fv[1] * 5]);
      P.eye.style.display = (this.ex.view === 'top' || this.ex.hideEye) ? 'none' : '';
    }

    play() {
      if (this.playing) return;
      this.playing = true;
      this._last = performance.now();
      const tick = (now) => {
        if (!this.playing) return;
        const dt = Math.min(0.1, (now - this._last) / 1000);
        this._last = now;
        this.time += dt * this.speed;
        this.render();
        this._raf = requestAnimationFrame(tick);
      };
      this._raf = requestAnimationFrame(tick);
    }

    pause() { this.playing = false; if (this._raf) cancelAnimationFrame(this._raf); }

    /** jump to one moment in time (used for still thumbnails) */
    seek(t) { this.time = t; this.render(); }

    destroy() { this.pause(); this.svg.remove(); }
  }

  global.Figure = { L, solve, sample, lerpPose, timelineDuration, FigureView, dir, add };
})(window);
