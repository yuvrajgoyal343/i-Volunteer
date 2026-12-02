// VolunteerRsvpModal.jsx — Lazy-loaded RSVP confirmation modal
export default function VolunteerRsvpModal({
  selectedDrive,
  typeLabel,
  rsvpSuccess,
  rsvpSubmitting,
  rsvpError,
  isRegistered,
  onClose,
  onConfirm
}) {
  if (!selectedDrive) return null;

  return (
    <div
      className="modal-overlay visible"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1000,
        padding: 'var(--space-4)'
      }}
      role="dialog"
      aria-modal="true"
      onClick={() => {
        if (!rsvpSubmitting) onClose();
      }}
    >
      <div
        className="modal-card"
        style={{
          background: 'var(--surface-card)',
          borderRadius: 'var(--radius-xl)',
          maxWidth: 500,
          width: '100%',
          padding: 'var(--space-8)',
          position: 'relative',
          boxShadow: 'var(--shadow-xl)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={() => {
            if (!rsvpSubmitting) onClose();
          }}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'none',
            border: 'none',
            fontSize: 22,
            cursor: 'pointer',
            color: 'var(--color-text-tertiary)'
          }}
        >
          ×
        </button>

        {rsvpSuccess ? (
          <div style={{ textAlign: 'center', padding: 'var(--space-6) 0' }}>
            <h3 style={{ fontSize: 'var(--font-size-xl)', color: 'var(--color-primary)' }}>You&apos;re Confirmed!</h3>
            <p style={{ color: 'var(--color-text-secondary)', marginTop: 'var(--space-2)' }}>
              Your spot has been registered! You can view this drive and track your volunteer hours directly in your profile.
            </p>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: 'var(--space-3)' }}>
              <span className="badge badge-category" style={{ fontSize: 11 }}>
                {typeLabel}
              </span>
              <h3 style={{ fontSize: '1.25rem', margin: '4px 0 0' }}>{selectedDrive.title}</h3>
            </div>

            <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-4)' }}>
              {selectedDrive.description}
            </p>

            <div
              style={{
                background: 'var(--color-bg)',
                padding: 'var(--space-4)',
                borderRadius: 'var(--radius-lg)',
                marginBottom: 'var(--space-6)',
                fontSize: 'var(--font-size-sm)',
                display: 'flex',
                flexDirection: 'column',
                gap: 8
              }}
            >
              <div><strong>Location:</strong> {selectedDrive.location}</div>
              <div><strong>Timing:</strong> {selectedDrive.date}</div>
              <div><strong>Lead Organiser:</strong> {selectedDrive.organiser}</div>
              <div><strong>Capacity:</strong> {selectedDrive.spotsAvailable} spots remaining</div>
            </div>

            {rsvpError && (
              <div
                style={{
                  marginBottom: 'var(--space-4)',
                  padding: '0.75rem 1rem',
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  borderRadius: 'var(--radius-md)',
                  color: '#DC2626',
                  fontSize: 'var(--font-size-sm)'
                }}
              >
                {rsvpError}
              </div>
            )}

            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              <button
                type="button"
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={onClose}
                disabled={rsvpSubmitting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 2, justifyContent: 'center' }}
                onClick={onConfirm}
                disabled={rsvpSubmitting || isRegistered}
              >
                {rsvpSubmitting
                  ? 'Confirming RSVP...'
                  : isRegistered
                  ? 'Already Registered'
                  : 'Confirm My Attendance'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
