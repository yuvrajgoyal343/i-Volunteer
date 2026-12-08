// AuthContext.jsx — Global authentication state using React useState (in-memory)
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useDispatch } from 'react-redux';
import api, { setToken as apiSetToken, clearToken as apiClearToken } from '../api';
import { clearDonations } from '../store/donationsSlice';
import AuthContext from './AuthContextValue';

function readStoredSession() {
  try {
    const local = localStorage.getItem('ivolunteer_token') || localStorage.getItem('iv_token');
    if (local) return { token: local, isPersistent: true };
    const session = sessionStorage.getItem('ivolunteer_token') || sessionStorage.getItem('iv_token');
    if (session) return { token: session, isPersistent: false };
    return { token: null, isPersistent: false };
  } catch {
    return { token: null, isPersistent: false };
  }
}

export function AuthProvider({ children }) {
  const dispatch = useDispatch();
  const [user, setUser]       = useState(null);
  const [token, setToken]     = useState(() => {
    const session = readStoredSession();
    if (session.token) {
      apiSetToken(session.token, session.isPersistent);
      return session.token;
    }
    return null;
  });
  const [loading, setLoading] = useState(() => Boolean(readStoredSession().token));
  const requestSeqRef = useRef(0);
  const activeTokenRef = useRef(token);

  // Fetch profile from API using current token/state
  const fetchProfile = useCallback(async () => {
    const activeToken = activeTokenRef.current;
    if (!activeToken) {
      setLoading(false);
      return;
    }

    const requestId = ++requestSeqRef.current;
    const session = readStoredSession();
    try {
      apiSetToken(activeToken, session.token === activeToken ? session.isPersistent : true);
      const res = await api.get('/profile');
      if (requestSeqRef.current !== requestId || activeTokenRef.current !== activeToken) {
        return;
      }
      setUser(res.data);
    } catch (error) {
      if (requestSeqRef.current !== requestId || activeTokenRef.current !== activeToken) {
        return;
      }
      if (error.response?.status === 401 || error.response?.status === 404) {
        requestSeqRef.current += 1;
        activeTokenRef.current = null;
        apiClearToken();
        dispatch(clearDonations());
        setToken(null);
        setUser(null);
      } else {
        console.error('Failed to load the authenticated profile.', error);
      }
    } finally {
      if (requestSeqRef.current === requestId) {
        setLoading(false);
      }
    }
  }, [dispatch]);

  // The async request owns loading and profile updates until it settles.
  useEffect(() => {
    activeTokenRef.current = token;
    // oxlint-disable-next-line react/set-state-in-effect
    fetchProfile();
  }, [fetchProfile, token]);

  // Called after successful login or register
  const login = useCallback((newToken, userData, remember = true) => {
    requestSeqRef.current += 1;
    activeTokenRef.current = newToken;
    apiSetToken(newToken, remember);
    dispatch(clearDonations());
    setToken(newToken);
    setUser(userData);
    setLoading(false);
  }, [dispatch]);

  const logout = useCallback(() => {
    requestSeqRef.current += 1;
    activeTokenRef.current = null;
    apiClearToken();
    dispatch(clearDonations());
    setToken(null);
    setUser(null);
    setLoading(false);
  }, [dispatch]);

  const refreshProfile = useCallback(() => fetchProfile(), [fetchProfile]);
  const value = useMemo(
    () => ({ user, token, loading, login, logout, refreshProfile }),
    [user, token, loading, login, logout, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
