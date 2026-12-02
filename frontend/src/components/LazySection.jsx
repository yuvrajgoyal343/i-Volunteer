// LazySection.jsx — Defers rendering below-the-fold sections until near viewport
import { useEffect, useRef, useState } from 'react';

export default function LazySection({
  children,
  minHeight = 160,
  rootMargin = '250px',
  fallback = null
}) {
  const containerRef = useRef(null);
  const [visible, setVisible] = useState(() => typeof IntersectionObserver === 'undefined');

  useEffect(() => {
    if (visible) return;
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  if (visible) {
    return children;
  }

  return (
    <div ref={containerRef} style={{ minHeight }}>
      {fallback}
    </div>
  );
}
