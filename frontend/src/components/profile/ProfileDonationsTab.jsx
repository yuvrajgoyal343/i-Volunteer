// ProfileDonationsTab.jsx — Lazy-loaded Donation History tab with 5-donation milestone & receipts
import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import { donationTypeLabels, statusLabels } from '../../appData';
import { useLazyList } from '../useLazyList';

const DONATION_CERT_MILESTONE = 5;

const DonationReceiptModal = lazy(() => import('../modals/DonationReceiptModal'));
const DonorCertificateModal = lazy(() => import('../modals/DonorCertificateModal'));

export default function ProfileDonationsTab({
  user,
  donations,
  donationsStatus,
  donationsError,
  donationFilter,
  setDonationFilter,
  onRetry
}) {
  const [selectedDonation, setSelectedDonation] = useState(null);
  const [showDonorCert, setShowDonorCert] = useState(false);

  const allDonations = donations || [];
  const deliveredDonations = allDonations.filter((d) => d.status === 'delivered');
  const totalDonationsCount = deliveredDonations.length;
  const remainingForCert = Math.max(0, DONATION_CERT_MILESTONE - totalDonationsCount);
  const isCertUnlocked = totalDonationsCount >= DONATION_CERT_MILESTONE;
  const milestonePct = Math.min(100, Math.round((totalDonationsCount / DONATION_CERT_MILESTONE) * 100));

  const filteredDonations = donationFilter === 'all'
    ? allDonations
    : allDonations.filter((d) => d.status === donationFilter);

  const {
    visibleItems: visibleDonations,
    hasMore: hasMoreDonations,
    sentinelRef: donationSentinelRef,
    loadMore: loadMoreDonations
  } = useLazyList(filteredDonations, {
    initialCount: 6,
    step: 6,
    resetKey: donationFilter
  });

  return (
    <>
      <div className="profile-tab-content active">
        <div className="card">
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)', flexWrap: 'wrap', gap: 'var(--space-4)' }}>
              <div>
                <h2>Your Donation History</h2>
                <p style={{ color: 'var(--color-text-secondary)' }}>Chronological record of all items you have donated on iVolunteer.</p>
              </div>
              <Link to="/donate" className="btn btn-primary btn-sm">+ New Donation Request</Link>
            </div>

            {/* 5-Donation Milestone Certificate Banner */}
            <div className={`donor-milestone-card${isCertUnlocked ? ' is-unlocked' : ''}`}>
              <div className="donor-milestone-top">
                <div>
                  <div className="donor-milestone-title-row">
                    <h3 style={{ margin: 0, fontSize: 'var(--font-size-md)' }}>
                      {isCertUnlocked
                        ? 'Donor Milestone Certificate Unlocked!'
                        : '5-Donation Impact Certificate'}
                    </h3>
                    <span className={`badge ${isCertUnlocked ? 'badge-verified' : 'badge-category'}`}>
                      {Math.min(totalDonationsCount, DONATION_CERT_MILESTONE)} / {DONATION_CERT_MILESTONE} Donations
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                    {isCertUnlocked
                      ? `You have completed ${totalDonationsCount} donations on iVolunteer. Download or print your verified donor certificate.`
                      : `Complete ${remainingForCert} more donation${remainingForCert === 1 ? '' : 's'} to unlock your printable Donor Milestone Certificate.`}
                  </p>
                </div>

                {isCertUnlocked ? (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}
                    onClick={() => setShowDonorCert(true)}
                  >
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <circle cx="12" cy="8" r="7" />
                      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
                    </svg>
                    View / Download Certificate
                  </button>
                ) : (
                  <Link to="/donate" className="btn btn-outline btn-sm" style={{ whiteSpace: 'nowrap' }}>
                    Make a Donation →
                  </Link>
                )}
              </div>

              <div className="donor-milestone-track" role="progressbar" aria-valuenow={milestonePct} aria-valuemin={0} aria-valuemax={100}>
                <div className="donor-milestone-fill" style={{ width: `${milestonePct}%` }} />
              </div>
            </div>

            <div className="filter-pills" style={{ marginBottom: 'var(--space-6)' }}>
              {['all', 'requested', 'pickedUp', 'delivered'].map((s) => (
                <button
                  key={s}
                  className={`filter-pill${donationFilter === s ? ' active' : ''}`}
                  onClick={() => setDonationFilter(s)}
                >
                  {s === 'all' ? 'All' : statusLabels[s]}
                </button>
              ))}
            </div>

            {donationsStatus === 'idle' || donationsStatus === 'loading' ? (
              <p style={{ color: 'var(--color-text-secondary)' }}>Loading donations…</p>
            ) : donationsStatus === 'failed' ? (
              <div className="empty-state" role="alert">
                <p>{donationsError}</p>
                <button type="button" className="btn btn-outline btn-sm" onClick={onRetry}>
                  Retry
                </button>
              </div>
            ) : filteredDonations.length === 0 ? (
              <div className="empty-state">
                <svg viewBox="0 0 24 24">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <line x1="3" y1="9" x2="21" y2="9" />
                  <line x1="9" y1="21" x2="9" y2="9" />
                </svg>
                <p>{donationFilter === 'all' ? 'You have not made any donations yet.' : `No donations with status "${statusLabels[donationFilter] || donationFilter}".`}</p>
                {donationFilter === 'all' && (
                  <Link to="/donate" className="btn btn-primary btn-sm" style={{ marginTop: 'var(--space-4)' }}>
                    Make Your First Donation
                  </Link>
                )}
              </div>
            ) : (
              <>
                {visibleDonations.map((d) => (
                  <div className="donation-history-card" key={d.id}>
                    <div className={`dh-icon-col ${d.type}`}>{(donationTypeLabels[d.type] || d.type).charAt(0)}</div>
                    <div className="dh-main-col">
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)', marginBottom: 4, flexWrap: 'wrap' }}>
                        <h4 style={{ margin: 0, fontSize: 'var(--font-size-md)' }}>{d.description}</h4>
                        <span className={`badge dh-status-badge ${d.status}`}>{statusLabels[d.status] || d.status}</span>
                      </div>
                      <div className="dh-meta-row">
                        <span><strong>Ref:</strong> {d.donationRef}</span> •&nbsp;
                        <span><strong>Qty:</strong> {d.quantity}</span> •&nbsp;
                        <span><strong>NGO:</strong> {d.ngoName || 'Verified NGO'}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', marginTop: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                          Pickup: {d.pickupAddress} • Date: {d.date}
                        </span>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          style={{ fontSize: '12px', padding: '5px 12px', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                          onClick={() => setSelectedDonation(d)}
                        >
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="6 9 6 2 18 2 18 9" />
                            <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                            <rect x="6" y="14" width="12" height="8" />
                          </svg>
                          Receipt / Slip
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                {hasMoreDonations && (
                  <div ref={donationSentinelRef} style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-6)' }}>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={loadMoreDonations}>
                      Load More Donations
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {selectedDonation && (
        <Suspense fallback={null}>
          <DonationReceiptModal
            user={user}
            donation={selectedDonation}
            onClose={() => setSelectedDonation(null)}
          />
        </Suspense>
      )}

      {showDonorCert && (
        <Suspense fallback={null}>
          <DonorCertificateModal
            user={user}
            donations={deliveredDonations}
            onClose={() => setShowDonorCert(false)}
          />
        </Suspense>
      )}
    </>
  );
}
