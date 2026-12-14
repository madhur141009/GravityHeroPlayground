import { useEffect, useRef, useState, type RefObject } from 'react';

/**
 * Toggles `true` while the referenced element is on (or near) screen.
 * Use it to pause rAF loops and timers that would otherwise keep running
 * after the visitor has scrolled past a card.
 */
export function useOnScreen<T extends HTMLElement>(
  targetRef: RefObject<T | null>,
  rootMargin = '72px 0px'
): boolean {
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const el = targetRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;

    const io = new IntersectionObserver(
      (entries) => setOnScreen(entries.some((e) => e.isIntersecting)),
      { rootMargin }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [targetRef, rootMargin]);

  return onScreen;
}

/** Fires once when the element scrolls into view. */
export function useInView<T extends HTMLElement>(rootMargin = '-12% 0px') {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin, threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView, rootMargin]);

  return [ref, inView] as const;
}
