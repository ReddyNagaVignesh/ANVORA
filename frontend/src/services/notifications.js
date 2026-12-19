// Browser notifications for ANVORA: trip reminders and a test message.
// Everything here stays on this device. Reminders are checked when ANVORA is open in the browser;
// nothing is sent from our server, so they can't arrive while the site is closed.

const PREFS_KEY = 'atp-notify';
const SHOWN_KEY = 'atp-notify-shown';
const CHECKED_KEY = 'atp-notify-checked';
const CHECK_EVERY_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

export const REMINDERS = [
  { key: 'week', label: 'A week before', hint: 'Time to book tickets and stays.' },
  { key: 'dayBefore', label: 'The day before', hint: 'Pack, check the weather, check timings.' },
  { key: 'onDay', label: 'On the day', hint: 'Have a good trip.' },
];

const DEFAULT_PREFS = { tripReminders: true, week: true, dayBefore: true, onDay: true };

const read = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};

export const getPrefs = () => ({ ...DEFAULT_PREFS, ...read(PREFS_KEY, {}) });
export const setPrefs = (prefs) => {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  window.dispatchEvent(new Event('atp:notify-prefs'));
};

const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;

/**
 * 'granted' | 'denied' | 'default' (not asked yet) | 'ios-home-screen' (iPhone/iPad browser tab: Apple only
 * allows notifications for sites added to the Home Screen) | 'unsupported'.
 */
export function notificationState() {
  if (typeof window === 'undefined' || !('Notification' in window) || !window.isSecureContext) {
    return isIOS() && !isStandalone() ? 'ios-home-screen' : 'unsupported';
  }
  return Notification.permission;
}

/** Notifications are on when the browser allows them and trip reminders are switched on here. */
export const remindersOn = () => notificationState() === 'granted' && getPrefs().tripReminders;

async function registration() {
  if (!('serviceWorker' in navigator)) return null;
  try {
    await navigator.serviceWorker.register('/sw.js');
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
}

/** Asks the browser for permission. Call only from a tap, so the browser shows its prompt. */
export async function askPermission() {
  if (notificationState() !== 'default') return notificationState();
  const result = await Notification.requestPermission();
  if (result === 'granted') await registration();
  return result;
}

/** Shows a notification. Phones need the service worker; desktop browsers can also show one directly. */
export async function notify(title, { body, url = '/dashboard', tag } = {}) {
  if (notificationState() !== 'granted') return false;
  const options = { body, tag, icon: '/favicon.svg', badge: '/favicon.svg', data: { url } };
  const reg = await registration();
  if (reg?.showNotification) {
    await reg.showNotification(title, options);
    return true;
  }
  try {
    const n = new Notification(title, options);
    n.onclick = () => {
      window.focus();
      window.location.assign(url);
    };
    return true;
  } catch {
    return false;
  }
}

export const sendTest = () =>
  notify('Notifications are on', { body: 'ANVORA will remind you about your trips on this device.', url: '/dashboard?tab=profile&view=notifications', tag: 'anvora-test' });

const dayOf = (d) => {
  const [y, m, dd] = String(d).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, dd);
};

/** Which reminder is due for a trip today, if any: within a week, the day before, or the day it starts. */
export function dueReminder(trip, today = new Date(new Date().toDateString())) {
  const until = Math.round((dayOf(trip.startDate) - today) / DAY_MS);
  if (until === 0) return 'onDay';
  if (until === 1) return 'dayBefore';
  if (until >= 2 && until <= 7) return 'week';
  return null;
}

const MESSAGES = {
  week: (t, until) => [`${t.destinationName} in ${until} days`, `${t.title} starts soon. Book your tickets and stays if you haven't.`],
  dayBefore: (t) => [`${t.destinationName} tomorrow`, `${t.title} starts tomorrow. Time to pack and check the weather.`],
  onDay: (t) => [`Your ${t.destinationName} trip starts today`, `Have a good trip! Your day-by-day plan is ready.`],
};

/** Shows each due reminder once per trip and stage. Returns how many were shown. One check runs at a time. */
let running = null;
export function checkTripReminders(trips) {
  if (!running) running = showDue(trips).finally(() => { running = null; });
  return running;
}

async function showDue(trips) {
  if (!remindersOn() || !trips?.length) return 0;
  const prefs = getPrefs();
  const shown = read(SHOWN_KEY, []);
  const today = new Date(new Date().toDateString());
  let count = 0;
  for (const t of trips) {
    const stage = dueReminder(t, today);
    if (!stage || !prefs[stage]) continue;
    const id = `${t.id}:${t.startDate}:${stage}`;
    if (shown.includes(id)) continue;
    const until = Math.round((dayOf(t.startDate) - today) / DAY_MS);
    const [title, body] = MESSAGES[stage](t, until);
    if (await notify(title, { body, url: `/trips/${t.id}`, tag: `trip-${t.id}` })) {
      shown.push(id);
      count += 1;
    }
  }
  localStorage.setItem(SHOWN_KEY, JSON.stringify(shown.slice(-60)));
  localStorage.setItem(CHECKED_KEY, String(Date.now()));
  return count;
}

/** True when it's been a while since reminders were last checked on this device. */
export const checkDue = () => Date.now() - Number(localStorage.getItem(CHECKED_KEY) || 0) > CHECK_EVERY_MS;
