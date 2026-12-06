/*
 * exercises.js — dữ liệu animation + hướng dẫn cho từng bài tập.
 * Quy ước toạ độ xem figure.js (sàn y = 0, trục y hướng lên, nhân vật quay mặt sang phải).
 */
(function (global) {
  'use strict';
  const { dir, add } = global.Figure;

  /* ---------- helper ---------- */
  // Thân thẳng từ cổ chân: trả về { hip, torso, shoulder }
  function line(ankle, ang) {
    const hip = add(ankle, dir(ang), 82);
    return { hip, torso: ang, shoulder: add(hip, dir(ang), 52) };
  }
  // Tư thế chống đẩy (tay thẳng hoặc gập tuỳ khoảng cách vai–tay)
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
  // Hông khi vai cố định trên sàn (nằm ngửa, nâng hông)
  function hipFromShoulder(shoulder, ang) {
    return add(shoulder, dir(ang), -52);
  }
  const armsFloor = { a1: { a: [180, 180] }, a2: { a: [182, 180] } };

  /* ---------- các bài ---------- */
  const EX = {};

  /* ===== Squat chậm (tempo pause squat) ===== */
  {
    const stand = { hip: [0, 85], torso: 90, a1: { a: [-94, -90] }, a2: { a: [-98, -92] },
      l1: { p: [3, 3], f: 0 }, l2: { p: [-2, 3], f: 0 } };
    const low = { hip: [-30, 46], torso: 58, a1: { a: [8, 6] }, a2: { a: [4, 2] },
      l1: { p: [3, 3], f: 0 }, l2: { p: [-2, 3], f: 0 } };
    EX.tempo_squat = {
      en: 'Tempo pause squat', vi: 'Squat chậm, dừng ở đáy',
      viewBox: [-110, -8, 220, 178],
      steps: [
        { pose: stand, move: 1.2, hold: 0.6, label: 'Đứng lên (1 giây)' },
        { pose: low, move: 4, hold: 2, label: 'Hạ chậm 4 giây', holdLabel: 'Dừng ở đáy 2 giây' },
      ],
      cues: ['Hạ chậm, đếm 4 giây', 'Dừng hẳn 2 giây ở đáy, không nảy', 'Đùi song song sàn, gót chân bám sàn', 'Lưng thẳng, ngực mở, gối cùng hướng mũi chân'],
    };
  }

  /* ===== Bulgarian split squat ===== */
  {
    const base = (hip, torso) => ({ hip, torso, a1: { a: [-96, -86] }, a2: { a: [-100, -90] },
      l1: { p: [25, 3], f: 0 }, l2: { p: [-66, 44], h: 'd', f: 195 } });
    EX.bulgarian = {
      en: 'Bulgarian split squat', vi: 'Squat một chân, chân sau gác ghế',
      viewBox: [-115, -8, 230, 178],
      props: [{ type: 'box', x: -100, w: 42, h: 40, label: 'Ghế' }],
      steps: [
        { pose: base([-6, 78], 86), move: 1.3, hold: 0.5, label: 'Đẩy lên bằng chân trước' },
        { pose: base([-14, 46], 80), move: 2, hold: 0.5, label: 'Hạ thẳng xuống', holdLabel: 'Gối sau gần chạm sàn' },
      ],
      cues: ['Chân trước cách ghế khoảng 2 bước', 'Hạ thẳng xuống, gối sau gần chạm sàn', 'Dồn lực vào gót chân trước khi đẩy lên', 'Làm hết số lần một chân rồi mới đổi chân'],
    };
  }

  /* ===== Hít đất ===== */
  {
    const ank = [-71, 13];
    EX.pushup = {
      en: 'Push-up', vi: 'Hít đất',
      viewBox: [-100, -8, 200, 95],
      steps: [
        { pose: pushPose(ank, 19.6, [55, 2]), move: 1.0, hold: 0.4, label: 'Đẩy lên' },
        { pose: pushPose(ank, 2, [55, 2]), move: 1.6, hold: 0.4, label: 'Hạ người xuống', holdLabel: 'Ngực gần chạm sàn' },
      ],
      cues: ['Tay rộng hơn vai một chút', 'Người thẳng một đường từ đầu tới gót, siết bụng và mông', 'Khuỷu tay chếch khoảng 45° so với thân, không bè ngang', 'Hạ đến khi ngực gần chạm sàn'],
    };
    EX.diamond = {
      en: 'Diamond push-up', vi: 'Hít đất kim cương',
      viewBox: [-100, -8, 200, 95],
      steps: [
        { pose: pushPose(ank, 19.6, [47, 2], { elbow: 160 }), move: 1.0, hold: 0.4, label: 'Đẩy lên' },
        { pose: pushPose(ank, 2, [47, 2], { elbow: 160 }), move: 1.6, hold: 0.4, label: 'Hạ người xuống', holdLabel: 'Ngực chạm sát mu bàn tay' },
      ],
      cues: ['Hai ngón cái và ngón trỏ chạm nhau thành hình kim cương, đặt dưới ngực', 'Khuỷu tay khép sát thân, hướng về phía chân', 'Tập trung vào bắp tay sau', 'Quá khó thì chống gối'],
    };
  }

  /* ===== Hít đất chân kê cao ===== */
  {
    const ank = [-78, 53];
    EX.decline = {
      en: 'Decline push-up', vi: 'Hít đất chân kê cao',
      viewBox: [-110, -8, 220, 95],
      props: [{ type: 'box', x: -104, w: 40, h: 40, label: 'Ghế' }],
      steps: [
        { pose: pushPose(ank, 2, [60, 2]), move: 1.0, hold: 0.4, label: 'Đẩy lên' },
        { pose: pushPose(ank, -14.5, [60, 2]), move: 1.6, hold: 0.4, label: 'Hạ người xuống', holdLabel: 'Ngực gần chạm sàn' },
      ],
      cues: ['Mũi chân đặt lên ghế hoặc mép giường', 'Người vẫn thẳng, không để võng hông', 'Kê càng cao càng khó, tập nhiều vào ngực trên và vai', 'Hạ chậm, đẩy dứt khoát'],
    };
  }

  /* ===== Pike push-up ===== */
  {
    const top = { hip: [-6.8, 87.8], torso: -45, a1: { p: [55, 2], h: 150 }, a2: { p: [51, 2], h: 150 },
      l1: { p: [-40, 13], f: -60 }, l2: { p: [-43, 13], f: -60 } };
    const low = { hip: [15, 70], torso: -60, a1: { p: [55, 2], h: 150 }, a2: { p: [51, 2], h: 150 },
      l1: { p: [-40, 13], f: -60 }, l2: { p: [-43, 13], f: -60 } };
    EX.pike = {
      en: 'Pike push-up', vi: 'Hít đất chổng mông (tập vai)',
      viewBox: [-100, -8, 200, 110],
      steps: [
        { pose: top, move: 1.1, hold: 0.4, label: 'Đẩy lên' },
        { pose: low, move: 1.6, hold: 0.3, label: 'Hạ đỉnh đầu về phía sàn', holdLabel: 'Đầu gần chạm sàn, trước hai tay' },
      ],
      cues: ['Chổng mông cao, người thành hình chữ V ngược', 'Đỉnh đầu hạ xuống trước hai bàn tay', 'Khuỷu tay hướng ra sau, không bè ngang', 'Đi chân gần tay hơn hoặc kê chân lên ghế để khó hơn'],
    };
  }

  /* ===== Plank cẳng tay ===== */
  {
    const plank = { body: { ankle: [-77.8, 13], ang: 7.7 }, hip: [3.5, 24], torso: 7.7, a1: { a: [-90, 0] }, a2: { a: [-92, 2] },
      l1: { p: [-77.8, 13], f: -90 }, l2: { p: [-80.8, 13], f: -90 } };
    const down = { hip: [7.8, 9.3], torso: 24.7, a1: { a: [-90, 0] }, a2: { a: [-92, 2] },
      l1: { p: [-74, 5], f: -170 }, l2: { p: [-77, 5], f: -170 } };
    EX.plank = {
      en: 'Forearm plank', vi: 'Plank (chống cẳng tay)',
      viewBox: [-100, -8, 200, 82],
      steps: [
        { pose: down, move: 1.2, hold: 0.8, label: 'Chống khuỷu tay dưới vai' },
        { pose: plank, move: 1.2, hold: 4, label: 'Nâng người lên', holdLabel: 'Giữ thẳng người, siết bụng và mông' },
      ],
      cues: ['Khuỷu tay ngay dưới vai', 'Đầu – lưng – gót thành một đường thẳng', 'Không võng hông, không chổng mông', 'Thở đều, đừng nín thở'],
    };
  }

  /* ===== Plank nghiêng ===== */
  {
    const up = { hip: [-5.5, 23.3], torso: 14.3, spread: 5, hipSpread: 3,
      a1: { a: [-90, 0] }, a2: { a: [95, 92] },
      l1: { p: [-85, 3], f: -80 }, l2: { p: [-84, 10], f: -80 } };
    const down = { hip: [-3, 8], torso: 30, spread: 5, hipSpread: 3,
      a1: { a: [-90, 0] }, a2: { a: [60, 40] },
      l1: { p: [-85, 3], f: -80 }, l2: { p: [-84, 10], f: -80 } };
    EX.side_plank = {
      en: 'Side plank', vi: 'Plank nghiêng',
      viewBox: [-105, -8, 210, 112], hideEye: true,
      steps: [
        { pose: down, move: 1.2, hold: 0.8, label: 'Nằm nghiêng, chống khuỷu tay' },
        { pose: up, move: 1.2, hold: 3.5, label: 'Nâng hông lên', holdLabel: 'Giữ người thẳng, không xệ hông' },
      ],
      cues: ['Khuỷu tay ngay dưới vai, hai chân chồng lên nhau', 'Nâng hông để người thành một đường thẳng', 'Giữ hết thời gian một bên rồi đổi bên', 'Khó quá thì chống gối dưới'],
    };
  }

  /* ===== Hollow body hold ===== */
  {
    const flat = { hip: [0, 6], torso: 0, head: 2, sup: true, a1: { a: [8, 4] }, a2: { a: [6, 3] },
      l1: { a: [180, 180] }, l2: { a: [181, 181] } };
    const hold = { hip: [0, 6], torso: 18, head: 28, sup: true, a1: { a: [26, 22] }, a2: { a: [24, 20] },
      l1: { a: [165, 165] }, l2: { a: [166, 166] } };
    EX.hollow = {
      en: 'Hollow body hold', vi: 'Giữ người hình thuyền',
      viewBox: [-100, -8, 220, 82],
      steps: [
        { pose: flat, move: 1.2, hold: 0.8, label: 'Nằm ngửa, tay duỗi qua đầu' },
        { pose: hold, move: 1.2, hold: 4, label: 'Nâng vai và chân lên', holdLabel: 'Giữ: lưng dưới ép sát sàn' },
      ],
      cues: ['Lưng dưới luôn ép sát sàn, đây là điểm quan trọng nhất', 'Nâng vai và chân khỏi sàn một chút', 'Khó quá thì co gối hoặc để tay dọc thân', 'Thở đều trong lúc giữ'],
    };
  }

  /* ===== Nằm nâng chân thẳng ===== */
  {
    const base = (legA) => ({ hip: [0, 6], torso: 0, head: 3, sup: true, ...armsFloor,
      l1: { a: [legA, legA] }, l2: { a: [legA + 1, legA + 1] } });
    EX.leg_raise = {
      en: 'Lying leg raise', vi: 'Nằm nâng chân thẳng',
      viewBox: [-100, -8, 200, 108],
      steps: [
        { pose: base(172), move: 2.5, hold: 0.5, label: 'Hạ chân chậm, không chạm sàn' },
        { pose: base(92), move: 1.5, hold: 0.4, label: 'Nâng chân lên thẳng đứng' },
      ],
      cues: ['Tay đặt dọc thân, lòng bàn tay úp xuống sàn', 'Chân thẳng, nâng lên đến khi vuông góc sàn', 'Hạ chậm, dừng khi gót cách sàn vài cm', 'Lưng dưới không được cong lên khỏi sàn'],
    };
  }

  /* ===== Gập bụng ngược ===== */
  {
    const start = { sh: [52, 6], torso: 0, head: 3, sup: true, ...armsFloor,
      l1: { a: [90, 180] }, l2: { a: [91, 181] } };
    const curl = { sh: [52, 6], torso: -14, head: 0, sup: true, ...armsFloor,
      l1: { a: [40, 165] }, l2: { a: [41, 166] } };
    EX.reverse_crunch = {
      en: 'Reverse crunch', vi: 'Gập bụng ngược',
      viewBox: [-100, -8, 200, 88],
      steps: [
        { pose: start, move: 1.8, hold: 0.4, label: 'Hạ hông chậm về sàn' },
        { pose: curl, move: 1.3, hold: 0.5, label: 'Cuộn hông lên, gối về ngực' },
      ],
      cues: ['Gối gập 90°, tay úp sàn dọc thân', 'Dùng bụng dưới cuộn hông khỏi sàn, không vung chân', 'Hạ chậm, kiểm soát', 'Vai và đầu nằm yên trên sàn'],
    };
  }

  /* ===== Gập bụng chậm ===== */
  {
    const mk = (t, head) => ({ hip: [0, 6], torso: t, head, sup: true,
      a1: { a: [t + 150, t + 10] }, a2: { a: [t + 148, t + 12] },
      l1: { p: [-40, 3], h: 'u', f: 180 }, l2: { p: [-43, 3], h: 'u', f: 180 } });
    EX.crunch = {
      en: 'Crunch (slow)', vi: 'Gập bụng chậm',
      viewBox: [-100, -8, 200, 82],
      steps: [
        { pose: mk(0, 2), move: 2, hold: 0.4, label: 'Hạ xuống chậm 2 giây' },
        { pose: mk(28, 40), move: 2, hold: 1, label: 'Cuộn vai lên chậm 2 giây', holdLabel: 'Giữ 1 giây, siết bụng' },
      ],
      cues: ['Gập gối, bàn chân đặt phẳng trên sàn', 'Cuộn vai lên, chỉ cần bả vai rời sàn', 'Không kéo cổ, cằm cách ngực một nắm tay', 'Lưng dưới luôn chạm sàn'],
    };
  }

  /* ===== Đạp xe trên không ===== */
  {
    const mk = (near) => {
      const tuck = { a: [62, 172] }, ext = { a: [168, 168] };
      return { hip: [0, 6], torso: 24, head: 38, sup: true,
        a1: { p: [64, 33], h: 70 }, a2: { p: [62, 34], h: 70 },
        l1: near ? tuck : ext, l2: near ? { a: [169, 169] } : { a: [63, 173] } };
    };
    EX.bicycle = {
      en: 'Bicycle crunch', vi: 'Đạp xe trên không',
      viewBox: [-100, -8, 200, 92],
      steps: [
        { pose: mk(true), move: 1.1, hold: 0.3, label: 'Gối này về, xoay vai bên kia', holdLabel: 'Khuỷu chạm về gối đối diện' },
        { pose: mk(false), move: 1.1, hold: 0.3, label: 'Đổi bên', holdLabel: 'Khuỷu chạm về gối đối diện' },
      ],
      cues: ['Tay để sau đầu, không kéo cổ', 'Xoay vai đưa khuỷu về phía gối đối diện', 'Chân kia duỗi thẳng, không chạm sàn', 'Làm chậm, xoay thật, đừng đạp nhanh'],
    };
  }

  /* ===== Dead bug ===== */
  {
    const start = { hip: [0, 6], torso: 0, head: 3, sup: true, a1: { a: [90, 90] }, a2: { a: [92, 92] },
      l1: { a: [90, 180] }, l2: { a: [92, 182] } };
    const sideA = { ...start, a1: { a: [10, 6] }, l2: { a: [172, 172] } };
    const sideB = { ...start, a2: { a: [10, 6] }, l1: { a: [172, 172] } };
    EX.deadbug = {
      en: 'Dead bug', vi: 'Bọ chết',
      viewBox: [-100, -8, 200, 88],
      steps: [
        { pose: start, move: 1.4, hold: 0.4, label: 'Thu về: tay hướng trần, gối 90°' },
        { pose: sideA, move: 1.6, hold: 0.4, label: 'Duỗi tay và chân đối diện' },
        { pose: start, move: 1.4, hold: 0.3, label: 'Thu về' },
        { pose: sideB, move: 1.6, hold: 0.4, label: 'Đổi bên' },
      ],
      cues: ['Tay hướng lên trần, gối gập 90° trên hông', 'Duỗi tay và chân ĐỐI DIỆN, chậm', 'Lưng dưới luôn ép sát sàn', 'Thở ra khi duỗi'],
    };
  }

  /* ===== Nâng hông một chân ===== */
  {
    const down = { sh: [52, 7], torso: 0, head: 2, sup: true, ...armsFloor,
      l1: { p: [-38, 3], h: 'u', f: 180 }, l2: { a: [140, 140] } };
    const up = { sh: [52, 8], torso: -30, head: -8, sup: true, ...armsFloor,
      l1: { p: [-38, 3], h: 'u', f: 180 }, l2: { a: [150, 150] } };
    EX.glute_bridge = {
      en: 'Single-leg glute bridge', vi: 'Nâng hông một chân',
      viewBox: [-100, -8, 200, 98],
      steps: [
        { pose: down, move: 1.4, hold: 0.4, label: 'Hạ hông chậm' },
        { pose: up, move: 1.2, hold: 1, label: 'Đẩy gót, nâng hông', holdLabel: 'Siết mông 1 giây' },
      ],
      cues: ['Một chân co, gót sát mông; chân kia duỗi thẳng', 'Đẩy bằng gót chân, nâng hông thành đường thẳng vai – gối', 'Siết mông ở điểm cao nhất', 'Hông không lệch sang một bên'],
    };
  }

  /* ===== Kéo gót trượt trên sàn ===== */
  {
    const ext = { sh: [52, 7], torso: -15, head: -3, sup: true, ...armsFloor,
      l1: { p: [-78, 4] }, l2: { p: [-81, 4] } };
    const curl = { sh: [52, 7], torso: -35, head: -12, sup: true, ...armsFloor,
      l1: { p: [-30, 4], h: 'u' }, l2: { p: [-33, 4], h: 'u' } };
    EX.hamstring_curl = {
      en: 'Sliding hamstring curl', vi: 'Kéo gót trượt trên sàn (đi tất)',
      viewBox: [-100, -8, 200, 85],
      attach: [{ joint: 'l1' }, { joint: 'l2' }],
      steps: [
        { pose: ext, move: 2, hold: 0.5, label: 'Đẩy gót ra chậm, hông vẫn nâng' },
        { pose: curl, move: 1.4, hold: 0.4, label: 'Kéo gót về sát mông' },
      ],
      cues: ['Đi tất, nằm ngửa trên sàn gạch trơn', 'Nâng hông lên trước, giữ suốt hiệp', 'Kéo gót về phía mông bằng đùi sau, rồi trượt ra chậm', 'Quá khó thì làm hai chân, dễ quá thì làm một chân'],
    };
  }

  /* ===== Dips trên ghế ===== */
  {
    const mk = (sh) => {
      const hip = add(sh, dir(92), -52);
      return { hip, torso: 92, a1: { p: [-30, 43], h: 'b' }, a2: { p: [-33, 43], h: 'b' },
        l1: { p: [42, 3], h: 'u', f: 0 }, l2: { p: [39, 3], h: 'u', f: 0 } };
    };
    EX.dips = {
      en: 'Bench dips / chair dips', vi: 'Dips trên ghế',
      viewBox: [-95, -8, 200, 150],
      props: [{ type: 'box', x: -64, w: 38, h: 42, label: 'Ghế' }],
      steps: [
        { pose: mk([-27, 97]), move: 1.1, hold: 0.4, label: 'Đẩy lên, duỗi tay' },
        { pose: mk([-24, 70]), move: 1.6, hold: 0.3, label: 'Hạ người xuống', holdLabel: 'Khuỷu tay gập khoảng 90°' },
      ],
      cues: ['Hai tay chống mép ghế, ngón tay hướng về phía trước', 'Lưng sát mép ghế, khuỷu tay hướng ra sau', 'Hạ đến khi khuỷu gập khoảng 90°, không sâu hơn nếu đau vai', 'Duỗi chân xa hơn để khó hơn'],
    };
  }

  /* ===== Góc nhìn từ trên xuống: các bài nằm sấp ===== */
  const topBase = { hip: [0, 88], torso: 90, spread: 12, hipSpread: 6,
    l1: { a: [-86, -88], f: -90 }, l2: { a: [-94, -92], f: -90 } };
  const topVB = [-115, -12, 230, 218];

  /* ===== Y-T-W ===== */
  {
    const Y = (lift) => ({ ...topBase, lift, a1: { a: [55, 55] }, a2: { a: [125, 125] } });
    const T = (lift) => ({ ...topBase, lift, a1: { a: [0, 0] }, a2: { a: [180, 180] } });
    const W = (lift) => ({ ...topBase, lift, a1: { a: [-35, 55] }, a2: { a: [215, 125] } });
    EX.ytw = {
      en: 'Prone Y-T-W raise', vi: 'Nằm sấp nâng tay chữ Y, T, W',
      view: 'top', viewBox: topVB, sameColor: true,
      steps: [
        { pose: Y(0), move: 1.0, hold: 0.5, label: 'Chữ Y: tay chéo lên trên' },
        { pose: Y(1), move: 0.6, hold: 1.5, label: 'Nâng tay khỏi sàn', holdLabel: 'Giữ, siết bả vai' },
        { pose: T(0), move: 0.9, hold: 0.3, label: 'Chữ T: dang tay ngang' },
        { pose: T(1), move: 0.6, hold: 1.5, label: 'Nâng tay khỏi sàn', holdLabel: 'Giữ, siết bả vai' },
        { pose: W(0), move: 0.9, hold: 0.3, label: 'Chữ W: kéo khuỷu về hông' },
        { pose: W(1), move: 0.6, hold: 1.5, label: 'Nâng tay khỏi sàn', holdLabel: 'Giữ, siết bả vai' },
      ],
      cues: ['Nằm sấp, trán chạm nhẹ sàn hoặc khăn', 'Ngón cái hướng lên trần khi làm Y và T', 'Nâng tay bằng cơ lưng trên, ép hai bả vai vào nhau', 'Không cần nâng cao, nâng chậm và giữ'],
      note: 'Nhìn từ trên xuống. Bóng mờ = tay đang nâng khỏi sàn.',
    };
  }

  /* ===== Reverse snow angel ===== */
  {
    const S = (a1, a2) => ({ ...topBase, lift: 1, a1: { a: a1 }, a2: { a: a2 } });
    EX.snow_angel = {
      en: 'Reverse snow angel', vi: 'Nằm sấp vẽ thiên thần ngược',
      view: 'top', viewBox: topVB, sameColor: true,
      steps: [
        { pose: S([-80, -80], [260, 260]), move: 1.3, hold: 0.4, label: 'Tay sát hông, nâng khỏi sàn' },
        { pose: S([0, 0], [180, 180]), move: 1.3, hold: 0, label: 'Vòng tay ra ngang' },
        { pose: S([78, 78], [102, 102]), move: 1.3, hold: 0.4, label: 'Vòng tay lên qua đầu' },
        { pose: S([0, 0], [180, 180]), move: 1.3, hold: 0, label: 'Vòng tay về' },
      ],
      cues: ['Nằm sấp, nâng nhẹ ngực và tay khỏi sàn', 'Vòng tay theo hình vòng cung từ hông lên qua đầu', 'Tay luôn nâng khỏi sàn suốt hiệp', 'Làm chậm, cảm nhận lưng trên làm việc'],
      note: 'Nhìn từ trên xuống. Bóng mờ = tay đang nâng khỏi sàn.',
    };
  }

  /* ===== Prone lat pulldown ===== */
  {
    const P = (a1, a2) => ({ ...topBase, lift: 1, a1: { a: a1 }, a2: { a: a2 } });
    EX.lat_pulldown = {
      en: 'Prone lat pulldown (superman pull)', vi: 'Nằm sấp kéo tay như kéo xà',
      view: 'top', viewBox: topVB, sameColor: true,
      steps: [
        { pose: P([78, 82], [102, 98]), move: 1.3, hold: 0.4, label: 'Tay duỗi qua đầu, nâng ngực nhẹ' },
        { pose: P([-40, 65], [220, 115]), move: 1.3, hold: 2, label: 'Kéo khuỷu tay về hông', holdLabel: 'Siết bả vai, giữ 2 giây' },
      ],
      cues: ['Nằm sấp, nâng ngực và tay khỏi sàn một chút', 'Kéo khuỷu tay xuống sát sườn như đang kéo xà', 'Ép hai bả vai vào nhau, giữ 2 giây', 'Muốn khó hơn: giữ lâu hơn (3–5 giây) và làm chậm hơn'],
      note: 'Nhìn từ trên xuống. Bóng mờ = tay đang nâng khỏi sàn.',
    };
  }

  /* ===== Leo núi chậm ===== */
  {
    const ank = [-71, 13];
    const plank = pushPose(ank, 19.6, [55, 2], { elbow: 180 });
    const driveA = { ...plank, l1: { p: [6, 16], h: -30, f: -100 } };
    const driveB = { ...plank, l2: { p: [3, 16], h: -30, f: -100 } };
    EX.mountain = {
      en: 'Slow mountain climber', vi: 'Leo núi chậm',
      viewBox: [-100, -8, 200, 95],
      steps: [
        { pose: plank, move: 0.9, hold: 0.3, label: 'Tư thế chống đẩy cao' },
        { pose: driveA, move: 0.9, hold: 0.4, label: 'Kéo gối về ngực' },
        { pose: plank, move: 0.9, hold: 0.2, label: 'Đưa chân về' },
        { pose: driveB, move: 0.9, hold: 0.4, label: 'Đổi chân' },
      ],
      cues: ['Tay thẳng dưới vai, người thẳng như chống đẩy', 'Kéo gối về sát ngực, chậm và có kiểm soát', 'Hông không nhấp nhô lên xuống', 'Đếm mỗi bên 1 lần'],
    };
  }

  // gắn id + link tìm video
  Object.keys(EX).forEach((id) => {
    EX[id].id = id;
    EX[id].video = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(EX[id].en.replace(/\(.*?\)/g, '').trim() + ' form');
  });

  global.EXERCISES = EX;
})(window);
