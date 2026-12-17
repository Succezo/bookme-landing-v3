/**
 * Microsoft Clarity — Custom Event Helpers
 *
 * Usage anywhere in the app:
 *   import { clarity, clarityEvent, clarityIdentify } from '../utils/clarity';
 *   clarity('event', 'button_clicked', { label: 'Sign Up' });
 *   clarityIdentify('user@example.com', userId);
 *
 * Routing tracker is in ClarityRouteTracker.jsx — mounted at the root of the app.
 */

const getClarity = () => (typeof window !== 'undefined' ? window.clarity : undefined);

export const clarity = (...args) => {
  const fn = getClarity();
  if (typeof fn === 'function') {
    try { fn(...args); } catch (_) { /* noop */ }
  }
};

export const clarityIdentify = (userId, email) => {
  const fn = getClarity();
  if (typeof fn !== 'function') return;
  try {
    if (email) {
      fn('identify', String(userId), String(email));
    } else if (userId) {
      fn('identify', String(userId));
    }
  } catch (_) { /* noop */ }
};

export const clarityEvent = (eventName, properties) => {
  const fn = getClarity();
  if (typeof fn !== 'function') return;
  try {
    if (properties && typeof properties === 'object') {
      fn('event', eventName, properties);
    } else {
      fn('event', eventName);
    }
  } catch (_) { /* noop */ }
};

export const claritySet = (key, value) => {
  const fn = getClarity();
  if (typeof fn !== 'function') return;
  try { fn('set', key, value); } catch (_) { /* noop */ }
};

export const clarityConsent = () => clarity('consent');
export const clarityWithholdConsent = () => clarity('withhold_consent');
export const clarityUpgrade = (reason) => clarity('upgrade', reason);

export const clarityCookieConsent = {
  grant: () => clarityConsent(),
  deny: () => clarityWithholdConsent(),
  isGranted: () => {
    if (typeof localStorage === 'undefined') return false;
    return localStorage.getItem('clarity_consent') === 'granted';
  },
  persist: (state) => {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem('clarity_consent', state);
  },
};

export default {
  clarity,
  identify: clarityIdentify,
  event: clarityEvent,
  set: claritySet,
  consent: clarityConsent,
  withholdConsent: clarityWithholdConsent,
  upgrade: clarityUpgrade,
};
