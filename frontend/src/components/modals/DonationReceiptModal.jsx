// DonationReceiptModal.jsx — Lazy-loaded printable/downloadable Material Donation Receipt
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { donationTypeLabels, ngos, statusLabels } from '../../appData';
import { downloadReceiptPng } from '../../utils/printableExport';

function formatDisplayDate() {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export default function DonationReceiptModal({ user, donation, onClose }) {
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

  if (!donation) return null;

  const receiptNo = `RCPT-${donation.donationRef || donation.id}`;
  const issueDate = formatDisplayDate();
  const typeLabel = donationTypeLabels[donation.type] || donation.type;
  const statusLabel = statusLabels[donation.status] || donation.status;
  const ngoDetails = ngos.find(
    (n) => (donation.ngoId && n.id === donation.ngoId) || (donation.ngoName && n.name === donation.ngoName)
  );

  const handleDownloadPng = () => {
    downloadReceiptPng({
      receiptNo,
      issueDate,
      donor: user,
      donation,
      ngoDetails,
      typeLabel,
      statusLabel
    });
  };

  return createPortal(
    <div
      className="modal-overlay visible printable-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card printable-modal-card">
        <div className="printable-modal-toolbar">
          <div>
            <h3 id="receipt-modal-title" style={{ margin: 0 }}>Donation Acknowledgment Slip</h3>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
              Print or choose &ldquo;Save as PDF&rdquo;, or download a PNG copy for your records.
            </p>
          </div>
          <div className="printable-modal-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleDownloadPng}>
              Download PNG
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
              Print / Save PDF
            </button>
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close receipt preview">
              &times;
            </button>
          </div>
        </div>

        <article className="printable-doc printable-doc--receipt" aria-label="Donation Acknowledgment Slip">
          <header className="rcpt-header">
            <div className="rcpt-brand">
              <div className="cert-brand-mark">iV</div>
              <div>
                <div className="rcpt-brand-name">iVolunteer</div>
                <div className="rcpt-brand-sub">Material Donation Acknowledgment Slip</div>
              </div>
            </div>
            <div className="rcpt-meta">
              <div className="rcpt-number">{receiptNo}</div>
              <div>Issued: {issueDate}</div>
            </div>
          </header>

          <div className="rcpt-ref-banner">
            <div>
              <span className="rcpt-kicker">DONATION REFERENCE</span>
              <strong>{donation.donationRef}</strong>
            </div>
            <div className="rcpt-ref-right">
              <span className="rcpt-kicker">FULFILLMENT STATUS</span>
              <span className={`rcpt-status-pill rcpt-status-pill--${donation.status}`}>{statusLabel}</span>
            </div>
          </div>

          <div className="rcpt-parties-grid">
            <div className="rcpt-party-box">
              <span className="rcpt-kicker">DONOR INFORMATION</span>
              <div className="rcpt-party-name">{user?.name || 'Donor'}</div>
              {user?.email && <div className="rcpt-party-line">{user.email}</div>}
              {user?.phone && <div className="rcpt-party-line">Phone: {user.phone}</div>}
              <div className="rcpt-party-line">Pickup: {donation.pickupAddress}</div>
            </div>

            <div className="rcpt-party-box">
              <span className="rcpt-kicker">BENEFICIARY ORGANISATION</span>
              <div className="rcpt-party-name">{donation.ngoName || 'Verified Partner NGO'}</div>
              <div className="rcpt-party-line">
                {ngoDetails ? `${ngoDetails.address}, ${ngoDetails.city}` : 'Chandigarh Tricity & Punjab'}
              </div>
              <div className="rcpt-party-line rcpt-party-verified">
                {ngoDetails?.verificationDetails || 'Verified iVolunteer Partner Registry'}
              </div>
            </div>
          </div>

          <table className="rcpt-items-table">
            <thead>
              <tr>
                <th>Category</th>
                <th>Itemized Description</th>
                <th>Quantity / Volume</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><span className="rcpt-cat-tag">{typeLabel}</span></td>
                <td>{donation.description}</td>
                <td><strong>{donation.quantity}</strong></td>
              </tr>
            </tbody>
          </table>

          <div className="rcpt-dates-row">
            <div><strong>Pledge Submitted:</strong> {donation.date}</div>
            <div><strong>Last Updated:</strong> {donation.lastUpdated || donation.date}</div>
          </div>

          <div className="rcpt-advisory">
            <strong>Material Donation Notice:</strong> This slip acknowledges non-cash material items pledged
            or collected through iVolunteer on behalf of verified partner organisations. It is an
            itemized logistics record and not a monetary Section 80G cash tax receipt.
          </div>

          <footer className="rcpt-footer">
            <div>
              <div className="rcpt-footer-title">iVolunteer Logistics &amp; Verification Desk</div>
              <div className="rcpt-footer-sub">support@ivolunteer.org • Chandigarh Tricity &amp; Punjab</div>
            </div>
            <div className="rcpt-verified-stamp">VERIFIED SLIP</div>
          </footer>
        </article>
      </div>
    </div>,
    document.body
  );
}
