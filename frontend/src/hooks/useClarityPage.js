import { useEffect, useCallback } from 'react';
import { clarityEvent } from '../utils/clarity.js';

export function useClarityPage(pageName, extraProps = {}) {
  const fire = useCallback(() => {
    if (!pageName) return;
    try { clarityEvent('page_view', { page: pageName, ...extraProps }); }
    catch (_) { /* noop */ }
  }, [pageName, JSON.stringify(extraProps)]);

  useEffect(() => { fire(); }, [fire]);
}

export function useClarityAction(actionName) {
  return useCallback((properties = {}) => {
    try { clarityEvent(actionName, properties); } catch (_) { /* noop */ }
  }, [actionName]);
}
