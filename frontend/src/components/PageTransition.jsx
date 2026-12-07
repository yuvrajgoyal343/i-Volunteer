// PageTransition.jsx — Reusable smooth page transition controller (<1s, zero layout jump)
import { Suspense, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import RouteTransitionCue from './RouteTransitionCue';
import { preloadRoute } from './routeLoaders';

const TIMINGS = {
  normal: { exit: 160, handoff: 60, enter: 360 },
  reduced: { exit: 60, handoff: 0, enter: 110 }
};

const EXIT_EASE = [0.4, 0, 1, 1];
const ENTER_EASE = [0.22, 1, 0.36, 1];

export default function PageTransition({
  routeKey,
  children,
  onPhaseChange,
  fullHeight = false
}) {
  const prefersReducedMotion = useReducedMotion();
  const timings = prefersReducedMotion ? TIMINGS.reduced : TIMINGS.normal;

  const [displayed, setDisplayed] = useState(() => ({
    key: routeKey,
    node: children
  }));
  const [phase, setPhase] = useState('idle');

  const phaseRef = useRef('idle');
  const pendingRef = useRef({ key: routeKey, node: children });
  const latestSameNodeRef = useRef(children);
  const timerRef = useRef(null);

  useEffect(() => {
    onPhaseChange?.(phase);
  }, [phase, onPhaseChange]);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    pendingRef.current = { key: routeKey, node: children };

    if (routeKey === displayed.key && (phaseRef.current === 'idle' || phaseRef.current === 'entering')) {
      latestSameNodeRef.current = children;
      return;
    }

    if (routeKey === displayed.key) {
      return;
    }

    preloadRoute(routeKey);

    if (phaseRef.current === 'exiting' || phaseRef.current === 'handoff') {
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    setDisplayed((prev) => ({ key: prev.key, node: latestSameNodeRef.current }));
    phaseRef.current = 'exiting';
    setPhase('exiting');

    const startEntrance = () => {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      } catch {
        window.scrollTo(0, 0);
      }

      const nextTarget = pendingRef.current;
      latestSameNodeRef.current = nextTarget.node;
      setDisplayed(nextTarget);
      phaseRef.current = 'entering';
      setPhase('entering');

      timerRef.current = setTimeout(() => {
        phaseRef.current = 'idle';
        setPhase('idle');
      }, timings.enter);
    };

    timerRef.current = setTimeout(() => {
      if (timings.handoff > 0) {
        phaseRef.current = 'handoff';
        setPhase('handoff');
        timerRef.current = setTimeout(startEntrance, timings.handoff);
      } else {
        startEntrance();
      }
    }, timings.exit);
  }, [routeKey, children, displayed.key, timings.exit, timings.handoff, timings.enter]);

  const isSameRoute = routeKey === displayed.key;
  const activeNode =
    isSameRoute && (phase === 'idle' || phase === 'entering') ? children : displayed.node;

  const enterOffset = prefersReducedMotion ? 0 : 8;
  const exitOffset = prefersReducedMotion ? 0 : -6;

  return (
    <div className={`page-transition-stage${fullHeight ? ' page-transition-stage--full' : ''}`}>
      {phase === 'handoff' ? (
        <RouteTransitionCue fullHeight={fullHeight} />
      ) : (
        <motion.div
          key={displayed.key}
          className="page-transition-view"
          style={phase === 'idle' ? { transform: 'none' } : undefined}
          initial={
            phase === 'entering'
              ? { opacity: 0, y: enterOffset }
              : { opacity: 1, y: 0 }
          }
          animate={
            phase === 'exiting'
              ? { opacity: 0, y: exitOffset }
              : { opacity: 1, y: 0 }
          }
          transition={
            phase === 'exiting'
              ? { duration: timings.exit / 1000, ease: EXIT_EASE }
              : { duration: timings.enter / 1000, ease: ENTER_EASE }
          }
        >
          <Suspense fallback={<RouteTransitionCue fullHeight={fullHeight} />}>
            {activeNode}
          </Suspense>
        </motion.div>
      )}
    </div>
  );
}
