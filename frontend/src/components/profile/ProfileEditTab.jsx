// ProfileEditTab.jsx — Lazy-loaded Edit Profile Details tab
export default function ProfileEditTab({
  userEmail,
  editForm,
  setEditForm,
  editError,
  editSuccess,
  editLoading,
  onSubmit,
  onCancel,
  onOpenDeleteAccount
}) {
  return (
    <div className="profile-tab-content active">
      <div className="card" style={{ maxWidth: '780px', margin: '0 auto' }}>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-6)', borderBottom: '1px solid var(--color-border)', paddingBottom: 'var(--space-4)' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 'var(--font-size-xl)' }}>Edit Profile Details</h2>
              <p style={{ color: 'var(--color-text-secondary)', margin: '4px 0 0 0', fontSize: 'var(--font-size-sm)' }}>
                Update your personal information, volunteer status, and contact preferences.
              </p>
            </div>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onCancel}>
              Cancel
            </button>
          </div>

          {editError && (
            <div style={{ marginBottom: 'var(--space-4)', padding: '10px 14px', borderRadius: 'var(--radius-md)', background: '#fee2e2', color: '#991b1b', fontSize: 'var(--font-size-sm)' }}>
              {editError}
            </div>
          )}
          {editSuccess && (
            <div style={{ marginBottom: 'var(--space-4)', padding: '10px 14px', borderRadius: 'var(--radius-md)', background: '#dcfce7', color: '#166534', fontSize: 'var(--font-size-sm)', fontWeight: 600 }}>
              {editSuccess}
            </div>
          )}

          <form onSubmit={onSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label htmlFor="edit-tab-name">Full Name *</label>
                <input
                  type="text"
                  id="edit-tab-name"
                  className="form-input"
                  required
                  value={editForm.name}
                  onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-tab-email">Email Address</label>
                <input
                  type="email"
                  id="edit-tab-email"
                  className="form-input"
                  disabled
                  value={userEmail}
                  style={{ backgroundColor: 'var(--color-bg-secondary)', cursor: 'not-allowed', opacity: 0.85 }}
                />
                <span style={{ fontSize: '11px', color: 'var(--color-text-secondary)', marginTop: '3px', display: 'block' }}>
                  Email cannot be changed directly
                </span>
              </div>

              <div className="form-group">
                <label htmlFor="edit-tab-phone">Phone Number</label>
                <input
                  type="tel"
                  id="edit-tab-phone"
                  className="form-input"
                  placeholder="+91 98765 43210"
                  value={editForm.phone}
                  onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label htmlFor="edit-tab-city">City / Location</label>
                <input
                  type="text"
                  id="edit-tab-city"
                  className="form-input"
                  placeholder="e.g. Chandigarh, Mohali, Panchkula, Ludhiana"
                  value={editForm.city}
                  onChange={(e) => setEditForm((f) => ({ ...f, city: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginTop: 'var(--space-4)' }}>
              <label htmlFor="edit-tab-bio">Bio / About You</label>
              <textarea
                id="edit-tab-bio"
                className="form-textarea"
                rows="3"
                placeholder="Tell the community about yourself and what causes you care about..."
                value={editForm.bio}
                onChange={(e) => setEditForm((f) => ({ ...f, bio: e.target.value }))}
              />
            </div>

            <div style={{ background: 'var(--color-bg-secondary)', padding: 'var(--space-4)', borderRadius: 'var(--radius-lg)', marginTop: 'var(--space-4)', border: '1px solid var(--color-border)' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', cursor: 'pointer', fontWeight: 600, margin: 0 }}>
                <input
                  type="checkbox"
                  checked={editForm.isVolunteer}
                  onChange={(e) => setEditForm((f) => ({ ...f, isVolunteer: e.target.checked }))}
                  style={{ width: '18px', height: '18px', accentColor: 'var(--color-primary)' }}
                />
                <span>Active Volunteer Network Member</span>
              </label>
              <p style={{ margin: '4px 0 0 28px', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
                Enable this to receive alerts about local community food &amp; clothing distribution drives.
              </p>

              {editForm.isVolunteer && (
                <div style={{ marginTop: 'var(--space-3)', marginLeft: '28px' }}>
                  <label htmlFor="edit-tab-avail" style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
                    Volunteer Availability:
                  </label>
                  <select
                    id="edit-tab-avail"
                    className="form-input"
                    style={{ maxWidth: '260px', padding: '6px 10px', fontSize: 'var(--font-size-sm)' }}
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)', marginTop: 'var(--space-6)' }}>
              <button type="button" className="btn btn-secondary" onClick={onCancel}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={editLoading}>
                {editLoading ? 'Saving Changes…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      </div>

      {onOpenDeleteAccount && (
        <div
          className="card"
          style={{
            maxWidth: '780px',
            margin: 'var(--space-6) auto 0',
            borderColor: 'var(--color-error-border, #FECACA)'
          }}
        >
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-4)', flexWrap: 'wrap' }}>
              <div style={{ maxWidth: '520px' }}>
                <h3 style={{ margin: 0, fontSize: 'var(--font-size-lg)', color: 'var(--color-error, #DC2626)' }}>
                  Delete Account
                </h3>
                <p style={{ color: 'var(--color-text-secondary)', margin: '4px 0 0 0', fontSize: 'var(--font-size-sm)' }}>
                  Permanently remove your profile, donation records, and volunteer history from local storage. This action cannot be undone.
                </p>
              </div>
              <button type="button" className="btn btn-danger" onClick={onOpenDeleteAccount}>
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
