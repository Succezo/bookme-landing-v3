import { useEffect } from 'react';

/**
 * Microsoft Clarity Analytics Integration
 *
 * This component must be placed at the root of the React tree (inside main.jsx)
 * so that it loads on every page, route, and module automatically.
 *
 * Configuration:
 *   - VITE_CLARITY_PROJECT_ID  (environment variable)
 *   - Fallback: the placeholder below — replace with your actual Clarity Project ID
 *
 * Usage from any component/page:
 *   import { clarity } from '../utils/clarity';
 *   clarity('set', 'user_id', '12345');
 *   clarity('event', 'button_clicked', { label: 'Sign Up' });
 */

const CLARITY_PROJECT_ID = import.meta.env.VITE_CLARITY_PROJECT_ID || 'XXXXXXXXXX';

function injectClarityScript(projectId) {
  if (typeof window === 'undefined') return;
  if (window.clarity) return; // already loaded

  (function (c, l, a, r, i, t, y) {
    c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments) };
    t = l.createElement(r);
    t.async = 1;
    t.src = 'https://www.clarity.ms/tag/' + i;
    y = l.getElementsByTagName(r)[0];
    y.parentNode.insertBefore(t, y);
  })(window, document, 'clarity', 'script', projectId);
}

export default function MicrosoftClarity() {
  useEffect(() => {
    if (!CLARITY_PROJECT_ID || CLARITY_PROJECT_ID === 'XXXXXXXXXX') {
      console.warn('[Clarity] No valid Project ID configured. Set VITE_CLARITY_PROJECT_ID in your .env file.');
      return;
    }
    injectClarityScript(CLARITY_PROJECT_ID);
  }, []);

  return null;
}
