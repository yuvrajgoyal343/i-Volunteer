// DonorCertificateModal.jsx — Lazy-loaded 5+ Donations Milestone Certificate modal
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { donationTypeLabels } from '../../appData';
import {
  DONATION_CERT_MILESTONE,
  downloadDonorCertificatePng,
  getMilestoneEligibleDonations,
  isCompletedDonationStatus
} from '../../utils/printableExport';

function formatDisplayDate() {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export default function DonorCertificateModal({ user, donations = [], onClose }) {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    document.body.classList.add('has-printable-modal');
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      document.body.classList.remove('has-printable-modal');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  const completedDonations = getMilestoneEligibleDonations(donations);
  const totalDonations = completedDonations.length;
  const deliveredCount = completedDonations.filter((d) => isCompletedDonationStatus(d.status)).length;
  const isEligible = totalDonations >= DONATION_CERT_MILESTONE;
  const ngoCount = new Set(
    completedDonations.map((d) => d.ngoName || (d.ngoId ? String(d.ngoId) : '')).filter(Boolean)
  ).size;
  const recentDonations = completedDonations.slice(0, 4);
  const certificateId = `CERT-DONOR-${user?.id || '2026'}-5PLUS`;
  const issueDate = formatDisplayDate();
  const recipientName = (user?.name || '').trim() || 'iVolunteer Donor';
  const city = (user?.city || '').trim() || 'Chandigarh Tricity';

  const handleDownloadPng = () => {
    if (!isEligible) return;
    downloadDonorCertificatePng({
      certificateId,
      issueDate,
      recipientName,
      city,
      donations: completedDonations,
      totalDonations,
      deliveredCount,
      ngoCount
    });
  };

  const handlePrint = () => {
    if (!isEligible) return;
    window.print();
  };

  return createPortal(
    <div
      className="modal-overlay visible printable-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="donor-certificate-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card printable-modal-card printable-modal-card--wide">
        <div className="printable-modal-toolbar">
          <div>
            <h3 id="donor-certificate-modal-title" style={{ margin: 0 }}>
              5+ Donations Milestone Certificate
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
              Print, Save as PDF, or Download PNG.
            </p>
          </div>
          <div className="printable-modal-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadPng} disabled={!isEligible}>
              Download PNG
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={handlePrint} disabled={!isEligible}>
              Print / Save PDF
            </button>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close donor certificate preview">
              &times;
            </button>
          </div>
        </div>

        {!isEligible ? (
          <div style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
            <h4 style={{ marginBottom: 'var(--space-2)' }}>Certificate Locked</h4>
            <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
              Complete at least {DONATION_CERT_MILESTONE} donations to unlock your Donor Milestone Certificate ({totalDonations} / {DONATION_CERT_MILESTONE} so far).
            </p>
          </div>
        ) : (
        <article className="printable-doc printable-doc--certificate" aria-label="5+ Donations Milestone Certificate">
          <div className="cert-inner-frame">
            <header className="cert-header">
              <div className="cert-brand">
                <div className="cert-brand-mark">iV</div>
                <div>
                  <div className="cert-brand-name">iVolunteer</div>
                  <div className="cert-brand-sub">Chandigarh Tricity &amp; Punjab Community Registry</div>
                </div>
              </div>
              <div className="cert-meta">
                <div><strong>Cert ID:</strong> {certificateId}</div>
                <div>Issued: {issueDate}</div>
              </div>
            </header>

            <div className="cert-body">
              <div className="cert-eyebrow">5+ DONATIONS MILESTONE CERTIFICATE</div>
              <div className="cert-presented-to">This is proudly presented to</div>
              <h1 className="cert-recipient">{recipientName}</h1>
              <div className="cert-recipient-meta">
                Verified Community Donor • <strong>{city}</strong>
              </div>

              <p className="cert-statement">
                In grateful appreciation of completing <strong>{totalDonations} material donations</strong>{' '}
                through iVolunteer, supporting families, children, and elderly residents across verified NGOs
                and shelters in Chandigarh Tricity &amp; Punjab.
              </p>

              <div className="cert-metrics-row">
                <div className="cert-metric-box">
                  <div className="cert-metric-val">{totalDonations}</div>
                  <div className="cert-metric-lbl">Donations Completed</div>
                </div>
                <div className="cert-metric-box">
                  <div className="cert-metric-val">{deliveredCount}</div>
                  <div className="cert-metric-lbl">Delivered to NGOs</div>
                </div>
                <div className="cert-metric-box">
                  <div className="cert-metric-val">{ngoCount}</div>
                  <div className="cert-metric-lbl">NGOs Supported</div>
                </div>
              </div>

              {recentDonations.length > 0 && (
                <div className="cert-drives-summary">
                  <div className="cert-drives-heading">Recent Verified Contributions</div>
                  <ul>
                    {recentDonations.map((item) => (
                      <li key={item.id}>
                        <span>
                          {donationTypeLabels[item.type] || item.type}: {item.description}
                        </span>
                        <span>{item.ngoName || 'Verified NGO'} • {item.date}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <footer className="cert-footer">
              <div className="cert-sign-block">
                <div className="cert-sign-line" />
                <div className="cert-sign-title">Donor Relations Desk</div>
                <div className="cert-sign-sub">iVolunteer Material Aid Registry</div>
              </div>

              <div className="cert-seal">
                <span>5+ DONOR</span>
                <strong>2026</strong>
              </div>

              <div className="cert-sign-block cert-sign-block--right">
                <div className="cert-sign-line" />
                <div className="cert-sign-title">Registry Record</div>
                <div className="cert-sign-sub">{certificateId}</div>
              </div>
            </footer>
          </div>
        </article>
        )}
      </div>
    </div>,
    document.body
  );
}
