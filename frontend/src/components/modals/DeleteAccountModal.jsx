// DeleteAccountModal.jsx — Confirmation dialog for permanent account deletion from localStorage
export default function DeleteAccountModal({
  userEmail,
  donationsCount,
  deleteLoading,
  deleteError,
  onConfirm,
  onClose
}) {
  return (
    <div
      className="modal-overlay"
      style={{ display: 'flex' }}
      onClick={(e) => {
        if (!deleteLoading && e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="delete-account-modal-title">
        <div className="modal-header">
          <h3 id="delete-account-modal-title" style={{ color: 'var(--color-error, #DC2626)' }}>
            Delete Account Permanently?
          </h3>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            disabled={deleteLoading}
            aria-label="Close delete account confirmation"
          >
            &times;
          </button>
        </div>

        <div
          style={{
            marginBottom: 'var(--space-4)',
            padding: 'var(--space-4)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-error-bg, rgba(239, 68, 68, 0.08))',
            border: '1px solid var(--color-error-border, #FECACA)',
            fontSize: 'var(--font-size-sm)',
            lineHeight: 1.5
          }}
        >
          <p style={{ margin: '0 0 8px 0', fontWeight: 700, color: 'var(--color-error, #DC2626)' }}>
            This will permanently delete your account ({userEmail}).
          </p>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>
            Your profile, {donationsCount} donation record{donationsCount === 1 ? '' : 's'}, volunteer hours, and saved browser session will be erased from <code>localStorage</code> and cannot be recovered.
          </p>
        </div>

        {deleteError && (
          <div
            style={{
              marginBottom: 'var(--space-4)',
              padding: '8px 12px',
              borderRadius: 'var(--radius-md)',
              background: '#fee2e2',
              color: '#991b1b',
              fontSize: 'var(--font-size-sm)'
            }}
          >
            {deleteError}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} disabled={deleteLoading}>
            Cancel
          </button>
          <button type="button" className="btn btn-danger btn-sm" onClick={onConfirm} disabled={deleteLoading}>
            {deleteLoading ? 'Deleting Account…' : 'Yes, Delete Permanently'}
          </button>
        </div>
      </div>
    </div>
  );
}
