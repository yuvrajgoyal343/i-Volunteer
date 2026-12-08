// VolunteerCertificateModal.jsx — Lazy-loaded printable/downloadable Volunteer Impact Certificate
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  downloadCertificatePng,
  getVolunteerContributionStats,
  isDriveCertEligible
} from '../../utils/printableExport';

function formatDisplayDate() {
  return new Date().toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export default function VolunteerCertificateModal({ user, volSub, drive = null, onClose }) {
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

  const volunteerId = volSub?.volunteerId || 'VOL-2026';
  const stats = getVolunteerContributionStats(volSub);
  const isEligible = drive ? isDriveCertEligible(drive, volSub) : stats.isImpactCertUnlocked;
  const certificateId = drive
    ? `CERT-${drive.driveId || 'DRV'}-${volunteerId.split('-').pop()}`
    : `CERT-${volunteerId}`;
  const issueDate = formatDisplayDate();
  const recipientName = (user?.name || '').trim() || 'iVolunteer Member';
  const city = (user?.city || '').trim() || 'Chandigarh Tricity';
  const recentDrives = stats.attendedDrives.slice(0, 4);
  const driveHours = drive ? Number(drive.hoursLogged) : 0;

  const handleDownloadPng = () => {
    if (!isEligible) return;
    downloadCertificatePng({
      certificateId,
      issueDate,
      recipientName,
      volunteerId,
      city,
      drive,
      volSub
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
      aria-labelledby="certificate-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card printable-modal-card printable-modal-card--wide">
        <div className="printable-modal-toolbar">
          <div>
            <h3 id="certificate-modal-title" style={{ margin: 0 }}>
              {drive ? 'Drive Participation Certificate' : 'Volunteer Impact Certificate'}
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
            <button type="button" className="modal-close" onClick={onClose} aria-label="Close certificate preview">
              &times;
            </button>
          </div>
        </div>

        {!isEligible ? (
          <div style={{ padding: 'var(--space-8)', textAlign: 'center' }}>
            <h4 style={{ marginBottom: 'var(--space-2)' }}>Certificate Locked</h4>
            <p style={{ color: 'var(--color-text-secondary)', margin: 0 }}>
              {drive
                ? 'This drive must be completed and attended with valid volunteer service hours before its certificate can be issued.'
                : 'Complete at least one attended community drive with positive volunteer hours to unlock your Volunteer Impact Certificate.'}
            </p>
          </div>
        ) : (
        <article className="printable-doc printable-doc--certificate" aria-label="Volunteer Impact Certificate">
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
              <div className="cert-eyebrow">
                {drive ? 'CERTIFICATE OF DRIVE PARTICIPATION' : 'CERTIFICATE OF COMMUNITY IMPACT'}
              </div>
              <div className="cert-presented-to">This is proudly presented to</div>
              <h1 className="cert-recipient">{recipientName}</h1>
              <div className="cert-recipient-meta">
                Volunteer ID: <strong>{volunteerId}</strong> • {city}
              </div>

              {drive ? (
                <p className="cert-statement">
                  In recognition of dedicated community service and verified participation in{' '}
                  <strong>&ldquo;{drive.driveTitle}&rdquo;</strong> organized by{' '}
                  <strong>{drive.organizer || 'iVolunteer Social Welfare Network'}</strong> at{' '}
                  {drive.location || 'Chandigarh Tricity'} on <strong>{drive.date}</strong>.
                </p>
              ) : (
                <p className="cert-statement">
                  In recognition of sustained commitment, compassion, and verified volunteer service
                  supporting local shelters, ration drives, and educational programs across Chandigarh
                  Tricity &amp; Punjab since <strong>{volSub?.joinedDate || '2026'}</strong>.
                </p>
              )}

              <div className="cert-metrics-row">
                {drive ? (
                  <>
                    <div className="cert-metric-box">
                      <div className="cert-metric-val">{driveHours} hrs</div>
                      <div className="cert-metric-lbl">Verified Service Hours</div>
                    </div>
                    <div className="cert-metric-box">
                      <div className="cert-metric-val">{drive.date}</div>
                      <div className="cert-metric-lbl">Drive Date</div>
                    </div>
                    <div className="cert-metric-box">
                      <div className="cert-metric-val">Verified</div>
                      <div className="cert-metric-lbl">Registry Status</div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="cert-metric-box">
                      <div className="cert-metric-val">{stats.totalHours} hrs</div>
                      <div className="cert-metric-lbl">Total Hours Contributed</div>
                    </div>
                    <div className="cert-metric-box">
                      <div className="cert-metric-val">{stats.completedDrivesCount}</div>
                      <div className="cert-metric-lbl">Drives Attended</div>
                    </div>
                    <div className="cert-metric-box">
                      <div className="cert-metric-val">{stats.badgesCount}</div>
                      <div className="cert-metric-lbl">Achievement Badges</div>
                    </div>
                  </>
                )}
              </div>

              {!drive && recentDrives.length > 0 && (
                <div className="cert-drives-summary">
                  <div className="cert-drives-heading">Verified Community Drives Record</div>
                  <ul>
                    {recentDrives.map((item) => (
                      <li key={`${item.driveId ?? item.driveTitle}-${item.date}`}>
                        <span>{item.driveTitle}</span>
                        <span>{item.date} • {item.hoursLogged} hrs</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <footer className="cert-footer">
              <div className="cert-sign-block">
                <div className="cert-sign-line" />
                <div className="cert-sign-title">Program Coordinator</div>
                <div className="cert-sign-sub">iVolunteer Verification Desk</div>
              </div>

              <div className="cert-seal">
                <span>VERIFIED</span>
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
