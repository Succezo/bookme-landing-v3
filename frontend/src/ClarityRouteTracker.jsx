import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { clarity, clarityEvent, claritySet } from './utils/clarity.js';

/**
 * ClarityRouteTracker — fires a custom event on every route change.
 * Mount this once at the root of the React tree (next to <MicrosoftClarity />).
 *
 * Sends:
 *   clarity('set', 'route', pathname)   — readable in Clarity filters
 *   clarity('event', 'route_change', { path, search })  — appears as a custom timeline event
 *
 * Public landing pages (pathname === "/p/:slug" or bare slug) are tracked with
 *   event name "page_view" so they show up under a dedicated tag.
 */

const PUBLIC_PAGE_PATTERN = /^\/(p\/[a-z0-9_-]+|[a-z0-9][a-z0-9_-]*)$/i;

export default function ClarityRouteTracker() {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname || '/';
    const search = location.search || '';

    // Set a Clarity custom variable so recordings can be filtered by route.
    try {
      clarity('set', 'route', path);
      claritySet('last_path', path);
    } catch (_) { /* noop */ }

    // Fire a custom event per route change. We rate-limit to avoid spam in case
    // of very rapid navigation (e.g. wizard with programmatic redirects).
    const now = Date.now();
    const lastKey = '__clarity_last_route_event';
    const last = window[lastKey] || 0;
    if (now - last < 50) return;
    window[lastKey] = now;

    const isPublicPage = PUBLIC_PAGE_PATTERN.test(path);
    const eventName = isPublicPage ? 'page_view' : 'route_change';

    clarityEvent(eventName, { path, search });

    // For public landing pages, also fire an "landing_page_view" event so that
    // conversion funnels can be built on top.
    if (isPublicPage && path !== '/') {
      clarityEvent('landing_page_view', { slug: path.replace(/^\//, '') });
    }
  }, [location.pathname, location.search]);

  return null;
}
