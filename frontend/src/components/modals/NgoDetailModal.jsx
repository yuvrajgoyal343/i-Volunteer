// NgoDetailModal.jsx — Lazy-loaded NGO details modal
import { Link } from 'react-router-dom';
import { categoryLabels } from '../../data/appData';

export default function NgoDetailModal({ selectedNgo, onClose }) {
  if (!selectedNgo) return null;

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ngo-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" style={{ maxWidth: 600 }}>
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h3 id="ngo-modal-title" style={{ margin: 0 }}>{selectedNgo.name}</h3>
              {selectedNgo.verified && (
                <span className="badge badge-verified">
                  <svg viewBox="0 0 24 24" width="12" height="12">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </svg>
                  Verified
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 6, flexWrap: 'wrap' }}>
              <span className="badge badge-category">
                {categoryLabels[selectedNgo.category] || selectedNgo.category}
              </span>
              <span
                className="badge"
                style={{ background: '#E0F2FE', color: '#0369A1', border: '1px solid rgba(3,105,161,0.12)' }}
              >
                {selectedNgo.city}, {selectedNgo.state}
              </span>
            </div>
          </div>
          <button type="button" className="modal-close" onClick={onClose}>&times;</button>
        </div>

        <div className="modal-body" style={{ fontSize: 'var(--font-size-sm)', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div>
            <strong style={{ color: 'var(--color-text-secondary)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              About Organisation
            </strong>
            <p style={{ marginTop: 4, lineHeight: 'var(--line-height-relaxed)' }}>{selectedNgo.description}</p>
          </div>

          {selectedNgo.impactHighlights && (
            <div className="alert alert-success" style={{ marginBottom: 0 }}>
              <svg viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span><strong>Impact Highlight:</strong> {selectedNgo.impactHighlights}</span>
            </div>
          )}

          <div>
            <strong style={{ color: 'var(--color-text-secondary)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Urgent Item Requirements
            </strong>
            <ul style={{ listStyle: 'none', paddingLeft: 0, marginTop: 6 }}>
              {selectedNgo.urgentNeeds?.map((need, idx) => (
                <li key={idx} style={{ marginBottom: 4, fontWeight: 500, color: '#C2410C', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#F97316', flexShrink: 0 }} />
                  {need}
                </li>
              )) || <li>• Food, clothes, books &amp; essential supplies</li>}
            </ul>
          </div>

          <div className="profile-grid" style={{ gap: 'var(--space-4)' }}>
            <div>
              <strong style={{ color: 'var(--color-text-secondary)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Address &amp; Location
              </strong>
              <p style={{ marginTop: 2 }}>{selectedNgo.address}, {selectedNgo.city}</p>
            </div>
            <div>
              <strong style={{ color: 'var(--color-text-secondary)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Operating Hours
              </strong>
              <p style={{ marginTop: 2 }}>{selectedNgo.operatingHours || '9:00 AM - 6:00 PM'}</p>
            </div>
            <div>
              <strong style={{ color: 'var(--color-text-secondary)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Verification
              </strong>
              <p style={{ marginTop: 2, fontSize: 'var(--font-size-xs)', color: 'var(--color-success)', fontWeight: 600 }}>
                {selectedNgo.verificationDetails || 'Verified 2026'}
              </p>
            </div>
            <div>
              <strong style={{ color: 'var(--color-text-secondary)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Contact
              </strong>
              <p style={{ marginTop: 2, fontSize: 'var(--font-size-xs)' }}>
                {selectedNgo.contactPhone} | {selectedNgo.contactEmail}
              </p>
              {selectedNgo.website && (
                <p style={{ marginTop: 4 }}>
                  <a
                    href={selectedNgo.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: 'var(--color-primary)', fontWeight: 600, fontSize: 'var(--font-size-xs)' }}
                  >
                    Visit Official Website →
                  </a>
                </p>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <Link
              to={`/donate?ngo=${selectedNgo.id}`}
              className="btn btn-primary btn-lg"
              style={{ flex: 1, textAlign: 'center' }}
              onClick={onClose}
            >
              Donate to {selectedNgo.name || 'Organisation'}
            </Link>
            <button type="button" className="btn btn-ghost btn-lg" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
