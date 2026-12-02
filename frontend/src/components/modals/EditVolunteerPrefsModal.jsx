// EditVolunteerPrefsModal.jsx — Lazy-loaded modal for editing volunteer preferences
const INTEREST_OPTIONS = [
  { val: 'foodDrive', label: 'Food Drives' },
  { val: 'clothingDrive', label: 'Winter Clothes' },
  { val: 'teaching', label: 'Teaching Children' },
  { val: 'elderCare', label: 'Elder Care' },
  { val: 'cleanup', label: 'Eco & Animal Care' }
];

export default function EditVolunteerPrefsModal({
  volPrefForm,
  setVolPrefForm,
  volPrefError,
  volPrefLoading,
  onSubmit,
  onClose
}) {
  return (
    <div
      className="modal-overlay visible"
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(11, 17, 32, 0.8)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1500,
        padding: 'var(--space-4)'
      }}
      onClick={onClose}
    >
      <div
        className="modal-card"
        style={{ maxWidth: 540, width: '100%', background: 'var(--surface-card)', borderRadius: 'var(--radius-xl)', padding: 'var(--space-6)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
          <h3 style={{ margin: 0 }}>Edit Volunteer Preferences</h3>
          <button type="button" className="modal-close" onClick={onClose}>×</button>
        </div>

        {volPrefError && (
          <div style={{ marginBottom: 'var(--space-3)', padding: '8px 12px', borderRadius: 'var(--radius-md)', background: '#fee2e2', color: '#991b1b', fontSize: 'var(--font-size-sm)' }}>
            {volPrefError}
          </div>
        )}

        <form onSubmit={onSubmit}>
          <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
            <label htmlFor="pref-avail" style={{ fontWeight: 600, display: 'block', marginBottom: 'var(--space-2)' }}>
              Your Availability
            </label>
            <select
              id="pref-avail"
              className="form-select"
              value={volPrefForm.availability}
              onChange={(e) => setVolPrefForm((f) => ({ ...f, availability: e.target.value }))}
            >
              <option value="weekends">Weekends Only</option>
              <option value="weekdays">Weekdays</option>
              <option value="both">Both Weekdays &amp; Weekends</option>
              <option value="flexible">Flexible / Any Time</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
            <label style={{ fontWeight: 600, display: 'block', marginBottom: 'var(--space-2)' }}>
              Causes &amp; Activities You Wish to Support
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 'var(--space-2)' }}>
              {INTEREST_OPTIONS.map(({ val, label }) => {
                const selected = volPrefForm.interests.includes(val);
                return (
                  <button
                    type="button"
                    key={val}
                    onClick={() => {
                      setVolPrefForm((f) => {
                        const updated = f.interests.includes(val)
                          ? f.interests.filter((x) => x !== val)
                          : [...f.interests, val];
                        return { ...f, interests: updated };
                      });
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '8px 12px',
                      borderRadius: 'var(--radius-md)',
                      border: `1.5px solid ${selected ? 'var(--color-primary)' : 'var(--color-border)'}`,
                      background: selected ? 'var(--color-primary-bg)' : 'var(--surface-card)',
                      color: selected ? 'var(--color-primary-dark)' : 'var(--color-text)',
                      fontWeight: selected ? 600 : 500,
                      fontSize: 'var(--font-size-xs)',
                      cursor: 'pointer'
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 'var(--space-6)' }}>
            <label htmlFor="pref-skills" style={{ fontWeight: 600, display: 'block', marginBottom: 'var(--space-2)' }}>
              Skills Offered (comma-separated)
            </label>
            <input
              type="text"
              id="pref-skills"
              className="form-input"
              placeholder="e.g. First Aid, Community Outreach, Teaching"
              value={volPrefForm.skills}
              onChange={(e) => setVolPrefForm((f) => ({ ...f, skills: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={volPrefLoading}>
              {volPrefLoading ? 'Saving…' : 'Save Preferences'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
