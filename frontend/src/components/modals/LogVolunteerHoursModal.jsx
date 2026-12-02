// LogVolunteerHoursModal.jsx — Lazy-loaded modal for logging volunteer service hours
import { volunteerActivities } from '../../data/appData';

export default function LogVolunteerHoursModal({
  volSub,
  logForm,
  setLogForm,
  logError,
  logLoading,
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
        style={{
          maxWidth: 540,
          width: '100%',
          padding: 'var(--space-8)',
          borderRadius: 'var(--radius-xl)',
          background: 'var(--surface-card)',
          color: 'var(--color-text)',
          position: 'relative',
          boxShadow: 'var(--shadow-xl)',
          border: '1px solid var(--color-border)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Log Volunteer Hours</h3>
            <p style={{ margin: '4px 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)' }}>
              Log your service hours to track your contribution and earn achievement badges.
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', color: 'var(--color-text-secondary)' }}
          >
            ×
          </button>
        </div>

        {logError && (
          <div style={{ padding: '8px 12px', background: 'rgba(239, 68, 68, 0.15)', color: '#EF4444', border: '1px solid #EF4444', borderRadius: 'var(--radius-md)', fontSize: 'var(--font-size-xs)', marginBottom: 'var(--space-4)' }}>
            {logError}
          </div>
        )}

        <form onSubmit={onSubmit}>
          <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
            <label style={{ display: 'block', fontSize: 'var(--font-size-xs)', fontWeight: 600, marginBottom: 4 }}>
              Select Registered or Verified Community Drive *
            </label>
            <select
              className="form-select"
              style={{ marginBottom: 8 }}
              value={logForm.driveTitle}
              onChange={(e) => {
                const selUpcoming = (volSub?.upcomingDrives || []).find((d) => d.title === e.target.value);
                const sel = selUpcoming || volunteerActivities.find((a) => a.title === e.target.value);
                setLogForm((prev) => ({
                  ...prev,
                  driveTitle: e.target.value,
                  location: sel ? sel.location : prev.location,
                  organizer: sel ? (sel.organiser || sel.organizer) : prev.organizer
                }));
              }}
              required
            >
              <option value="">Select a community drive from the verified list...</option>
              {volSub?.upcomingDrives?.length > 0 && (
                <optgroup label="Your Registered Drives">
                  {volSub.upcomingDrives.map((d, idx) => (
                    <option key={`up-${idx}`} value={d.title}>
                      {d.title} ({d.organizer || d.organiser})
                    </option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Verified Community Drives">
                {volunteerActivities.map((a) => (
                  <option key={a.id} value={a.title}>
                    {a.title} ({a.organiser})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-3)', marginBottom: 'var(--space-4)' }}>
            <div className="form-group">
              <label style={{ display: 'block', fontSize: 'var(--font-size-xs)', fontWeight: 600, marginBottom: 4 }}>
                Hours Contributed *
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                max="24"
                className="form-input"
                value={logForm.hours}
                onChange={(e) => setLogForm((f) => ({ ...f, hours: e.target.value }))}
                required
              />
            </div>

            <div className="form-group">
              <label style={{ display: 'block', fontSize: 'var(--font-size-xs)', fontWeight: 600, marginBottom: 4 }}>
                Location / Venue
              </label>
              <input
                type="text"
                className="form-input"
                placeholder="Chandigarh Tricity"
                value={logForm.location}
                onChange={(e) => setLogForm((f) => ({ ...f, location: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: 'var(--space-6)' }}>
            <label style={{ display: 'block', fontSize: 'var(--font-size-xs)', fontWeight: 600, marginBottom: 4 }}>
              Host / Organizing Body
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g. Tammana NGO / Yuvsatta"
              value={logForm.organizer}
              onChange={(e) => setLogForm((f) => ({ ...f, organizer: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={logLoading}>
              {logLoading ? 'Saving…' : 'Save Volunteer Hours'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
