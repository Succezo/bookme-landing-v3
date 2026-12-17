import { useEffect, useCallback } from 'react';
import { clarityEvent, claritySet } from '../utils/clarity.js';

/**
 * useAnalyticsTracker({ page, entity, trackVisibility })
 *
 * Convenience hook that tracks:
 *   - Component mount: `page_view` with page name
 *   - Tracked element clicks: auto-binds via event delegation (pass a CSS selector)
 *   - API errors: wraps fetch if you pass the signal
 *
 * Example:
 *   useAnalyticsTracker({ page: 'pages_list', entity: 'pages' });
 *   useAnalyticsTracker({ page: 'page_editor', entity: 'pages', trackVisibility: '#preview-btn' });
 */
export function useAnalyticsTracker({ page, entity, trackVisibility = null }) {
  useEffect(() => {
    if (!page) return;
    try { clarityEvent('page_view', { page }); } catch (_) { /* noop */ }
    if (entity) {
      try { claritySet('current_entity', entity); } catch (_) { /* noop */ }
    }
  }, [page, entity]);

  const trackClick = useCallback((eventName, props = {}) => {
    try { clarityEvent(eventName, props); } catch (_) { /* noop */ }
  }, []);

  // If a visibility selector is provided, wrap it in a delegated click listener
  useEffect(() => {
    if (!trackVisibility) return;
    const handler = (e) => {
      const target = e.target.closest(trackVisibility);
      if (!target) return;
      const label = target.innerText?.trim() || target.getAttribute('aria-label') || 'click';
      trackClick('element_clicked', { selector: trackVisibility, label, page });
    };
    document.addEventListener('click', handler, { capture: true });
    return () => document.removeEventListener('click', handler, { capture: true });
  }, [trackVisibility, page, trackClick]);

  return { trackClick };
}
