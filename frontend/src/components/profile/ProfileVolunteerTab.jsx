// ProfileVolunteerTab.jsx — Lazy-loaded Volunteer Subprofile tab with printable certificates
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { activityTypeLabels } from '../../appData';

const VolunteerCertificateModal = lazy(() => import('../modals/VolunteerCertificateModal'));

export default function ProfileVolunteerTab({
  user,
  isVolunteer,
  volSub,
  deactivatingVol,
  onNavigateVolunteer,
  onDeactivateVolunteer,
  onOpenEditPrefs,
  onOpenLogHours,
  onMarkAttended
}) {
  const [certPreview, setCertPreview] = useState(null);

  return (
    <>
      <div className="profile-tab-content active">
        {!isVolunteer ? (
          <div className="card subprofile-prompt-card">
            <div className="card-body text-center" style={{ padding: 'var(--space-12)' }}>
              <div className="vol-prompt-icon">
                <svg viewBox="0 0 24 24" width="48" height="48" fill="var(--color-primary)">
                  <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                </svg>
              </div>
              <h2 style={{ marginBottom: 'var(--space-3)' }}>Become an Active Volunteer</h2>
              <p style={{ maxWidth: 540, margin: '0 auto var(--space-6)', color: 'var(--color-text-secondary)' }}>
                Choose your preferred causes, availability, and skills to register as a volunteer and participate in verified community drives across Chandigarh Tricity &amp; Punjab.
              </p>
              <button type="button" className="btn btn-primary btn-lg" onClick={onNavigateVolunteer}>
                Become a Volunteer
              </button>
            </div>
          </div>
        ) : volSub ? (
          <>
            <div className="vol-subprofile-banner">
              <div className="vol-sub-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, color: 'var(--color-white)' }}>Volunteer Subprofile</h2>
                    <span className="vol-id-tag">{volSub.volunteerId}</span>
                  </div>
                  <p style={{ color: 'rgba(255,255,255,0.85)', marginTop: 4 }}>
                    Status: {volSub.status}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    onClick={() => setCertPreview({ drive: null })}
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="8" r="7" />
                      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
                    </svg>
                    Impact Certificate
                  </button>
                  <Link to="/volunteer" className="btn btn-secondary btn-sm">Find New Drives</Link>
                  <button
                    type="button"
                    className="btn btn-sm"
                    style={{
                      background: 'rgba(239, 68, 68, 0.2)',
                      color: '#ffffff',
                      border: '1px solid rgba(239, 68, 68, 0.4)'
                    }}
                    onClick={onDeactivateVolunteer}
                    disabled={deactivatingVol}
                  >
                    {deactivatingVol ? 'Leaving…' : 'Leave Volunteer Role'}
                  </button>
                </div>
              </div>
            </div>

            <div className="profile-grid" style={{ marginTop: 'var(--space-6)' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
                <div className="card">
                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
                      <h3 style={{ margin: 0 }}>Volunteer Impact Metrics</h3>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        style={{ fontSize: 12, padding: '4px 10px' }}
                        onClick={() => setCertPreview({ drive: null })}
                      >
                        Download Certificate
                      </button>
                    </div>
                    <div className="profile-impact-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
                      <div className="impact-mini-card"><div className="impact-val" style={{ color: 'var(--color-primary)' }}>{volSub.hoursContributed}</div><div className="impact-lbl">Hours Contributed</div></div>
                      <div className="impact-mini-card"><div className="impact-val" style={{ color: 'var(--color-accent)' }}>{volSub.drivesAttended}</div><div className="impact-lbl">Drives Attended</div></div>
                      <div className="impact-mini-card"><div className="impact-val" style={{ color: '#8B5CF6' }}>{volSub.badges?.length ?? 0}</div><div className="impact-lbl">Badges Unlocked</div></div>
                      <div className="impact-mini-card"><div className="impact-val" style={{ color: '#0284C7' }}>{volSub.attendedDrives?.length || 0}</div><div className="impact-lbl">Completed Drives</div></div>
                    </div>
                  </div>
                </div>

                {volSub.badges?.length > 0 && (
                  <div className="card">
                    <div className="card-body">
                      <h3 style={{ marginBottom: 'var(--space-4)' }}>Volunteer Badges &amp; Achievements</h3>
                      <div className="vol-badges-grid">
                        {volSub.badges.map((b, i) => (
                          <div className="vol-badge-card" key={i}>
                            <div className="vol-badge-icon" style={{ color: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                              </svg>
                            </div>
                            <div className="vol-badge-name">{b.name}</div>
                            <div className="vol-badge-desc">{b.desc}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
                <div className="card">
                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 10 }}>
                      <h3 style={{ margin: 0 }}>Preferences &amp; Skills</h3>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenEditPrefs}>
                        Edit Preferences
                      </button>
                    </div>
                    <div style={{ marginBottom: 'var(--space-4)' }}>
                      <strong style={{ display: 'block', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: 'var(--space-2)' }}>
                        Areas of Interest
                      </strong>
                      <div>
                        {(volSub.interests || []).map((cat) => (
                          <span key={cat} className="badge badge-category" style={{ marginRight: 6, marginBottom: 6 }}>
                            {activityTypeLabels[cat] || cat}
                          </span>
                        ))}
                        {(!volSub.interests || volSub.interests.length === 0) && (
                          <span style={{ color: 'var(--color-text-secondary)' }}>No interests added.</span>
                        )}
                      </div>
                    </div>
                    <div style={{ marginBottom: 'var(--space-4)' }}>
                      <strong style={{ display: 'block', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: 'var(--space-2)' }}>
                        Skills Offered
                      </strong>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {(volSub.skills || []).map((sk) => (
                          <span key={sk} className="skill-tag">{sk}</span>
                        ))}
                        {(!volSub.skills || volSub.skills.length === 0) && (
                          <span style={{ color: 'var(--color-text-secondary)' }}>No skills added.</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <strong style={{ display: 'block', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', textTransform: 'uppercase', marginBottom: 'var(--space-1)' }}>
                        Availability
                      </strong>
                      <span style={{ fontWeight: 'var(--font-weight-medium)', textTransform: 'capitalize' }}>
                        {volSub.availability || 'Not set'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 10 }}>
                      <h3 style={{ margin: 0 }}>Upcoming Registered Drives</h3>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={onOpenLogHours}>
                        + Log Drive Hours
                      </button>
                    </div>

                    {volSub.upcomingDrives?.length > 0 ? (
                      <div className="table-responsive">
                        <table className="custom-table">
                          <thead>
                            <tr>
                              <th>Drive</th>
                              <th>Date</th>
                              <th>Location</th>
                              <th>Status</th>
                              <th>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {volSub.upcomingDrives.map((d) => (
                              <tr key={`${d.id ?? d.title}`}>
                                <td><strong>{d.title}</strong></td>
                                <td>{d.date}</td>
                                <td>{d.location || 'Chandigarh Tricity'}</td>
                                <td>
                                  <span className={`badge ${d.status === 'Attended' ? 'badge-category' : 'badge-verified'}`}>
                                    {d.status}
                                  </span>
                                </td>
                                <td>
                                  {d.status === 'Attended' ? (
                                    <span className="badge badge-verified" style={{ fontSize: 11, padding: '4px 8px' }}>
                                      Attended
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      className="btn btn-primary btn-sm"
                                      style={{ fontSize: 11, padding: '4px 10px' }}
                                      onClick={() => onMarkAttended(d)}
                                    >
                                      Mark Attended
                                    </button>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p style={{ color: 'var(--color-text-secondary)' }}>
                        No upcoming drives registered. <Link to="/volunteer">Browse available drives</Link>.
                      </p>
                    )}
                  </div>
                </div>

                <div className="card" style={{ marginTop: 'var(--space-6)' }}>
                  <div className="card-body">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span>Attended Drives History</span>
                          <span className="badge badge-verified" style={{ fontSize: 11 }}>Saved in Registry</span>
                        </h3>
                        <p style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', margin: '4px 0 0' }}>
                          View your completed volunteer drives and download participation certificates.
                        </p>
                      </div>
                      <button type="button" className="btn btn-primary btn-sm" onClick={onOpenLogHours}>
                        + Log Volunteer Hours
                      </button>
                    </div>

                    {(volSub.attendedDrives || []).length > 0 ? (
                      <div className="table-responsive">
                        <table className="custom-table">
                          <thead>
                            <tr>
                              <th>Drive Title</th>
                              <th>Date Attended</th>
                              <th>Location / Host</th>
                              <th>Hours Served</th>
                              <th>Status</th>
                              <th>Certificate</th>
                            </tr>
                          </thead>
                          <tbody>
                            {volSub.attendedDrives.map((d) => (
                              <tr key={`${d.driveId ?? d.driveTitle}-${d.date}`}>
                                <td><strong>{d.driveTitle}</strong></td>
                                <td>{d.date}</td>
                                <td>{d.location} {d.organizer ? `• ${d.organizer}` : ''}</td>
                                <td>
                                  <span className="badge badge-category" style={{ fontWeight: 700 }}>
                                    {d.hoursLogged} hrs
                                  </span>
                                </td>
                                <td><span className="badge badge-verified">Verified</span></td>
                                <td>
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    style={{ fontSize: 11, padding: '4px 10px', whiteSpace: 'nowrap' }}
                                    onClick={() => setCertPreview({ drive: d })}
                                  >
                                    Certificate
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div style={{ textAlign: 'center', padding: 'var(--space-8)' }}>
                        <p style={{ color: 'var(--color-text-secondary)' }}>
                          No attended drives logged yet. Attend a drive or log your service hours to build your community service history.
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          style={{ marginTop: 'var(--space-2)' }}
                          onClick={onOpenLogHours}
                        >
                          Log Hours for Your Drive
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <p style={{ color: 'var(--color-text-secondary)', padding: 'var(--space-8)' }}>Loading volunteer profile…</p>
        )}
      </div>

      {certPreview && (
        <Suspense fallback={null}>
          <VolunteerCertificateModal
            user={user}
            volSub={volSub}
            drive={certPreview.drive}
            onClose={() => setCertPreview(null)}
          />
        </Suspense>
      )}
    </>
  );
}
