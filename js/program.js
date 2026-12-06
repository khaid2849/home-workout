/*
 * program.js — lịch tập 3 buổi/tuần (khớp với bảng "Chi tiết").
 * type: 'reps' (min–max lần) | 'amrap' (gần kiệt sức) | 'time' (min–max giây)
 * side: ghi chú "mỗi chân / mỗi bên / mỗi tay / mỗi chữ"; perSide: true → bài giữ thời gian làm 2 bên
 * part: 'main' (bài chính) | 'core' (bụng) → quyết định thời gian nghỉ mặc định
 */
(function (global) {
  'use strict';
  const r = (ex, sets, min, max, side, part = 'main') => ({ ex, sets, type: 'reps', min, max, side, part });
  const amrap = (ex, sets, part = 'main') => ({ ex, sets, type: 'amrap', part });
  const t = (ex, sets, min, max, side, part = 'core', perSide = false) => ({ ex, sets, type: 'time', min, max, side, part, perSide });

  global.PROGRAM = {
    A: {
      key: 'A', weekday: 1, day: 'Thứ 2', title: 'Toàn thân',
      items: [
        r('bulgarian', 3, 8, 15, 'mỗi chân'),
        r('pushup', 4, 8, 20),
        r('ytw', 3, 8, 10, 'mỗi chữ'),
        r('pike', 3, 6, 12),
        r('reverse_crunch', 3, 12, 15, '', 'core'),
        r('deadbug', 3, 8, 10, 'mỗi bên', 'core'),
        t('plank', 3, 45, 60, ''),
      ],
    },
    B: {
      key: 'B', weekday: 4, day: 'Thứ 5', title: 'Thân trên',
      items: [
        r('decline', 4, 8, 15),
        r('lat_pulldown', 4, 12, 15),
        r('dips', 3, 10, 15),
        r('pike', 3, 6, 12),
        r('snow_angel', 3, 10, 12),
        amrap('diamond', 2),
        r('crunch', 3, 12, 15, '', 'core'),
        r('bicycle', 3, 12, 12, 'mỗi bên', 'core'),
        t('side_plank', 3, 30, 45, 'mỗi bên', 'core', true),
      ],
    },
    C: {
      key: 'C', weekday: 6, day: 'Thứ 7', title: 'Toàn thân',
      items: [
        r('hamstring_curl', 3, 8, 12),
        r('tempo_squat', 3, 12, 15),
        amrap('pushup', 3),
        r('lat_pulldown', 3, 12, 15),
        r('glute_bridge', 3, 12, 15, 'mỗi chân'),
        t('hollow', 3, 20, 40, ''),
        r('leg_raise', 3, 10, 15, '', 'core'),
        r('mountain', 3, 10, 10, 'mỗi bên', 'core'),
      ],
    },
  };

  // Lịch các ngày còn lại trong tuần (để hiển thị "Hôm nay")
  global.WEEK_NOTES = {
    0: 'Chủ nhật: Pickleball 9h–11h',
    2: 'Thứ 3: Pickleball 19h–21h',
    3: 'Thứ 4: Đá bóng 19h–20h30',
    5: 'Thứ 6: Nghỉ hoàn toàn',
  };
})(window);
