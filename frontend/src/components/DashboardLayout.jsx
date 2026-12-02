// DashboardLayout.jsx — Persistent stationary navbar + animated main dashboard stage
import { useState } from 'react';
import { useLocation, useOutlet } from 'react-router-dom';
import Header from './Header';
import PageTransition from './PageTransition';
import { normalizeRoutePath } from './routeLoaders';

export default function DashboardLayout() {
  const location = useLocation();
  const outlet = useOutlet();
  const [transitionPhase, setTransitionPhase] = useState('idle');
  const routeKey = normalizeRoutePath(location.pathname);

  return (
    <div className="dashboard-shell">
      <Header transitionPhase={transitionPhase} />
      <main className="dashboard-main">
        <PageTransition routeKey={routeKey} onPhaseChange={setTransitionPhase}>
          {outlet}
        </PageTransition>
      </main>
    </div>
  );
}
