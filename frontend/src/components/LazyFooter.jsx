// LazyFooter.jsx — Code-split + viewport-deferred site footer
import { lazy, Suspense } from 'react';
import LazySection from './LazySection';

const Footer = lazy(() => import('./Footer'));

export default function LazyFooter() {
  return (
    <LazySection minHeight={260} rootMargin="300px">
      <Suspense fallback={<div style={{ minHeight: 260 }} aria-hidden="true" />}>
        <Footer />
      </Suspense>
    </LazySection>
  );
}
