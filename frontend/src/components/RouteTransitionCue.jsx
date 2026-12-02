// RouteTransitionCue.jsx — Calm, stationary transition cue without horizontal darting
import { motion, useReducedMotion } from 'framer-motion';

export default function RouteTransitionCue({ fullHeight = false }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      className={`route-transition-cue${fullHeight ? ' route-transition-cue--full' : ''}`}
      role="status"
      aria-live="polite"
      aria-label="Loading view"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: prefersReducedMotion ? 0.05 : 0.08, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="route-transition-cue__inner">
        <div className="route-transition-cue__dots" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
      </div>
    </motion.div>
  );
}
