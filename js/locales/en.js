/*
 * English UI text (the default and fallback language).
 * Exercise text in English lives in js/exercises.js, so `exercises` is empty here.
 *
 * Values are strings with {placeholders} or functions that receive the params object.
 */
(function (global) {
  'use strict';
  const LOCALES = (global.LOCALES = global.LOCALES || {});

  LOCALES.en = {
    languageName: 'English',
    dateLocale: 'en-US',

    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    weekdaysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    sessionTitles: { fullBody: 'Full body', upperBody: 'Upper body' },
    sides: { perLeg: 'each leg', perSide: 'each side', perArm: 'each arm', perLetter: 'each letter' },
    weekNotes: {
      pickleballMorning: 'Pickleball 9:00–11:00',
      pickleballEvening: 'Pickleball 19:00–21:00',
      football: 'Football 19:00–20:30',
      restDay: 'Full rest day',
    },

    ui: {
      appName: 'Home Workout',
      language: 'Language',
      switchLanguage: 'Switch language',

      // common
      back: 'Back',
      exit: 'Exit',
      history: 'History',
      settings: 'Settings',
      session: 'Session {key}',
      exerciseOf: 'Exercise {i}/{n}',
      setOf: 'Set {i}/{n}',
      lastTime: 'Last time: {values} {unit}',
      techniqueTips: 'Technique tips',
      unitReps: 'reps',
      unitSec: 'sec',

      // targets
      nearFailure: 'Near failure',
      targetSec: '{min} sec',
      targetSecRange: '{min}–{max} sec',
      targetReps: '{min} reps',
      targetRepsRange: '{min}–{max} reps',
      setsTimes: '{sets} sets × {target}',

      // home
      today: 'Today',
      todaySession: 'Today ({day}): <b>Session {key} – {title}</b>',
      todayOther: 'Today: <b>{note}</b>. Next session: <b>Session {next}</b>',
      noPlan: 'No plan',
      resumeBanner: 'You have an unfinished <b>Session {key}</b> (exercise {i}/{n}).',
      discard: 'Discard',
      resume: 'Resume',
      statExercises: 'exercises',
      statSets: 'sets',
      statMinutes: 'min',
      exerciseList: 'Exercises',
      warmUp: 'Warm up for 5 minutes first',
      startSession: 'Start Session {key}',
      confirmRestart: 'You have an unfinished Session {cur}. Start Session {next} from the beginning?',
      confirmDiscard: 'Discard the unfinished session? Logged sets will not be saved.',

      // detail
      watchVideoYouTube: 'Watch tutorials on YouTube',
      prevExercise: '‹ Previous',
      nextExercise: 'Next ›',
      speed: 'Speed',
      pause: 'Pause',

      // workout
      sessionProgress: 'Session {key} · {done}/{total} sets',
      watchVideo: 'Watch tutorials',
      finishSession: 'Finish session',
      skipExercise: 'Skip exercise ›',
      stopAndLog: 'Stop early & log',
      startHold: '▶ Start hold',
      doneSet: '✓ Done set {n}',
      progressSaved: 'Progress saved, you can resume later',
      confirmFinish: 'Finish the session and save the results?',
      decrease: 'Decrease',
      increase: 'Increase',
      repsDone: 'reps done',
      bothSides: 'Both sides, {n} sec each',
      secondsLeft: 'seconds left',
      secondsAdjustable: 'seconds (adjustable)',
      minus5: '−5 sec',
      plus5: '+5 sec',
      firstSide: 'First side',
      switchSides: 'Switch sides…',
      secondSide: 'Second side',

      // rest
      rest: 'Rest',
      restBetweenSets: 'Rest between sets',
      restLabel: 'rest',
      plus15: '+15 sec',
      skipRest: 'Skip rest',
      nextExerciseLabel: 'Next exercise',
      upNext: 'Up next',

      // done
      sessionSaved: 'Session saved',
      finished: 'Finished',
      sessionComplete: 'Session {key} complete',
      sessionEnded: 'Session ended',
      durationNote: 'Duration: {min} min. Remember to eat a proper meal after training.',
      noSetsLogged: 'No sets were logged.',
      backHome: 'Back to home',

      // history
      workoutHistory: 'Workout history',
      historySummary: '<b>Session {key}</b> · {min} min',
      deleteSession: 'Delete this session',
      noHistory: 'No saved sessions yet.<br>Finish a session and your results will show up here.',
      confirmDelete: 'Delete this session from history?',

      // settings
      restMain: 'Rest between sets (main exercises)',
      restCore: 'Rest between sets (core exercises)',
      seconds: 'seconds',
      defaultSpeed: 'Default animation speed',
      speedNormal: 'Normal',
      speedSlow: 'Slow (0.5×)',
      timerSound: 'Timer sound',
      vibration: 'Vibration (Android phones)',
      keepAwake: 'Keep the screen on during workouts',
      keepAwakeOk: 'Supported on this address.',
      keepAwakeNo: 'Browsers only allow this on localhost or https. When opening via a LAN IP, increase your phone\'s screen timeout instead.',
      data: 'Data',
      dataNote: 'History is stored in each device\'s browser (computer and phone keep separate copies).',
      exportBackup: 'Download backup',
      importBackup: 'Import backup',
      testSound: 'Test sound',
      imported: (p) => `Imported ${p.n} ${p.n === 1 ? 'session' : 'sessions'}`,
      invalidFile: 'Invalid file',

      // install
      installTitle: 'Install app',
      installApp: 'Install',
      installHint: 'Add Home Workout to your home screen so it opens like a normal app, even offline.',
      installDone: 'Installed: you are using the app version.',
      installIOS: 'In Safari, tap Share → Add to Home Screen.',
      installNeedsHttps: 'Installing needs HTTPS. Open the app from its Tailscale address (https://…ts.net) and install it from there.',
      installBrowserMenu: 'Open the browser menu and choose "Install app" or "Add to Home screen".',

      // reminders
      reminders: 'Reminders',
      remindersSub: 'Daily notifications, e.g. a snack or a smoothie',
      thisDevice: 'This device',
      loading: 'Loading…',
      pushNoApi: 'Reminders are not available on this address. Open the app from your home network or Tailscale.',
      pushNoServer: 'The server cannot send notifications (the pywebpush package is missing).',
      pushNeedsHttps: 'Notifications need HTTPS. Open the Tailscale address (https://…ts.net) to turn them on. You can still edit reminders here.',
      pushIosInstall: 'On iPhone: tap Share → Add to Home Screen, then open the app from the Home Screen to turn on notifications.',
      pushUnsupported: 'This browser does not support push notifications.',
      pushDenied: 'Notifications are blocked for this app. Allow them in your phone or browser settings, then come back.',
      pushOff: 'Notifications are off on this device.',
      pushOn: 'Notifications are on for this device.',
      turnOn: 'Turn on notifications',
      turnOff: 'Turn off',
      sendTest: 'Send test',
      testBody: 'Notifications are working.',
      testSent: 'Test notification sent',
      testFailed: 'Could not send the notification',
      notificationsOn: 'Notifications turned on',
      notificationsOff: 'Notifications turned off',
      enableFailed: 'Could not turn on notifications',
      yourReminders: 'Your reminders',
      noReminders: 'No reminders yet.<br>Add one, e.g. a snack at 10:00 or a smoothie at 16:00.',
      addReminder: '+ Add reminder',
      remindersNote: 'Reminders are kept on your home server and sent to every device with notifications turned on. Times use {tz}.',
      newReminder: 'New reminder',
      editReminder: 'Edit reminder',
      time: 'Time',
      reminderTitle: 'Title',
      titlePlaceholder: 'e.g. Snack time',
      message: 'Message (optional)',
      messagePlaceholder: 'e.g. Greek yogurt and a banana',
      repeat: 'Repeat',
      everyDay: 'Every day',
      weekdaysOnly: 'Weekdays',
      weekends: 'Weekends',
      enabled: 'On',
      save: 'Save',
      deleteReminder: 'Delete reminder',
      confirmDeleteReminder: 'Delete this reminder?',
      reminderSaved: 'Reminder saved',
      saveFailed: 'Could not save. Check the connection to the server.',
      needTime: 'Please pick a time',
      needTitle: 'Please enter a title',
      needDays: 'Pick at least one day',
    },

    exercises: {},
  };
})(window);
