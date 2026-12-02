// Header.jsx — Stationary site navigation with animated active indicator & progress bar
import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/useTheme';
import { normalizeRoutePath } from './routeLoaders';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/donate', label: 'Donate' },
  { to: '/volunteer', label: 'Volunteer' },
  { to: '/organisations', label: 'Organisations' },
  { to: '/about', label: 'About' }
];

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
}

export default function Header({ transitionPhase = 'idle' }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef(null);

  const currentPath = normalizeRoutePath(location.pathname);
  const isActive = (href) => currentPath === normalizeRoutePath(href);

  // Close menu on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to log out?')) {
      logout();
      navigate('/login');
    }
  };

  const progressAnimate = (() => {
    if (transitionPhase === 'exiting') return { scaleX: 0.45, opacity: 1 };
    if (transitionPhase === 'handoff') return { scaleX: 0.78, opacity: 1 };
    if (transitionPhase === 'entering') return { scaleX: 1, opacity: 0 };
    return { scaleX: 0, opacity: 0 };
  })();

  const progressTransition = (() => {
    if (prefersReducedMotion) {
      return { duration: transitionPhase === 'idle' ? 0 : 0.1 };
    }
    if (transitionPhase === 'exiting') return { duration: 0.16, ease: [0.4, 0, 0.2, 1] };
    if (transitionPhase === 'handoff') return { duration: 0.06, ease: 'linear' };
    if (transitionPhase === 'entering') {
      return {
        scaleX: { duration: 0.18, ease: [0.22, 1, 0.36, 1] },
        opacity: { duration: 0.16, delay: 0.16 }
      };
    }
    return { duration: 0 };
  })();

  const navIndicatorTransition = prefersReducedMotion
    ? { duration: 0.1 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] };

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link to="/" className="site-logo" onClick={() => setMenuOpen(false)}>
          <div className="logo-icon">iV</div>
          <span>iVolunteer</span>
        </Link>

        <button
          className={`menu-toggle${menuOpen ? ' open' : ''}`}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((o) => !o);
          }}
        >
          <span></span><span></span><span></span>
        </button>

        <nav className={`main-nav${menuOpen ? ' open' : ''}`} id="main-nav" ref={navRef}>
          <LayoutGroup id="header-primary-nav">
            {NAV_LINKS.map(({ to, label }) => {
              const active = isActive(to);
              return (
                <Link
                  key={to}
                  to={to}
                  className={`nav-link-item${active ? ' active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  {active && (
                    <motion.span
                      layoutId="header-nav-active-pill"
                      className="nav-active-pill"
                      transition={navIndicatorTransition}
                      aria-hidden="true"
                    >
                      <span className="nav-active-bar" />
                    </motion.span>
                  )}
                  <span className="nav-link-label">{label}</span>
                </Link>
              );
            })}
          </LayoutGroup>

          <div className="header-cta">
            {user ? (
              <div className="header-user-menu">
                <Link
                  to="/profile"
                  className={`header-profile-btn${isActive('/profile') ? ' active' : ''}`}
                  title="View Profile"
                  aria-current={isActive('/profile') ? 'page' : undefined}
                  onClick={() => setMenuOpen(false)}
                >
                  <div className="header-avatar initials-avatar">{getInitials(user.name)}</div>
                  <span className="header-username">{user.name}</span>
                  {user.isVolunteer && <span className="user-vol-pill" title="Active Volunteer">Vol</span>}
                </Link>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  title="Log Out"
                  onClick={handleLogout}
                >
                  <svg viewBox="0 0 24 24" width="16" height="16">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                  </svg>
                </button>
              </div>
            ) : (
              <Link to="/login" className="header-login-link" onClick={() => setMenuOpen(false)}>
                Sign In
              </Link>
            )}
            <div className="header-actions">
              <Link to="/donate" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                Donate Now
              </Link>
              <button
                type="button"
                className="header-theme-toggle"
                onClick={toggleTheme}
                title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
                aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              >
                {theme === 'dark' ? (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <circle cx="12" cy="12" r="4" />
                    <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M20.9 13A9 9 0 0 1 11 3.1 9 9 0 1 0 20.9 13Z" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </nav>
      </div>

      <motion.div
        className="route-progress-bar"
        initial={false}
        animate={progressAnimate}
        transition={progressTransition}
        aria-hidden="true"
      />
    </header>
  );
}
