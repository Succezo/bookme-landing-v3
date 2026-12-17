/**
 * Accessibility (a11y) helpers for BookMe.
 *
 * Provides:
 * - useFocusTrap: traps focus inside modals
 * - useEscapeKey: closes modals on Escape
 * - skipLinkContent: generates skip-to-content link
 * - AriaLive: announces dynamic content to screen readers
 */

import { useEffect, useRef, useCallback } from 'react';

/**
 * useFocusTrap — traps keyboard focus within a container.
 * Use for modals, dialogs, dropdown menus.
 */
export function useFocusTrap(containerRef, active = true) {
  useEffect(() => {
    if (!active || !containerRef.current) return;
    const container = containerRef.current;

    function handleKeyDown(e) {
      if (e.key !== 'Tab') return;

      const focusable = container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [containerRef, active]);
}

/**
 * useEscapeKey — calls onEscape when Escape is pressed.
 */
export function useEscapeKey(onEscape, active = true) {
  const callback = useCallback(onEscape, [onEscape]);
  useEffect(() => {
    if (!active) return;
    function handleKeyDown(e) {
      if (e.key === 'Escape') callback();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [callback, active]);
}

/**
 * SkipToContent — renders a visually hidden but focusable
 * "Skip to main content" link for keyboard users.
 */
export function SkipToContent({ targetId = 'root', label = 'Skip to main content' }) {
  return (
    <a
      href={`#${targetId}`}
      className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:bg-brand-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg"
      style={{ position: 'absolute', left: '-9999px', top: 'auto', width: '1px', height: '1px', overflow: 'hidden' }}
      onFocus={(e) => { e.target.style.left = '16px'; e.target.style.top = '16px'; e.target.style.width = 'auto'; e.target.style.height = 'auto'; e.target.style.overflow = 'visible'; }}
      onBlur={(e) => { e.target.style.left = '-9999px'; e.target.style.width = '1px'; e.target.style.height = '1px'; e.target.style.overflow = 'hidden'; }}
    >
      {label}
    </a>
  );
}

/**
 * AriaLive — announces messages to screen readers.
 * Use for toasts, notifications, loading states.
 */
export function AriaLive({ message, politeness = 'polite', role = 'status' }) {
  return (
    <div role={role} aria-live={politeness} aria-atomic="true" className="sr-only">
      {message}
    </div>
  );
}

/**
 * useA11yLabel — ensures form inputs have accessible labels.
 * Returns an object with required ARIA props.
 */
export function useA11yLabel(label, error) {
  const id = label ? label.toLowerCase().replace(/\s+/g, '-') : undefined;
  return {
    'aria-label': label,
    'aria-describedby': error ? `${id}-error` : undefined,
    'aria-invalid': !!error,
    id,
    errorId: error ? `${id}-error` : undefined,
  };
}

export default {
  useFocusTrap,
  useEscapeKey,
  SkipToContent,
  AriaLive,
  useA11yLabel,
};
