// EditProfileModal.jsx — Lazy-loaded Edit Profile modal
export default function EditProfileModal({
  userEmail,
  editForm,
  setEditForm,
  editError,
  editSuccess,
  editLoading,
  onSubmit,
  onClose,
  onNavigateVolunteer,
  onOpenDeleteAccount
}) {
  return (
    <div
      className="modal-overlay"
      style={{ display: 'flex' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-card">
        <div className="modal-header">
          <h3>Edit Profile Details</h3>
          <button type="button" className="modal-close" onClick={onClose}>&times;</button>
        </div>

        {editError && (
          <div style={{ marginBottom: 'var(--space-3)', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: '#fee2e2', color: '#991b1b', fontSize: 'var(--font-size-sm)' }}>
            {editError}
          </div>
        )}
        {editSuccess && (
          <div style={{ marginBottom: 'var(--space-3)', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: '#dcfce7', color: '#166534', fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>
            {editSuccess}
          </div>
        )}

        <form onSubmit={onSubmit}>
          <div className="form-group">
            <label htmlFor="edit-modal-name">Full Name *</label>
            <input
              type="text"
              id="edit-modal-name"
              className="form-input"
              required
              value={editForm.name}
              onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-modal-email">Email Address</label>
            <input
              type="email"
              id="edit-modal-email"
              className="form-input"
              disabled
              value={userEmail}
              style={{ backgroundColor: 'var(--color-bg-secondary)', cursor: 'not-allowed', opacity: 0.85 }}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-modal-phone">Phone Number</label>
            <input
              type="tel"
              id="edit-modal-phone"
              className="form-input"
              placeholder="+91 98765 43210"
              value={editForm.phone}
              onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-modal-city">City / Location</label>
            <input
              type="text"
              id="edit-modal-city"
              className="form-input"
              placeholder="e.g. Chandigarh, Mohali, Panchkula, Ludhiana"
              value={editForm.city}
              onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label htmlFor="edit-modal-bio">Short Bio</label>
            <textarea
              id="edit-modal-bio"
              className="form-textarea"
              rows="3"
              placeholder="Tell the community about yourself..."
              value={editForm.bio}
              onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))}
            />
          </div>

          <div style={{ background: 'var(--color-bg-secondary)', padding: 'var(--space-3)', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-4)', border: '1px solid var(--color-border)' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', cursor: 'pointer', fontWeight: 600, margin: 0, fontSize: 'var(--font-size-sm)' }}>
              <input
                type="checkbox"
                checked={editForm.isVolunteer}
                onChange={(e) => {
                  if (!editForm.isVolunteer && e.target.checked) {
                    onClose();
                    onNavigateVolunteer();
                  } else {
                    setEditForm((f) => ({ ...f, isVolunteer: e.target.checked }));
                  }
                }}
                style={{ accentColor: 'var(--color-primary)' }}
              />
              <span>Active Volunteer Network Member</span>
            </label>

            {editForm.isVolunteer && (
              <div style={{ marginTop: 'var(--space-2)', marginLeft: '24px' }}>
                <label htmlFor="edit-modal-avail" style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '2px' }}>
                  Availability:
                </label>
                <select
                  id="edit-modal-avail"
                  className="form-input"
                  style={{ padding: '4px 8px', fontSize: 'var(--font-size-xs)' }}
                  value={editForm.availability}
                  onChange={(e) => setEditForm((f) => ({ ...f, availability: e.target.value }))}
                >
                  <option value="weekends">Weekends Only</option>
                  <option value="weekdays">Weekdays</option>
                  <option value="both">Both Weekdays &amp; Weekends</option>
                  <option value="flexible">Flexible / Any Time</option>
                </select>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-6)', flexWrap: 'wrap' }}>
            {onOpenDeleteAccount ? (
              <button type="button" className="btn btn-danger-outline btn-sm" onClick={onOpenDeleteAccount} disabled={editLoading}>
                Delete Account
              </button>
            ) : <span />}
            <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
              <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary btn-sm" disabled={editLoading}>
                {editLoading ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
