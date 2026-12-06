/*
 * exercises.js — animation data and coaching text for every exercise.
 * Coordinate conventions: see figure.js (floor at y = 0, y points up, the figure faces right).
 *
 * Text here is English (the default). Other languages override alias / step labels / cues /
 * note / prop labels per exercise id in js/locales/<lang>.js.
 */
(function (global) {
  'use strict';
  const { dir, add } = global.Figure;

  /* ---------- helpers ---------- */
  // Straight body line from the ankle: returns { hip, torso, shoulder }
  function line(ankle, ang) {
    const hip = add(ankle, dir(ang), 82);
    return { hip, torso: ang, shoulder: add(hip, dir(ang), 52) };
  }
  // Push-up pose (arms straight or bent depending on the shoulder–hand distance)
  function pushPose(ankle, ang, hand, opts = {}) {
    const b = line(ankle, ang);
    const elbowHint = opts.elbow != null ? opts.elbow : 135;
    const f = opts.f != null ? opts.f : -90;
    return {
      body: { ankle, ang }, hip: b.hip, torso: ang, head: ang + (opts.headTilt || 0),
      a1: { p: hand, h: elbowHint }, a2: { p: [hand[0] - 4, hand[1]], h: elbowHint },
      l1: { p: ankle, f }, l2: { p: [ankle[0] - 3, ankle[1]], f },
    };
  }
  // Hip position when the shoulders stay on the floor (lying on the back, hips raised)
  function hipFromShoulder(shoulder, ang) {
    return add(shoulder, dir(ang), -52);
  }
  const armsFloor = { a1: { a: [180, 180] }, a2: { a: [182, 180] } };

  /* ---------- exercises ---------- */
  const EX = {};

  /* ===== Tempo pause squat ===== */
  {
    const stand = { hip: [0, 85], torso: 90, a1: { a: [-94, -90] }, a2: { a: [-98, -92] },
      l1: { p: [3, 3], f: 0 }, l2: { p: [-2, 3], f: 0 } };
    const low = { hip: [-30, 46], torso: 58, a1: { a: [8, 6] }, a2: { a: [4, 2] },
      l1: { p: [3, 3], f: 0 }, l2: { p: [-2, 3], f: 0 } };
    EX.tempo_squat = {
      name: 'Tempo pause squat', alias: 'Slow squat with a pause at the bottom',
      viewBox: [-110, -8, 220, 178],
      steps: [
        { pose: stand, move: 1.2, hold: 0.6, label: 'Stand up (1 sec)' },
        { pose: low, move: 4, hold: 2, label: 'Lower slowly for 4 sec', holdLabel: 'Pause at the bottom for 2 sec' },
      ],
      cues: ['Lower slowly, counting 4 seconds', 'Pause a full 2 seconds at the bottom, no bouncing', 'Thighs parallel to the floor, heels stay down', 'Back straight, chest up, knees track over the toes'],
    };
  }

  /* ===== Bulgarian split squat ===== */
  {
    const base = (hip, torso) => ({ hip, torso, a1: { a: [-96, -86] }, a2: { a: [-100, -90] },
      l1: { p: [25, 3], f: 0 }, l2: { p: [-66, 44], h: 'd', f: 195 } });
    EX.bulgarian = {
      name: 'Bulgarian split squat', alias: 'Single-leg squat, rear foot on a chair',
      viewBox: [-115, -8, 230, 178],
      props: [{ type: 'box', x: -100, w: 42, h: 40, label: 'Chair' }],
      steps: [
        { pose: base([-6, 78], 86), move: 1.3, hold: 0.5, label: 'Drive up through the front leg' },
        { pose: base([-14, 46], 80), move: 2, hold: 0.5, label: 'Lower straight down', holdLabel: 'Rear knee almost touches the floor' },
      ],
      cues: ['Front foot about 2 steps from the chair', 'Lower straight down until the rear knee nearly touches the floor', 'Push through the front heel to stand up', 'Finish all reps on one leg before switching'],
    };
  }

  /* ===== Push-ups ===== */
  {
    const ank = [-71, 13];
    EX.pushup = {
      name: 'Push-up', alias: 'Standard push-up',
      viewBox: [-100, -8, 200, 95],
      steps: [
        { pose: pushPose(ank, 19.6, [55, 2]), move: 1.0, hold: 0.4, label: 'Push up' },
        { pose: pushPose(ank, 2, [55, 2]), move: 1.6, hold: 0.4, label: 'Lower your body', holdLabel: 'Chest almost touches the floor' },
      ],
      cues: ['Hands slightly wider than the shoulders', 'Body in one straight line from head to heels; brace abs and glutes', 'Elbows at about 45° to the body, not flared out', 'Lower until the chest nearly touches the floor'],
    };
    EX.diamond = {
      name: 'Diamond push-up', alias: 'Close-grip push-up, hands in a diamond',
      viewBox: [-100, -8, 200, 95],
      steps: [
        { pose: pushPose(ank, 19.6, [47, 2], { elbow: 160 }), move: 1.0, hold: 0.4, label: 'Push up' },
        { pose: pushPose(ank, 2, [47, 2], { elbow: 160 }), move: 1.6, hold: 0.4, label: 'Lower your body', holdLabel: 'Chest close to the backs of the hands' },
      ],
      cues: ['Touch thumbs and index fingers to form a diamond under the chest', 'Keep the elbows tucked, pointing toward the feet', 'Focus on the triceps', 'Too hard? Drop to your knees'],
    };
  }

  /* ===== Decline push-up ===== */
  {
    const ank = [-78, 53];
    EX.decline = {
      name: 'Decline push-up', alias: 'Push-up with the feet elevated',
      viewBox: [-110, -8, 220, 95],
      props: [{ type: 'box', x: -104, w: 40, h: 40, label: 'Chair' }],
      steps: [
        { pose: pushPose(ank, 2, [60, 2]), move: 1.0, hold: 0.4, label: 'Push up' },
        { pose: pushPose(ank, -14.5, [60, 2]), move: 1.6, hold: 0.4, label: 'Lower your body', holdLabel: 'Chest almost touches the floor' },
      ],
      cues: ['Put your toes on a chair or the edge of the bed', 'Keep the body straight, don\'t let the hips sag', 'The higher the feet, the harder it gets: more upper chest and shoulders', 'Lower slowly, push up powerfully'],
    };
  }

  /* ===== Pike push-up ===== */
  {
    const top = { hip: [-6.8, 87.8], torso: -45, a1: { p: [55, 2], h: 150 }, a2: { p: [51, 2], h: 150 },
      l1: { p: [-40, 13], f: -60 }, l2: { p: [-43, 13], f: -60 } };
    const low = { hip: [15, 70], torso: -60, a1: { p: [55, 2], h: 150 }, a2: { p: [51, 2], h: 150 },
      l1: { p: [-40, 13], f: -60 }, l2: { p: [-43, 13], f: -60 } };
    EX.pike = {
      name: 'Pike push-up', alias: 'Hips-high push-up for the shoulders',
      viewBox: [-100, -8, 200, 110],
      steps: [
        { pose: top, move: 1.1, hold: 0.4, label: 'Push up' },
        { pose: low, move: 1.6, hold: 0.3, label: 'Lower the top of the head toward the floor', holdLabel: 'Head nearly touches the floor, in front of the hands' },
      ],
      cues: ['Hips high, body in an upside-down V', 'Lower the top of the head in front of the hands', 'Elbows point back, not flared out', 'Walk the feet closer or put them on a chair to make it harder'],
    };
  }

  /* ===== Forearm plank ===== */
  {
    const plank = { body: { ankle: [-77.8, 13], ang: 7.7 }, hip: [3.5, 24], torso: 7.7, a1: { a: [-90, 0] }, a2: { a: [-92, 2] },
      l1: { p: [-77.8, 13], f: -90 }, l2: { p: [-80.8, 13], f: -90 } };
    const down = { hip: [7.8, 9.3], torso: 24.7, a1: { a: [-90, 0] }, a2: { a: [-92, 2] },
      l1: { p: [-74, 5], f: -170 }, l2: { p: [-77, 5], f: -170 } };
    EX.plank = {
      name: 'Forearm plank', alias: 'Plank on the forearms',
      viewBox: [-100, -8, 200, 82],
      steps: [
        { pose: down, move: 1.2, hold: 0.8, label: 'Elbows under the shoulders' },
        { pose: plank, move: 1.2, hold: 4, label: 'Lift your body', holdLabel: 'Hold a straight line, brace abs and glutes' },
      ],
      cues: ['Elbows directly under the shoulders', 'Head, back and heels in one straight line', 'No sagging hips, no raised hips', 'Breathe steadily, don\'t hold your breath'],
    };
  }

  /* ===== Side plank ===== */
  {
    const up = { hip: [-5.5, 23.3], torso: 14.3, spread: 5, hipSpread: 3,
      a1: { a: [-90, 0] }, a2: { a: [95, 92] },
      l1: { p: [-85, 3], f: -80 }, l2: { p: [-84, 10], f: -80 } };
    const down = { hip: [-3, 8], torso: 30, spread: 5, hipSpread: 3,
      a1: { a: [-90, 0] }, a2: { a: [60, 40] },
      l1: { p: [-85, 3], f: -80 }, l2: { p: [-84, 10], f: -80 } };
    EX.side_plank = {
      name: 'Side plank', alias: 'Plank on one forearm',
      viewBox: [-105, -8, 210, 112], hideEye: true,
      steps: [
        { pose: down, move: 1.2, hold: 0.8, label: 'Lie on your side, prop up on the elbow' },
        { pose: up, move: 1.2, hold: 3.5, label: 'Lift the hips', holdLabel: 'Keep a straight line, don\'t let the hips drop' },
      ],
      cues: ['Elbow directly under the shoulder, feet stacked', 'Lift the hips so the body forms a straight line', 'Hold the full time on one side, then switch', 'Too hard? Rest on the bottom knee'],
    };
  }

  /* ===== Hollow body hold ===== */
  {
    const flat = { hip: [0, 6], torso: 0, head: 2, sup: true, a1: { a: [8, 4] }, a2: { a: [6, 3] },
      l1: { a: [180, 180] }, l2: { a: [181, 181] } };
    const hold = { hip: [0, 6], torso: 18, head: 28, sup: true, a1: { a: [26, 22] }, a2: { a: [24, 20] },
      l1: { a: [165, 165] }, l2: { a: [166, 166] } };
    EX.hollow = {
      name: 'Hollow body hold', alias: 'Boat-shaped hold on your back',
      viewBox: [-100, -8, 220, 82],
      steps: [
        { pose: flat, move: 1.2, hold: 0.8, label: 'Lie on your back, arms overhead' },
        { pose: hold, move: 1.2, hold: 4, label: 'Lift the shoulders and legs', holdLabel: 'Hold: lower back pressed into the floor' },
      ],
      cues: ['Keep the lower back pressed into the floor: this matters most', 'Lift the shoulders and legs slightly off the floor', 'Too hard? Bend the knees or keep the arms by your sides', 'Breathe steadily while holding'],
    };
  }

  /* ===== Lying leg raise ===== */
  {
    const base = (legA) => ({ hip: [0, 6], torso: 0, head: 3, sup: true, ...armsFloor,
      l1: { a: [legA, legA] }, l2: { a: [legA + 1, legA + 1] } });
    EX.leg_raise = {
      name: 'Lying leg raise', alias: 'Straight-leg raise on your back',
      viewBox: [-100, -8, 200, 108],
      steps: [
        { pose: base(172), move: 2.5, hold: 0.5, label: 'Lower the legs slowly, don\'t touch the floor' },
        { pose: base(92), move: 1.5, hold: 0.4, label: 'Raise the legs to vertical' },
      ],
      cues: ['Arms by your sides, palms down', 'Legs straight, raise until perpendicular to the floor', 'Lower slowly, stop when the heels are a few cm off the floor', 'Don\'t let the lower back arch off the floor'],
    };
  }

  /* ===== Reverse crunch ===== */
  {
    const start = { sh: [52, 6], torso: 0, head: 3, sup: true, ...armsFloor,
      l1: { a: [90, 180] }, l2: { a: [91, 181] } };
    const curl = { sh: [52, 6], torso: -14, head: 0, sup: true, ...armsFloor,
      l1: { a: [40, 165] }, l2: { a: [41, 166] } };
    EX.reverse_crunch = {
      name: 'Reverse crunch', alias: 'Curl the hips toward the chest',
      viewBox: [-100, -8, 200, 88],
      steps: [
        { pose: start, move: 1.8, hold: 0.4, label: 'Lower the hips slowly to the floor' },
        { pose: curl, move: 1.3, hold: 0.5, label: 'Curl the hips up, knees to chest' },
      ],
      cues: ['Knees bent 90°, palms down by your sides', 'Use the lower abs to curl the hips off the floor, don\'t swing the legs', 'Lower slowly, under control', 'Shoulders and head stay on the floor'],
    };
  }

  /* ===== Slow crunch ===== */
  {
    const mk = (t, head) => ({ hip: [0, 6], torso: t, head, sup: true,
      a1: { a: [t + 150, t + 10] }, a2: { a: [t + 148, t + 12] },
      l1: { p: [-40, 3], h: 'u', f: 180 }, l2: { p: [-43, 3], h: 'u', f: 180 } });
    EX.crunch = {
      name: 'Crunch (slow)', alias: 'Slow, controlled crunch',
      viewBox: [-100, -8, 200, 82],
      steps: [
        { pose: mk(0, 2), move: 2, hold: 0.4, label: 'Lower slowly for 2 sec' },
        { pose: mk(28, 40), move: 2, hold: 1, label: 'Curl the shoulders up for 2 sec', holdLabel: 'Hold 1 sec, squeeze the abs' },
      ],
      cues: ['Knees bent, feet flat on the floor', 'Curl the shoulders up until the shoulder blades just leave the floor', 'Don\'t pull on the neck; keep a fist\'s space between chin and chest', 'Lower back always on the floor'],
    };
  }

  /* ===== Bicycle crunch ===== */
  {
    const mk = (near) => {
      const tuck = { a: [62, 172] }, ext = { a: [168, 168] };
      return { hip: [0, 6], torso: 24, head: 38, sup: true,
        a1: { p: [64, 33], h: 70 }, a2: { p: [62, 34], h: 70 },
        l1: near ? tuck : ext, l2: near ? { a: [169, 169] } : { a: [63, 173] } };
    };
    EX.bicycle = {
      name: 'Bicycle crunch', alias: 'Alternating twisting crunch',
      viewBox: [-100, -8, 200, 92],
      steps: [
        { pose: mk(true), move: 1.1, hold: 0.3, label: 'Bring one knee in, rotate the opposite shoulder', holdLabel: 'Elbow toward the opposite knee' },
        { pose: mk(false), move: 1.1, hold: 0.3, label: 'Switch sides', holdLabel: 'Elbow toward the opposite knee' },
      ],
      cues: ['Hands behind the head, don\'t pull on the neck', 'Rotate the shoulder to bring the elbow toward the opposite knee', 'Keep the other leg straight and off the floor', 'Go slow and really rotate; don\'t pedal fast'],
    };
  }

  /* ===== Dead bug ===== */
  {
    const start = { hip: [0, 6], torso: 0, head: 3, sup: true, a1: { a: [90, 90] }, a2: { a: [92, 92] },
      l1: { a: [90, 180] }, l2: { a: [92, 182] } };
    const sideA = { ...start, a1: { a: [10, 6] }, l2: { a: [172, 172] } };
    const sideB = { ...start, a2: { a: [10, 6] }, l1: { a: [172, 172] } };
    EX.deadbug = {
      name: 'Dead bug', alias: 'Opposite arm and leg reach on your back',
      viewBox: [-100, -8, 200, 88],
      steps: [
        { pose: start, move: 1.4, hold: 0.4, label: 'Start: arms to the ceiling, knees at 90°' },
        { pose: sideA, move: 1.6, hold: 0.4, label: 'Extend the opposite arm and leg' },
        { pose: start, move: 1.4, hold: 0.3, label: 'Back to start' },
        { pose: sideB, move: 1.6, hold: 0.4, label: 'Switch sides' },
      ],
      cues: ['Arms toward the ceiling, knees bent 90° above the hips', 'Slowly extend the OPPOSITE arm and leg', 'Lower back always pressed into the floor', 'Breathe out as you extend'],
    };
  }

  /* ===== Single-leg glute bridge ===== */
  {
    const down = { sh: [52, 7], torso: 0, head: 2, sup: true, ...armsFloor,
      l1: { p: [-38, 3], h: 'u', f: 180 }, l2: { a: [140, 140] } };
    const up = { sh: [52, 8], torso: -30, head: -8, sup: true, ...armsFloor,
      l1: { p: [-38, 3], h: 'u', f: 180 }, l2: { a: [150, 150] } };
    EX.glute_bridge = {
      name: 'Single-leg glute bridge', alias: 'Hip lift on one leg',
      viewBox: [-100, -8, 200, 98],
      steps: [
        { pose: down, move: 1.4, hold: 0.4, label: 'Lower the hips slowly' },
        { pose: up, move: 1.2, hold: 1, label: 'Push through the heel, lift the hips', holdLabel: 'Squeeze the glutes for 1 sec' },
      ],
      cues: ['One knee bent with the heel near the glutes; the other leg straight', 'Push through the heel to lift the hips into a line from shoulders to knee', 'Squeeze the glutes at the top', 'Keep the hips level'],
    };
  }

  /* ===== Sliding hamstring curl ===== */
  {
    const ext = { sh: [52, 7], torso: -15, head: -3, sup: true, ...armsFloor,
      l1: { p: [-78, 4] }, l2: { p: [-81, 4] } };
    const curl = { sh: [52, 7], torso: -35, head: -12, sup: true, ...armsFloor,
      l1: { p: [-30, 4], h: 'u' }, l2: { p: [-33, 4], h: 'u' } };
    EX.hamstring_curl = {
      name: 'Sliding hamstring curl', alias: 'Heel slides on a smooth floor (wear socks)',
      viewBox: [-100, -8, 200, 85],
      attach: [{ joint: 'l1' }, { joint: 'l2' }],
      steps: [
        { pose: ext, move: 2, hold: 0.5, label: 'Slide the heels out slowly, hips stay up' },
        { pose: curl, move: 1.4, hold: 0.4, label: 'Pull the heels toward the glutes' },
      ],
      cues: ['Wear socks and lie on your back on a smooth floor', 'Lift the hips first and keep them up for the whole set', 'Pull the heels toward the glutes with the hamstrings, then slide out slowly', 'Too hard? Use both legs. Too easy? Use one leg'],
    };
  }

  /* ===== Chair dips ===== */
  {
    const mk = (sh) => {
      const hip = add(sh, dir(92), -52);
      return { hip, torso: 92, a1: { p: [-30, 43], h: 'b' }, a2: { p: [-33, 43], h: 'b' },
        l1: { p: [42, 3], h: 'u', f: 0 }, l2: { p: [39, 3], h: 'u', f: 0 } };
    };
    EX.dips = {
      name: 'Bench dips / chair dips', alias: 'Triceps dips on a chair',
      viewBox: [-95, -8, 200, 150],
      props: [{ type: 'box', x: -64, w: 38, h: 42, label: 'Chair' }],
      steps: [
        { pose: mk([-27, 97]), move: 1.1, hold: 0.4, label: 'Push up, straighten the arms' },
        { pose: mk([-24, 70]), move: 1.6, hold: 0.3, label: 'Lower your body', holdLabel: 'Elbows bent about 90°' },
      ],
      cues: ['Hands on the edge of the chair, fingers pointing forward', 'Back close to the chair, elbows pointing back', 'Lower until the elbows are at about 90°; no deeper if your shoulders hurt', 'Walk the feet farther out to make it harder'],
    };
  }

  /* ===== Top-down view: face-down exercises ===== */
  const topBase = { hip: [0, 88], torso: 90, spread: 12, hipSpread: 6,
    l1: { a: [-86, -88], f: -90 }, l2: { a: [-94, -92], f: -90 } };
  const topVB = [-115, -12, 230, 218];
  const TOP_NOTE = 'Top-down view. Faded shadow = arms lifted off the floor.';

  /* ===== Y-T-W ===== */
  {
    const Y = (lift) => ({ ...topBase, lift, a1: { a: [55, 55] }, a2: { a: [125, 125] } });
    const T = (lift) => ({ ...topBase, lift, a1: { a: [0, 0] }, a2: { a: [180, 180] } });
    const W = (lift) => ({ ...topBase, lift, a1: { a: [-35, 55] }, a2: { a: [215, 125] } });
    EX.ytw = {
      name: 'Prone Y-T-W raise', alias: 'Face down, raise the arms in Y, T and W shapes',
      view: 'top', viewBox: topVB, sameColor: true,
      steps: [
        { pose: Y(0), move: 1.0, hold: 0.5, label: 'Y: arms diagonally overhead' },
        { pose: Y(1), move: 0.6, hold: 1.5, label: 'Lift the arms off the floor', holdLabel: 'Hold, squeeze the shoulder blades' },
        { pose: T(0), move: 0.9, hold: 0.3, label: 'T: arms straight out to the sides' },
        { pose: T(1), move: 0.6, hold: 1.5, label: 'Lift the arms off the floor', holdLabel: 'Hold, squeeze the shoulder blades' },
        { pose: W(0), move: 0.9, hold: 0.3, label: 'W: pull the elbows toward the hips' },
        { pose: W(1), move: 0.6, hold: 1.5, label: 'Lift the arms off the floor', holdLabel: 'Hold, squeeze the shoulder blades' },
      ],
      cues: ['Lie face down, forehead resting lightly on the floor or a towel', 'Thumbs point to the ceiling for Y and T', 'Lift with the upper back, squeeze the shoulder blades together', 'No need to lift high: lift slowly and hold'],
      note: TOP_NOTE,
    };
  }

  /* ===== Reverse snow angel ===== */
  {
    const S = (a1, a2) => ({ ...topBase, lift: 1, a1: { a: a1 }, a2: { a: a2 } });
    EX.snow_angel = {
      name: 'Reverse snow angel', alias: 'Face-down arm sweeps from the hips to overhead',
      view: 'top', viewBox: topVB, sameColor: true,
      steps: [
        { pose: S([-80, -80], [260, 260]), move: 1.3, hold: 0.4, label: 'Arms by the hips, lifted off the floor' },
        { pose: S([0, 0], [180, 180]), move: 1.3, hold: 0, label: 'Sweep the arms out to the sides' },
        { pose: S([78, 78], [102, 102]), move: 1.3, hold: 0.4, label: 'Sweep the arms overhead' },
        { pose: S([0, 0], [180, 180]), move: 1.3, hold: 0, label: 'Sweep the arms back' },
      ],
      cues: ['Lie face down, lift the chest and arms slightly off the floor', 'Sweep the arms in an arc from the hips to overhead', 'Keep the arms off the floor for the whole set', 'Go slowly and feel the upper back working'],
      note: TOP_NOTE,
    };
  }

  /* ===== Prone lat pulldown ===== */
  {
    const P = (a1, a2) => ({ ...topBase, lift: 1, a1: { a: a1 }, a2: { a: a2 } });
    EX.lat_pulldown = {
      name: 'Prone lat pulldown (superman pull)', alias: 'Face-down pull, like a pull-up',
      view: 'top', viewBox: topVB, sameColor: true,
      steps: [
        { pose: P([78, 82], [102, 98]), move: 1.3, hold: 0.4, label: 'Arms overhead, chest slightly lifted' },
        { pose: P([-40, 65], [220, 115]), move: 1.3, hold: 2, label: 'Pull the elbows toward the hips', holdLabel: 'Squeeze the shoulder blades, hold 2 sec' },
      ],
      cues: ['Lie face down, lift the chest and arms slightly off the floor', 'Pull the elbows down to your sides as if doing a pull-up', 'Squeeze the shoulder blades together and hold for 2 seconds', 'To make it harder: hold longer (3–5 sec) and move slower'],
      note: TOP_NOTE,
    };
  }

  /* ===== Slow mountain climber ===== */
  {
    const ank = [-71, 13];
    const plank = pushPose(ank, 19.6, [55, 2], { elbow: 180 });
    const driveA = { ...plank, l1: { p: [6, 16], h: -30, f: -100 } };
    const driveB = { ...plank, l2: { p: [3, 16], h: -30, f: -100 } };
    EX.mountain = {
      name: 'Slow mountain climber', alias: 'Slow, controlled knee drives',
      viewBox: [-100, -8, 200, 95],
      steps: [
        { pose: plank, move: 0.9, hold: 0.3, label: 'High plank position' },
        { pose: driveA, move: 0.9, hold: 0.4, label: 'Drive the knee to the chest' },
        { pose: plank, move: 0.9, hold: 0.2, label: 'Bring the leg back' },
        { pose: driveB, move: 0.9, hold: 0.4, label: 'Switch legs' },
      ],
      cues: ['Hands under the shoulders, body straight like a push-up', 'Bring the knee close to the chest, slow and controlled', 'Keep the hips from bouncing', 'Each side counts as 1 rep'],
    };
  }

  // attach the id and a YouTube search link
  Object.keys(EX).forEach((id) => {
    EX[id].id = id;
    EX[id].video = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(EX[id].name.replace(/\(.*?\)/g, '').trim() + ' form');
  });

  global.EXERCISES = EX;
})(window);
