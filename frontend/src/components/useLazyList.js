// useLazyList.js — Progressive batch rendering triggered by IntersectionObserver
import { useEffect, useRef, useState } from 'react';

export function useLazyList(items, { initialCount = 6, step = 6, resetKey = '' } = {}) {
  const sentinelRef = useRef(null);
  const [batchState, setBatchState] = useState({ key: resetKey, extra: 0 });

  const visibleCount = initialCount + (batchState.key === resetKey ? batchState.extra : 0);
  const visibleItems = items.slice(0, visibleCount);
  const hasMore = visibleCount < items.length;

  useEffect(() => {
    if (!hasMore || typeof IntersectionObserver === 'undefined') return;
    const el = sentinelRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setBatchState((prev) => ({
            key: resetKey,
            extra: (prev.key === resetKey ? prev.extra : 0) + step
          }));
        }
      },
      { rootMargin: '200px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, resetKey, step]);

  const loadMore = () => {
    setBatchState((prev) => ({
      key: resetKey,
      extra: (prev.key === resetKey ? prev.extra : 0) + step
    }));
  };

  return { visibleItems, hasMore, sentinelRef, loadMore };
}
