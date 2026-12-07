// ProfilePage.jsx — Real user profile from SQL backend, zero demo/hardcoded data
import { lazy, Suspense, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '../context';
import { loadDonations } from '../store/donationsSlice';
import api from '../api';
import LazyFooter from '../components/LazyFooter';
import PageLoader from '../components/PageLoader';

const EditProfileModal = lazy(() => import('../components/modals/EditProfileModal'));
const LogVolunteerHoursModal = lazy(() => import('../components/modals/LogVolunteerHoursModal'));
const EditVolunteerPrefsModal = lazy(() => import('../components/modals/EditVolunteerPrefsModal'));
const ProfileDonationsTab = lazy(() => import('../components/profile/ProfileDonationsTab'));
const ProfileVolunteerTab = lazy(() => import('../components/profile/ProfileVolunteerTab'));
const ProfileEditTab = lazy(() => import('../components/profile/ProfileEditTab'));

function getInitials(name) {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return name.substring(0, 2).toUpperCase();
}

export default function ProfilePage() {
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const dispatch = useDispatch();
  const donations = useSelector(state => state.donations.items);
  const donationsStatus = useSelector(state => state.donations.status);
  const donationsError = useSelector(state => state.donations.error);

  const [activeTab,       setActiveTab]       = useState('overview');
  const [donationFilter,  setDonationFilter]  = useState('all');

  // Edit profile modal & tab
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm]           = useState({
    name: '',
    phone: '',
    city: '',
    bio: '',
    isVolunteer: false,
    availability: ''
  });
  const [editLoading, setEditLoading]     = useState(false);
  const [editError, setEditError]         = useState('');
  const [editSuccess, setEditSuccess]     = useState('');

  // Volunteer deactivate loading
  const [deactivatingVol, setDeactivatingVol] = useState(false);

  // Volunteer Preferences Edit Modal state
  const [showVolPrefModal, setShowVolPrefModal] = useState(false);
  const [volPrefForm, setVolPrefForm] = useState({
    availability: '',
    interests: [],
    skills: ''
  });
  const [volPrefLoading, setVolPrefLoading] = useState(false);
  const [volPrefError, setVolPrefError] = useState('');

  const openEditVolPreferences = () => {
    setVolPrefForm({
      availability: volSub?.availability || '',
      interests: volSub?.interests || [],
      skills: (volSub?.skills || []).join(', ')
    });
    setVolPrefError('');
    setShowVolPrefModal(true);
  };

  const handleVolPrefSubmit = async (e) => {
    e.preventDefault();
    setVolPrefLoading(true);
    setVolPrefError('');
    try {
      const skillsArray = volPrefForm.skills
        ? volPrefForm.skills.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
        : (volSub?.skills || ['Community Outreach']);

      await api.put('/volunteer/profile', {
        availability: volPrefForm.availability,
        interests: volPrefForm.interests,
        skills: skillsArray.length ? skillsArray : ['Community Outreach']
      });

      await refreshProfile();
      setShowVolPrefModal(false);
    } catch (err) {
      setVolPrefError(err.response?.data?.error || 'Failed to update preferences.');
    } finally {
      setVolPrefLoading(false);
    }
  };


  // Log Hours Modal state
  const [showLogHoursModal, setShowLogHoursModal] = useState(false);
  const [logForm, setLogForm] = useState({
    driveTitle: '',
    hours: 3.5,
    location: 'Chandigarh Tricity',
    organizer: 'iVolunteer Social Welfare Network',
    notes: ''
  });
  const [logLoading, setLogLoading] = useState(false);
  const [logError, setLogError]     = useState('');

  const handleMarkUpcomingAttended = async (drive) => {
    try {
      await api.post('/volunteer/mark-attended', {
        driveId: drive.id,
        driveTitle: drive.title,
        hoursEstimate: drive.hours || 3.5,
        location: drive.location,
        organizer: drive.organizer || drive.organiser
      });
      await refreshProfile();
      alert('Drive attendance marked successfully!');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to mark drive attendance.');
    }
  };

  const handleLogHoursSubmit = async (e) => {
    e.preventDefault();
    if (!logForm.driveTitle.trim()) {
      setLogError('Please choose or enter a drive title.');
      return;
    }
    if (!logForm.hours || isNaN(Number(logForm.hours)) || Number(logForm.hours) <= 0) {
      setLogError('Please enter valid hours contributed (> 0).');
      return;
    }

    setLogLoading(true);
    setLogError('');
    try {
      await api.post('/volunteer/log-hours', {
        driveTitle: logForm.driveTitle.trim(),
        hours: Number(logForm.hours),
        location: logForm.location.trim() || 'Chandigarh Tricity',
        organizer: logForm.organizer.trim() || 'iVolunteer Social Welfare Network'
      });
      await refreshProfile();
      setShowLogHoursModal(false);
      setLogForm({ driveTitle: '', hours: 3.5, location: 'Chandigarh Tricity', organizer: 'iVolunteer Social Welfare Network', notes: '' });
    } catch (err) {
      setLogError(err.response?.data?.error || 'Failed to log volunteer hours.');
    } finally {
      setLogLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) {
      dispatch(loadDonations(user.id));
    }
  }, [dispatch, user?.id]);

  // Modal accessibility: Escape key and scroll lock
  useEffect(() => {
    const isModalOpen = showEditModal || showLogHoursModal || showVolPrefModal;
    if (!isModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setShowEditModal(false);
        setShowLogHoursModal(false);
        setShowVolPrefModal(false);
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showEditModal, showLogHoursModal, showVolPrefModal]);

  /* ── Open edit modal ── */
  const openEdit = () => {
    setEditForm({
      name: user.name || '',
      phone: user.phone || '',
      city: user.city || '',
      bio: user.bio || '',
      isVolunteer: !!user.isVolunteer,
      availability: user.volunteerSubProfile?.availability || 'weekends'
    });
    setEditError('');
    setEditSuccess('');
    setShowEditModal(true);
  };

  /* ── Open edit tab ── */
  const openEditTab = () => {
    setEditForm({
      name: user.name || '',
      phone: user.phone || '',
      city: user.city || '',
      bio: user.bio || '',
      isVolunteer: !!user.isVolunteer,
      availability: user.volunteerSubProfile?.availability || 'weekends'
    });
    setEditError('');
    setEditSuccess('');
    setActiveTab('edit');
  };

  /* ── Save profile edit ── */
  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editForm.name.trim()) { setEditError('Name is required.'); return; }
    if (
      user?.isVolunteer &&
      !editForm.isVolunteer &&
      !window.confirm('Are you sure you want to leave the volunteer program? You can re-activate anytime.')
    ) {
      return;
    }
    setEditLoading(true);
    setEditError('');
    try {
      await api.put('/profile', editForm);
      await refreshProfile();
      setEditSuccess('Profile updated successfully!');
      setTimeout(() => {
        setShowEditModal(false);
        if (activeTab === 'edit') {
          setActiveTab('overview');
        }
      }, 900);
    } catch (err) {
      setEditError(err.response?.data?.error || 'Update failed. Please try again.');
    } finally {
      setEditLoading(false);
    }
  };


  /* ── Deactivate volunteer subprofile ── */
  const deactivateVolunteer = async () => {
    if (!window.confirm('Are you sure you want to leave the volunteer program? You can re-activate anytime.')) {
      return;
    }
    setDeactivatingVol(true);
    try {
      await api.post('/volunteer/deactivate');
      await refreshProfile();
    } catch (err) {
      alert(err.response?.data?.error || 'Could not update volunteer status.');
    } finally {
      setDeactivatingVol(false);
    }
  };

  /* ── Derived stats ── */
  const totalDonations  = donations?.length || 0;
  const deliveredItems  = (donations || []).filter(d => d.status === 'delivered').length;
  const volSub          = user?.volunteerSubProfile;
  const volHours        = volSub?.hoursContributed ?? 0;
  const volDrives       = volSub?.drivesAttended   ?? 0;

  if (!user) return null;

  return (
    <>
      {/* Profile Hero */}
      <section className="page-header profile-header-bg">
        <div className="container">
          <div className="profile-hero-card" id="profile-hero-card">
            <div className="profile-hero-layout">
              <div className="profile-avatar-wrap">
                <div className="profile-avatar-lg initials-avatar">{getInitials(user.name)}</div>
              </div>
              <div className="profile-hero-details">
                <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                  <h1 style={{ margin: 0, color: 'var(--color-white)', fontSize: 'var(--font-size-2xl)' }}>{user.name}</h1>
                  {user.isVolunteer && (
                    <span className="hero-vol-badge">
                      <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
                      Active Volunteer
                    </span>
                  )}
                </div>
                <p style={{ color: 'rgba(255,255,255,0.85)', marginTop: 4, marginBottom: 'var(--space-3)' }}>
                  {user.email}{user.city ? ` • ${user.city}` : ''}
                </p>
                <div className="hero-meta-row">
                  <span>
                    <svg viewBox="0 0 24 24" width="14" height="14"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    Member since {user.joinedDate}
                  </span>
                </div>
              </div>

              {/* Profile Actions */}
              <div className="profile-hero-actions">
                <button
                  type="button"
                  className="btn btn-edit-profile"
                  onClick={openEdit}
                  title="Edit Profile"
                >
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                  </svg>
                  Edit Profile
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Profile Content */}
      <section className="page-content">
        <div className="container">

          {/* Tabs */}
          <div className="profile-tabs-bar" role="tablist">
            <button className={`profile-tab-btn${activeTab === 'overview' ? ' active' : ''}`} onClick={() => setActiveTab('overview')}>
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
              Overview &amp; Info
            </button>
            <button className={`profile-tab-btn${activeTab === 'donations' ? ' active' : ''}`} onClick={() => setActiveTab('donations')}>
              <svg viewBox="0 0 24 24" width="18" height="18"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/></svg>
              Donation History <span className="tab-badge">{totalDonations}</span>
            </button>
            <button className={`profile-tab-btn${activeTab === 'volunteer' ? ' active' : ''}`} onClick={() => setActiveTab('volunteer')}>
              <svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>
              Volunteer Subprofile <span className={`tab-badge${user.isVolunteer ? ' badge-vol' : ''}`}>{user.isVolunteer ? 'Active' : 'Off'}</span>
            </button>
            <button className={`profile-tab-btn${activeTab === 'edit' ? ' active' : ''}`} onClick={openEditTab}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
              Edit Profile
            </button>
          </div>

          {/* ─── TAB: OVERVIEW ─── */}
          {activeTab === 'overview' && (
            <div className="profile-tab-content active">
              <div className="profile-grid">
                {/* Personal Info */}
                <div className="card">
                  <div className="card-body">
                    <h3 style={{ marginBottom: 'var(--space-4)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span>Personal Information</span>
                      <button type="button" className="btn btn-outline btn-sm" onClick={openEdit} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                        Edit Profile
                      </button>
                    </h3>
                    <div className="profile-info-list">
                      {[
                        ['Full Name',        user.name        || '—'],
                        ['Email Address',    user.email       || '—'],
                        ['Phone Number',     user.phone       || '—'],
                        ['City / Location',  user.city        || '—'],
                        ['Volunteer Status', user.isVolunteer ? `Active Volunteer${volSub ? ` (${volSub.volunteerId})` : ''}` : 'Standard Member'],
                        ['Bio',              user.bio         || 'No bio added yet.'],
                      ].map(([label, val]) => (
                        <div className="info-row" key={label}>
                          <span className="info-label">{label}</span>
                          <span className="info-val">{val}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Impact Summary */}
                <div className="card">
                  <div className="card-body">
                    <h3 style={{ marginBottom: 'var(--space-4)' }}>Your Contribution Impact</h3>
                    <div className="profile-impact-grid">
                      <div className="impact-mini-card"><div className="impact-val">{totalDonations}</div><div className="impact-lbl">Total Donations</div></div>
                      <div className="impact-mini-card"><div className="impact-val">{deliveredItems}</div><div className="impact-lbl">Delivered Items</div></div>
                      <div className="impact-mini-card"><div className="impact-val">{volHours} hrs</div><div className="impact-lbl">Volunteered Hours</div></div>
                      <div className="impact-mini-card"><div className="impact-val">{volDrives}</div><div className="impact-lbl">Drives Attended</div></div>
                    </div>
                    <div className="cta-box-mini">
                      <p><strong>Want to make a new donation?</strong> Pick up requested food, clothing, books, or medicines.</p>
                      <Link to="/donate" className="btn btn-primary btn-sm" style={{ marginTop: 'var(--space-2)', display: 'inline-block' }}>Make a Donation</Link>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* ─── TAB: DONATIONS ─── */}
          {activeTab === 'donations' && (
            <Suspense fallback={<PageLoader compact label="Loading donation history…" />}>
              <ProfileDonationsTab
                user={user}
                donations={donations}
                donationsStatus={donationsStatus}
                donationsError={donationsError}
                donationFilter={donationFilter}
                setDonationFilter={setDonationFilter}
                onRetry={() => dispatch(loadDonations(user.id))}
              />
            </Suspense>
          )}

          {/* ─── TAB: VOLUNTEER ─── */}
          {activeTab === 'volunteer' && (
            <Suspense fallback={<PageLoader compact label="Loading volunteer profile…" />}>
              <ProfileVolunteerTab
                user={user}
                isVolunteer={user.isVolunteer}
                volSub={volSub}
                deactivatingVol={deactivatingVol}
                onNavigateVolunteer={() => navigate('/volunteer')}
                onDeactivateVolunteer={deactivateVolunteer}
                onOpenEditPrefs={openEditVolPreferences}
                onOpenLogHours={() => { setLogError(''); setShowLogHoursModal(true); }}
                onMarkAttended={handleMarkUpcomingAttended}
              />
            </Suspense>
          )}

          {/* ─── TAB: EDIT PROFILE ─── */}
          {activeTab === 'edit' && (
            <Suspense fallback={<PageLoader compact label="Loading profile editor…" />}>
              <ProfileEditTab
                userEmail={user.email}
                editForm={editForm}
                setEditForm={setEditForm}
                editError={editError}
                editSuccess={editSuccess}
                editLoading={editLoading}
                onSubmit={handleEditSubmit}
                onCancel={() => setActiveTab('overview')}
              />
            </Suspense>
          )}

        </div>
      </section>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <Suspense fallback={null}>
          <EditProfileModal
            userEmail={user.email}
            editForm={editForm}
            setEditForm={setEditForm}
            editError={editError}
            editSuccess={editSuccess}
            editLoading={editLoading}
            onSubmit={handleEditSubmit}
            onClose={() => setShowEditModal(false)}
            onNavigateVolunteer={() => navigate('/volunteer')}
          />
        </Suspense>
      )}

      {/* ─── Log Volunteer Hours Modal ─── */}
      {showLogHoursModal && (
        <Suspense fallback={null}>
          <LogVolunteerHoursModal
            volSub={volSub}
            logForm={logForm}
            setLogForm={setLogForm}
            logError={logError}
            logLoading={logLoading}
            onSubmit={handleLogHoursSubmit}
            onClose={() => setShowLogHoursModal(false)}
          />
        </Suspense>
      )}

      {/* ─── Edit Volunteer Preferences Modal ─── */}
      {showVolPrefModal && (
        <Suspense fallback={null}>
          <EditVolunteerPrefsModal
            volPrefForm={volPrefForm}
            setVolPrefForm={setVolPrefForm}
            volPrefError={volPrefError}
            volPrefLoading={volPrefLoading}
            onSubmit={handleVolPrefSubmit}
            onClose={() => setShowVolPrefModal(false)}
          />
        </Suspense>
      )}

      <LazyFooter />
    </>
  );
}
