// LogVolunteerHoursModal.jsx — Lazy-loaded modal for logging volunteer service hours
import { volunteerActivities } from '../../data/appData';
import { isCancelledDrive, resolveScheduledDriveHours } from '../../api';

export default function LogVolunteerHoursModal({
  volSub,
  logForm,
  setLogForm,
  logError,
  logLoading,
  onSubmit,
  onClose
}) {
  const activeUpcoming = (volSub?.upcomingDrives || []).filter(
    (d) => d.status !== 'Attended' && !isCancelledDrive(d)
  );
  const zeroHourAttended = (volSub?.attendedDrives || []).filter((d) => {
    if (isCancelledDrive(d) || Number(d.hoursLogged) > 0) return false;
    return !activeUpcoming.some(
      (u) => (u.id && d.driveId && String(u.id) === String(d.driveId)) || (u.title && d.driveTitle && u.title === d.driveTitle)
    );
  });
  const eligibleDriveOptions = [
    ...activeUpcoming.map((d) => ({
      key: `up-${d.id ?? d.title}`,
      id: d.id,
      title: d.title,
      date: d.scheduledDate || (!String(d.date || '').trim().toLowerCase().startsWith('every') ? String(d.date || '').slice(0, 10) : ''),
      location: d.location || 'Chandigarh Tricity',
      organizer: d.organizer || d.organiser || 'iVolunteer Social Welfare Network',
      upcomingMatch: d,
      catalogMatch: volunteerActivities.find((a) => (d.id && a.id === d.id) || a.title === d.title) || null
    })),
    ...zeroHourAttended.map((d) => ({
      key: `att-${d.driveId ?? d.driveTitle}-${d.date || ''}`,
      id: d.driveId,
      title: d.driveTitle,
      date: d.date || '',
      location: d.location || 'Chandigarh Tricity',
      organizer: d.organizer || 'iVolunteer Social Welfare Network',
      upcomingMatch: null,
      catalogMatch: volunteerActivities.find((a) => (d.driveId && a.id === d.driveId) || a.title === d.driveTitle) || null
    }))
  ];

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
          <h3 style={{ margin: 0, fontSize: '1.25rem' }}>Log Volunteer Hours</h3>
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
              Select Registered Drive *
            </label>
            <select
              className="form-select"
              style={{ marginBottom: 8 }}
              value={logForm.driveTitle}
              onChange={(e) => {
                const title = e.target.value;
                const selOption = eligibleDriveOptions.find((opt) => opt.title === title);
                const scheduledHours = selOption
                  ? resolveScheduledDriveHours(selOption.upcomingMatch, selOption.catalogMatch)
                  : null;
                setLogForm((prev) => ({
                  ...prev,
                  driveId: selOption?.id ?? '',
                  driveTitle: title,
                  driveDate: selOption?.date || '',
                  hours: scheduledHours ? String(scheduledHours) : '',
                  location: selOption ? selOption.location : prev.location,
                  organizer: selOption ? selOption.organizer : prev.organizer
                }));
              }}
              required
            >
              <option value="">
                {eligibleDriveOptions.length > 0
                  ? 'Select one of your registered drives...'
                  : 'No eligible registered drives found — RSVP for a drive first'}
              </option>
              {activeUpcoming.length > 0 && (
                <optgroup label="Your Registered Drives">
                  {activeUpcoming.map((d) => (
                    <option key={`up-${d.id ?? d.title}`} value={d.title}>
                      {d.title} ({d.organizer || d.organiser})
                    </option>
                  ))}
                </optgroup>
              )}
              {zeroHourAttended.length > 0 && (
                <optgroup label="Attended Drives Awaiting Hours">
                  {zeroHourAttended.map((d) => (
                    <option key={`att-${d.driveId ?? d.driveTitle}-${d.date || ''}`} value={d.driveTitle}>
                      {d.driveTitle} ({d.date || 'Attended'})
                    </option>
                  ))}
                </optgroup>
              )}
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
                max="12"
                placeholder="e.g. 2.5"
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
            <button type="submit" className="btn btn-primary btn-sm" disabled={logLoading || eligibleDriveOptions.length === 0}>
              {logLoading ? 'Saving…' : 'Save Volunteer Hours'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
