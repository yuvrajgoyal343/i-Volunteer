// ProfileDonationsTab.jsx — Lazy-loaded Donation History tab with progressive card rendering
import { Link } from 'react-router-dom';
import { donationTypeLabels, statusLabels } from '../../appData';
import { useLazyList } from '../useLazyList';

export default function ProfileDonationsTab({
  donations,
  donationsStatus,
  donationsError,
  donationFilter,
  setDonationFilter,
  onRetry
}) {
  const filteredDonations = donationFilter === 'all'
    ? (donations || [])
    : (donations || []).filter((d) => d.status === donationFilter);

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
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)', marginBottom: 4 }}>
                      <h4 style={{ margin: 0, fontSize: 'var(--font-size-md)' }}>{d.description}</h4>
                      <span className={`badge dh-status-badge ${d.status}`}>{statusLabels[d.status] || d.status}</span>
                    </div>
                    <div className="dh-meta-row">
                      <span><strong>Ref:</strong> {d.donationRef}</span> •&nbsp;
                      <span><strong>Qty:</strong> {d.quantity}</span> •&nbsp;
                      <span><strong>NGO:</strong> {d.ngoName || 'Verified NGO'}</span>
                    </div>
                    <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', marginTop: 4 }}>
                      Pickup: {d.pickupAddress} • Date: {d.date}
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
  );
}
