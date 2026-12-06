/*
 * program.js — the 3-sessions-per-week training plan.
 * type: 'reps' (min–max reps) | 'amrap' (close to failure) | 'time' (min–max seconds)
 * side: translation key for a per-side note (see `sides` in js/locales/*.js);
 *       perSide: true → a timed hold done on both sides
 * part: 'main' | 'core' → decides the default rest time
 * title: translation key (see `sessionTitles` in js/locales/*.js)
 * weekday: 0 = Sunday … 6 = Saturday
 */
(function (global) {
  'use strict';
  const r = (ex, sets, min, max, side, part = 'main') => ({ ex, sets, type: 'reps', min, max, side, part });
  const amrap = (ex, sets, part = 'main') => ({ ex, sets, type: 'amrap', part });
  const t = (ex, sets, min, max, side, part = 'core', perSide = false) => ({ ex, sets, type: 'time', min, max, side, part, perSide });

  global.PROGRAM = {
    A: {
      key: 'A', weekday: 1, title: 'fullBody',
      items: [
        r('bulgarian', 3, 8, 15, 'perLeg'),
        r('pushup', 4, 8, 20),
        r('ytw', 3, 8, 10, 'perLetter'),
        r('pike', 3, 6, 12),
        r('reverse_crunch', 3, 12, 15, '', 'core'),
        r('deadbug', 3, 8, 10, 'perSide', 'core'),
        t('plank', 3, 45, 60, ''),
      ],
    },
    B: {
      key: 'B', weekday: 4, title: 'upperBody',
      items: [
        r('decline', 4, 8, 15),
        r('lat_pulldown', 4, 12, 15),
        r('dips', 3, 10, 15),
        r('pike', 3, 6, 12),
        r('snow_angel', 3, 10, 12),
        amrap('diamond', 2),
        r('crunch', 3, 12, 15, '', 'core'),
        r('bicycle', 3, 12, 12, 'perSide', 'core'),
        t('side_plank', 3, 30, 45, 'perSide', 'core', true),
      ],
    },
    C: {
      key: 'C', weekday: 6, title: 'fullBody',
      items: [
        r('hamstring_curl', 3, 8, 12),
        r('tempo_squat', 3, 12, 15),
        amrap('pushup', 3),
        r('lat_pulldown', 3, 12, 15),
        r('glute_bridge', 3, 12, 15, 'perLeg'),
        t('hollow', 3, 20, 40, ''),
        r('leg_raise', 3, 10, 15, '', 'core'),
        r('mountain', 3, 10, 10, 'perSide', 'core'),
      ],
    },
  };

  // What happens on the other days of the week (shown as "Today" on the home screen).
  // Values are translation keys (see `weekNotes` in js/locales/*.js).
  global.WEEK_NOTES = {
    0: 'pickleballMorning',
    2: 'pickleballEvening',
    3: 'football',
    5: 'restDay',
  };
})(window);
