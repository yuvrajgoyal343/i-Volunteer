// api.js — Zero-database browser in-memory API client
// Replaces external MySQL backend with self-contained in-memory mock data.

'use strict';

import { volunteerActivities } from '../data/appData';
import { dedupeDonations, getVolunteerContributionStats } from '../utils/printableExport';
import { clearWelcomeEmailThrottle } from './emailService';

/* ─── Seed Data (Real Chandigarh Tricity & Punjab) ─── */
// NOTE: Passwords below are stored in plaintext for client-side demo purposes only.
// This is a zero-database mock architecture and is not intended for real-world authentication.
const INITIAL_USERS = [
  {
    id: 1,
    name: 'Amanpreet Singh',
    email: 'demo@ivolunteer.org',
    password: 'password123',
    phone: '+91 98140 76543',
    city: 'Chandigarh',
    bio: 'Dedicated community volunteer supporting food drives, child education, and winter warmth campaigns across Chandigarh Tricity.',
    isVolunteer: true,
    joinedDate: 'March 2026',
    volunteerSubProfile: {
      volunteerId: 'VOL-2026-1042',
      status: 'Active Volunteer',
      joinedDate: '2026-03-15',
      hoursContributed: 9.5,
      drivesAttended: 2,
      availability: 'weekends',
      interests: ['foodDrive', 'clothingDrive', 'teaching'],
      skills: ['Community Outreach', 'Logistics Coordination', 'First Aid'],
      badges: [
        { name: 'First Drive', icon: '', desc: 'Attended first community drive' },
        { name: 'Community Star', icon: '', desc: 'Completed over 25 volunteer hours' },
        { name: 'Tricity Champion', icon: '', desc: 'Active volunteer in Chandigarh & Punjab region' }
      ],
      upcomingDrives: [
        {
          id: 2,
          title: 'Weekend Langar & Rations Drive at PGI',
          date: '2027-01-24',
          status: 'Confirmed',
          role: 'Distribution Coordinator',
          location: 'Outside PGIMER Emergency & GMCH 32, Chandigarh',
          organizer: 'Sri Guru Granth Sahib Sewa Society (Tera Hi Tera)'
        }
      ],
      attendedDrives: [
        {
          driveId: 1,
          driveTitle: 'Sukhna Lake Eco-Cleanup & Tree Plantation',
          date: '2026-08-16',
          location: 'Sukhna Lake & Nature Reserve, Sector 1, Chandigarh',
          organizer: 'Yuvsatta & Chandigarh Eco-Volunteers',
          hoursLogged: 4.5
        },
        {
          driveId: 3,
          driveTitle: 'Winter Warmth Collection & Distribution Camp',
          date: '2026-08-28',
          location: 'Sector 17 Plaza & Dhanas Colony, Chandigarh',
          organizer: 'Tammana NGO',
          hoursLogged: 5.0
        }
      ]
    }
  },
  {
    id: 2,
    name: 'Harleen Kaur',
    email: 'harleen@example.com',
    password: 'password123',
    phone: '+91 98722 11234',
    city: 'Mohali',
    bio: 'Active donor contributing seasonal clothing, medical supplies, and school textbooks for underprivileged students in Tricity.',
    isVolunteer: false,
    joinedDate: 'April 2026',
    volunteerSubProfile: null
  }
];

const INITIAL_DONATIONS = [
  {
    id: 101,
    userId: 1,
    donationRef: 'DON-20260815-402',
    type: 'clothes',
    description: 'Warm woollen sweaters, winter jackets and thermal blankets for children',
    quantity: '2 boxes (approx 20 items)',
    pickupAddress: 'House No. 1420, Sector 35-C, Chandigarh',
    ngoId: 2,
    ngoName: 'Bal Niketan Children Home',
    status: 'delivered',
    date: '2026-08-15',
    lastUpdated: '2026-08-18'
  },
  {
    id: 102,
    userId: 1,
    donationRef: 'DON-20260828-819',
    type: 'food',
    description: 'Bags of wheat flour (Atta), Basmati rice, pulses, and mustard oil',
    quantity: '25 kg grocery kit',
    pickupAddress: 'Flat 502, Ivory Towers, Sector 70, Mohali',
    ngoId: 3,
    ngoName: 'Sri Guru Granth Sahib Sewa Society (Tera Hi Tera)',
    status: 'pickedUp',
    date: '2026-08-28',
    lastUpdated: '2026-08-30'
  },
  {
    id: 103,
    userId: 1,
    donationRef: 'DON-20260902-154',
    type: 'books',
    description: 'CBSE Class 8-10 Science & Math textbooks and blank notebooks',
    quantity: '20 textbooks & stationery kit',
    pickupAddress: 'House No. 312, Sector 15, Panchkula',
    ngoId: 1,
    ngoName: 'Tammana NGO',
    status: 'requested',
    date: '2026-09-02',
    lastUpdated: '2026-09-02'
  }
];

let currentToken = null;

/* ─── localStorage Keys ─── */
const LS_USERS = 'ivolunteer_users_v2';
const LS_DONATIONS = 'ivolunteer_donations_v2';
const LS_DELETED_DEMO_USER_IDS = 'ivolunteer_deleted_demo_user_ids';
const LEGACY_USER_KEYS = ['ivolunteer_mock_users_v2', 'ivolunteer_mock_users', 'ivolunteer_users'];
const LEGACY_DONATION_KEYS = ['ivolunteer_mock_donations_v2', 'ivolunteer_mock_donations', 'ivolunteer_donations'];

function getDeletedDemoUserIds() {
  try {
    const raw = localStorage.getItem(LS_DELETED_DEMO_USER_IDS);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function removeMatchingRecordsFromKeys(keys, predicate) {
  keys.forEach((key) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        localStorage.setItem(key, JSON.stringify(parsed.filter(predicate)));
      }
    } catch { /* ignore storage errors */ }
  });
}

/* ─── Seed-once helpers with automatic legacy migration ─── */
function seedUsersOnce() {
  try {
    let users = [];
    const raw = localStorage.getItem(LS_USERS);
    const deletedDemoIds = getDeletedDemoUserIds();
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) users = parsed;
      } catch {}
    }

    // Automatically migrate any users from legacy storage keys (e.g. ivolunteer_mock_users_v2)
    LEGACY_USER_KEYS.forEach(key => {
      try {
        const legacyRaw = localStorage.getItem(key);
        if (legacyRaw) {
          const legacyUsers = JSON.parse(legacyRaw);
          if (Array.isArray(legacyUsers)) {
            legacyUsers.forEach(lu => {
              if (
                lu &&
                lu.email &&
                !deletedDemoIds.includes(lu.id) &&
                !users.some(u => u.email?.toLowerCase() === lu.email.toLowerCase())
              ) {
                users.push(lu);
              }
            });
          }
        }
      } catch {}
    });

    const availableInitialUsers = INITIAL_USERS.filter((iu) => !deletedDemoIds.includes(iu.id));
    if (!users.length && raw === null) {
      users = JSON.parse(JSON.stringify(availableInitialUsers));
    } else {
      // Ensure non-deleted initial demo users exist if not present
      availableInitialUsers.forEach(iu => {
        if (!users.some(u => u.id === iu.id || u.email?.toLowerCase() === iu.email.toLowerCase())) {
          users.push(iu);
        }
      });
    }

    // Fix demo user upcoming drive status/date if missing & sync stats consistently
    users.forEach(u => {
      if (u.id === 1 && u.volunteerSubProfile?.upcomingDrives?.[0] && !u.volunteerSubProfile.upcomingDrives[0].status) {
        u.volunteerSubProfile.upcomingDrives[0].status = 'Confirmed';
        u.volunteerSubProfile.upcomingDrives[0].date = '2027-01-24';
      }
      if (u.volunteerSubProfile) {
        syncVolunteerStats(u.volunteerSubProfile);
      }
    });

    localStorage.setItem(LS_USERS, JSON.stringify(users));
    localStorage.setItem('ivolunteer_mock_users_v2', JSON.stringify(users));
  } catch { /* storage blocked */ }
}

function seedDonationsOnce() {
  try {
    let donations = [];
    const raw = localStorage.getItem(LS_DONATIONS);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) donations = parsed;
      } catch {}
    }

    LEGACY_DONATION_KEYS.forEach(key => {
      try {
        const legacyRaw = localStorage.getItem(key);
        if (legacyRaw) {
          const legacyDonations = JSON.parse(legacyRaw);
          if (Array.isArray(legacyDonations)) {
            legacyDonations.forEach(ld => {
              if (
                ld &&
                ld.id &&
                !donations.some(d => d.id === ld.id || (ld.donationRef && d.donationRef === ld.donationRef))
              ) {
                donations.push(ld);
              }
            });
          }
        }
      } catch {}
    });

    if (!donations.length && raw === null) {
      donations = JSON.parse(JSON.stringify(INITIAL_DONATIONS));
    }

    localStorage.setItem(LS_DONATIONS, JSON.stringify(donations));
    localStorage.setItem('ivolunteer_mock_donations_v2', JSON.stringify(donations));
  } catch { /* storage blocked */ }
}

// Run once at module load
seedUsersOnce();
seedDonationsOnce();

export function setToken(token, remember = true) {
  currentToken = token;
  try {
    if (token) {
      if (remember) {
        localStorage.setItem('ivolunteer_token', token);
        localStorage.setItem('iv_token', token);
        sessionStorage.removeItem('ivolunteer_token');
        sessionStorage.removeItem('iv_token');
      } else {
        sessionStorage.setItem('ivolunteer_token', token);
        sessionStorage.setItem('iv_token', token);
        localStorage.removeItem('ivolunteer_token');
        localStorage.removeItem('iv_token');
      }
    } else {
      localStorage.removeItem('ivolunteer_token');
      localStorage.removeItem('iv_token');
      sessionStorage.removeItem('ivolunteer_token');
      sessionStorage.removeItem('iv_token');
    }
  } catch {}
}

export function clearToken() {
  currentToken = null;
  try {
    localStorage.removeItem('ivolunteer_token');
    localStorage.removeItem('iv_token');
    sessionStorage.removeItem('ivolunteer_token');
    sessionStorage.removeItem('iv_token');
  } catch {}
}

export function getToken() {
  if (!currentToken) {
    try {
      currentToken =
        localStorage.getItem('ivolunteer_token') ||
        localStorage.getItem('iv_token') ||
        sessionStorage.getItem('ivolunteer_token') ||
        sessionStorage.getItem('iv_token') ||
        null;
    } catch {
      currentToken = null;
    }
  }
  return currentToken;
}

/* ─── localStorage Storage Helpers ─── */
function getStoredUsers() {
  try {
    const raw = localStorage.getItem(LS_USERS) || localStorage.getItem('ivolunteer_mock_users_v2');
    return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(INITIAL_USERS));
  } catch {
    return JSON.parse(JSON.stringify(INITIAL_USERS));
  }
}

function saveStoredUsers(users) {
  try {
    localStorage.setItem(LS_USERS, JSON.stringify(users));
    localStorage.setItem('ivolunteer_mock_users_v2', JSON.stringify(users));
  } catch { /* storage full or blocked */ }
}

function getStoredDonations() {
  try {
    const raw = localStorage.getItem(LS_DONATIONS) || localStorage.getItem('ivolunteer_mock_donations_v2');
    return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(INITIAL_DONATIONS));
  } catch {
    return JSON.parse(JSON.stringify(INITIAL_DONATIONS));
  }
}

function saveStoredDonations(donations) {
  try {
    localStorage.setItem(LS_DONATIONS, JSON.stringify(donations));
    localStorage.setItem('ivolunteer_mock_donations_v2', JSON.stringify(donations));
  } catch { /* storage full or blocked */ }
}

function getCurrentUserId() {
  const token = getToken();
  if (!token) return null;
  const match = token.match(/^mock_token_(\d+)/);
  if (!match) return null;
  const id = parseInt(match[1], 10);
  const users = getStoredUsers();
  return users.some(u => u.id === id) ? id : null;
}

function createError(message, status = 400) {
  const err = new Error(message);
  err.response = {
    status,
    data: { error: message }
  };
  return err;
}

function delay(ms = 120) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateDonationRef() {
  return 'DON-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
}

function generateVolunteerId() {
  return 'VOL-2026-' + Math.floor(1000 + Math.random() * 9000);
}

function formatLocalDate(dateObj) {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayStr() {
  return formatLocalDate(new Date());
}

function isRecurringDate(dateValue) {
  return typeof dateValue === 'string' && dateValue.trim().toLowerCase().startsWith('every');
}

function parseTimeToMinutes(raw) {
  if (!raw) return null;
  const match = String(raw).trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const mins = match[2] ? parseInt(match[2], 10) : 0;
  const meridiem = match[3] ? match[3].toUpperCase() : null;
  if (mins < 0 || mins > 59) return null;
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    if (meridiem === 'PM' && hours !== 12) hours += 12;
  } else if (hours < 0 || hours > 23) {
    return null;
  }
  return hours * 60 + mins;
}

function extractTimeRangeMinutes(text) {
  if (typeof text !== 'string') return null;
  const rangeMatch = text.match(/(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)\s*[-–to]+\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)/i);
  if (!rangeMatch) return null;
  const startRaw = rangeMatch[1].trim();
  const endRaw = rangeMatch[2].trim();
  if (!startRaw.includes(':') && !/AM|PM/i.test(startRaw) && !endRaw.includes(':') && !/AM|PM/i.test(endRaw)) {
    return null;
  }
  const startMins = parseTimeToMinutes(startRaw);
  const endMins = parseTimeToMinutes(endRaw);
  if (startMins === null || endMins === null) return null;
  return { startMins, endMins };
}

function extractEndMinutesFromSource(src) {
  if (!src || typeof src !== 'object') return null;
  if (src.scheduledEndTime) {
    const mins = parseTimeToMinutes(src.scheduledEndTime);
    if (mins !== null) return mins;
  }
  if (src.endTime) {
    const mins = parseTimeToMinutes(src.endTime);
    if (mins !== null) return mins;
  }
  const range = extractTimeRangeMinutes(src.time) || extractTimeRangeMinutes(src.date);
  if (range) return range.endMins;
  if (typeof src.time === 'string') {
    const single = parseTimeToMinutes(src.time);
    if (single !== null) return single;
  }
  return null;
}

function formatMinutesAsHHMM(mins) {
  if (!Number.isFinite(mins)) return null;
  const wrapped = ((mins % (24 * 60)) + (24 * 60)) % (24 * 60);
  const h = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const m = String(wrapped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function resolveScheduledDriveHours(driveMatch, catalogDrive) {
  const explicitCandidates = [
    driveMatch?.durationHours,
    driveMatch?.hours,
    catalogDrive?.durationHours,
    catalogDrive?.hours
  ];
  for (const val of explicitCandidates) {
    if (val !== undefined && val !== null && val !== '' && typeof val !== 'boolean') {
      const n = Number(val);
      if (Number.isFinite(n) && n > 0 && n <= 12) return Math.round(n * 10) / 10;
    }
  }
  const range =
    extractTimeRangeMinutes(driveMatch?.time) ||
    extractTimeRangeMinutes(driveMatch?.date) ||
    extractTimeRangeMinutes(catalogDrive?.time) ||
    extractTimeRangeMinutes(catalogDrive?.date);
  if (range) {
    let diff = range.endMins - range.startMins;
    if (diff <= 0) diff += 24 * 60;
    const hrs = Math.round((diff / 60) * 10) / 10;
    if (hrs > 0 && hrs <= 12) return hrs;
  }
  return null;
}

function computeRecurringNextSchedule(dateStr, now = new Date()) {
  if (!isRecurringDate(dateStr)) return { scheduledDate: null, scheduledEndTime: null };
  const lower = dateStr.toLowerCase();
  const range = extractTimeRangeMinutes(dateStr);
  let endMins = range ? range.endMins : null;
  if (endMins === null) {
    if (lower.includes('morning')) endMins = 12 * 60;
    else if (lower.includes('afternoon')) endMins = 16 * 60;
    else if (lower.includes('evening')) endMins = 20 * 60;
    else if (lower.includes('night')) endMins = 22 * 60;
  }

  const dayMap = {
    sunday: 0,
    monday: 1,
    tuesday: 2,
    wednesday: 3,
    thursday: 4,
    friday: 5,
    saturday: 6
  };
  const targetDays = Object.entries(dayMap)
    .filter(([name]) => lower.includes(name))
    .map(([, idx]) => idx);

  const nowMins = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset <= 7; offset += 1) {
    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const matchesDay = targetDays.length === 0 || targetDays.includes(candidate.getDay());
    if (!matchesDay) continue;
    if (offset === 0 && endMins !== null && nowMins >= endMins) continue;
    return {
      scheduledDate: formatLocalDate(candidate),
      scheduledEndTime: endMins !== null ? formatMinutesAsHHMM(endMins) : null
    };
  }

  const fallback = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return {
    scheduledDate: formatLocalDate(fallback),
    scheduledEndTime: endMins !== null ? formatMinutesAsHHMM(endMins) : null
  };
}

export function isCancelledDrive(...sources) {
  return sources.some((src) => {
    if (!src || typeof src !== 'object') return false;
    const status = String(src.status || '').trim().toLowerCase();
    return status === 'cancelled' || status === 'canceled' || Boolean(src.cancelled || src.isCancelled);
  });
}

export function hasScheduledDriveEnded(driveMatch, catalogDrive, now = new Date()) {
  const effectiveDate = driveMatch?.scheduledDate || driveMatch?.date || catalogDrive?.date;
  const today = formatLocalDate(now);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const isoSource = [driveMatch?.endAt, driveMatch?.date, catalogDrive?.endAt, catalogDrive?.date].find(
    (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v.trim())
  );
  if (isoSource) {
    const dt = new Date(isoSource.trim());
    if (!Number.isNaN(dt.getTime())) {
      if (now.getTime() < dt.getTime()) {
        return { ended: false, reason: "This drive hasn't taken place yet." };
      }
      return { ended: true };
    }
  }

  const endMins = extractEndMinutesFromSource(driveMatch) ?? extractEndMinutesFromSource(catalogDrive);

  if (typeof effectiveDate === 'string') {
    const dateMatch = effectiveDate.trim().match(/^(\d{4}-\d{2}-\d{2})/);
    if (dateMatch) {
      const datePart = dateMatch[1];
      if (datePart > today) {
        return { ended: false, reason: "This drive hasn't taken place yet." };
      }
      if (datePart === today && endMins !== null && nowMins < endMins) {
        return { ended: false, reason: 'Attendance can only be marked after the scheduled drive has ended.' };
      }
      return { ended: true };
    }
  }

  if (driveMatch && endMins !== null && nowMins < endMins) {
    return { ended: false, reason: 'Attendance can only be marked after the scheduled drive has ended.' };
  }

  return { ended: true };
}

function isDriveSameIdentifier(entry, driveId, driveTitle) {
  if (!entry || typeof entry !== 'object') return false;
  const entryId = entry.id ?? entry.driveId;
  const entryTitle = String(entry.title ?? entry.driveTitle ?? '').trim().toLowerCase();
  const targetTitle = String(driveTitle || '').trim().toLowerCase();
  if (driveId !== undefined && driveId !== null && entryId !== undefined && entryId !== null && Number(entryId) === Number(driveId)) {
    return true;
  }
  return Boolean(targetTitle && entryTitle && entryTitle === targetTitle);
}

function dedupeAttendedHistory(attendedDrives) {
  if (!Array.isArray(attendedDrives)) return [];
  const seen = new Set();
  const result = [];
  for (const entry of attendedDrives) {
    if (!entry || typeof entry !== 'object') continue;
    const status = String(entry.status || '').trim().toLowerCase();
    if (status === 'cancelled' || status === 'canceled' || entry.cancelled || entry.isCancelled) continue;
    const driveKey = String(entry.driveId ?? entry.driveTitle ?? entry.title ?? '').trim().toLowerCase();
    const dateKey = String(entry.date || '').trim();
    if (!driveKey) continue;
    const dedupeKey = `${driveKey}::${dateKey}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    result.push(entry);
  }
  return result;
}

function syncVolunteerStats(sub) {
  if (!sub || typeof sub !== 'object') return sub;
  const cleanedAttended = dedupeAttendedHistory(sub.attendedDrives);
  sub.attendedDrives = cleanedAttended;
  const stats = getVolunteerContributionStats(sub);
  sub.hoursContributed = stats.totalHours;
  sub.drivesAttended = cleanedAttended.length;
  return sub;
}

function awardVolunteerBadges(sub) {
  const badgesBefore = sub.badges || [];
  const nextBadges = [...badgesBefore];
  const hasBadge = (name) => nextBadges.some(b => b.name === name);
  const stats = getVolunteerContributionStats(sub);
  const completedCount = stats.completedDrivesCount;
  const totalHours = stats.totalHours;

  if (completedCount >= 1 && totalHours > 0 && !hasBadge('First Drive')) {
    nextBadges.push({ name: 'First Drive', icon: '', desc: 'Attended your first community volunteer drive!' });
  }
  if (totalHours >= 5 && !hasBadge('Community Helper')) {
    nextBadges.push({ name: 'Community Helper', icon: '', desc: 'Logged 5+ volunteer hours on iVolunteer.' });
  }
  if (completedCount >= 5 && !hasBadge('Drive Regular')) {
    nextBadges.push({ name: 'Drive Regular', icon: '', desc: 'Attended 5 drives — a reliable iVolunteer!' });
  }
  if (completedCount >= 10 && !hasBadge('Drive Pro')) {
    nextBadges.push({ name: 'Drive Pro', icon: '', desc: '10+ drives attended — true dedication!' });
  }
  if (totalHours >= 25 && !hasBadge('Community Star')) {
    nextBadges.push({ name: 'Community Star', icon: '', desc: 'Completed over 25 volunteer hours — outstanding commitment!' });
  }
  if (totalHours >= 50 && !hasBadge('Tricity Champion')) {
    nextBadges.push({ name: 'Tricity Champion', icon: '', desc: 'An exceptional 50+ hours contributed across the Tricity!' });
  }

  sub.badges = nextBadges;
  return {
    badges: nextBadges,
    newBadgesEarned: nextBadges.length - badgesBefore.length
  };
}

function joinedMonthStr() {
  return new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

/* ─── Mock API Object ─── */
const api = {
  // Support interceptor stubs for backward compatibility
  interceptors: {
    request: { use: () => {} },
    response: { use: () => {} }
  },

  async get(url) {
    await delay();
    const cleanUrl = url.replace(/^\/api/, '');

    // Health check
    if (cleanUrl === '/health') {
      return { data: { status: 'ok', engine: 'in-memory-mock', time: new Date().toISOString() } };
    }

    // Profile endpoint
    if (cleanUrl === '/profile') {
      const userId = getCurrentUserId();
      if (!userId) {
        clearToken();
        throw createError('No token provided.', 401);
      }

      const users = getStoredUsers();
      const user = users.find((u) => u.id === userId);
      if (!user) {
        clearToken();
        throw createError('User not found.', 404);
      }

      if (user.volunteerSubProfile) {
        syncVolunteerStats(user.volunteerSubProfile);
      }
      const { password: _, ...safeUser } = user;
      return { data: safeUser };
    }

    // Donations endpoint
    if (cleanUrl === '/donations') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const donations = getStoredDonations();
      const userDonations = dedupeDonations(donations.filter((d) => d.userId === userId))
        .sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0) || (b.id || 0) - (a.id || 0));

      return { data: userDonations };
    }

    throw createError(`Not Found: GET ${url}`, 404);
  },

  async post(url, body = {}) {
    await delay();
    const cleanUrl = url.replace(/^\/api/, '');

    // Register
    if (cleanUrl === '/auth/register') {
      const { name, email, password, phone = '', city = '', isVolunteer = false } = body;
      const trimmedEmail = typeof email === 'string' ? email.trim() : '';

      if (!name || !trimmedEmail || !password) {
        throw createError('Name, email, and password are required.', 400);
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
        throw createError('Invalid email address.', 400);
      }
      if (password.length < 6) {
        throw createError('Password must be at least 6 characters.', 400);
      }

      const users = getStoredUsers();
      const lowerEmail = trimmedEmail.toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === lowerEmail)) {
        throw createError('An account with this email already exists.', 409);
      }

      const newId = Date.now();
      const joinedDate = joinedMonthStr();

      let volunteerSubProfile = null;
      if (isVolunteer) {
        volunteerSubProfile = {
          volunteerId: generateVolunteerId(),
          status: 'Active Volunteer',
          joinedDate: todayStr(),
          hoursContributed: 0,
          drivesAttended: 0,
          availability: body.availability || 'weekends',
          interests: Array.isArray(body.interests) ? body.interests : [],
          skills: Array.isArray(body.skills) && body.skills.length ? body.skills : ['Community Outreach'],
          badges: [
            { name: 'New Volunteer', icon: '', desc: 'Joined iVolunteer active volunteer network' }
          ],
          upcomingDrives: [],
          attendedDrives: []
        };
      }

      const newUser = {
        id: newId,
        name: name.trim(),
        email: lowerEmail,
        password,
        phone: phone.trim(),
        city: city.trim(),
        bio: '',
        isVolunteer: !!isVolunteer,
        joinedDate,
        volunteerSubProfile
      };

      users.push(newUser);
      saveStoredUsers(users);

      const token = `mock_token_${newId}_${Date.now()}`;
      currentToken = token;

      const { password: _, ...safeUser } = newUser;
      return {
        data: {
          message: 'Account created successfully.',
          token,
          user: safeUser
        }
      };
    }

    // Login
    if (cleanUrl === '/auth/login') {
      const { email, password } = body;
      if (!email || !password) {
        throw createError('Email and password are required.', 400);
      }

      const users = getStoredUsers();
      const lowerEmail = email.toLowerCase().trim();
      const user = users.find((u) => u.email.toLowerCase() === lowerEmail);

      if (!user) {
        throw createError('No account found with this email address.', 401);
      }
      if (user.password !== password) {
        throw createError('Incorrect password. Please try again.', 401);
      }

      const token = `mock_token_${user.id}_${Date.now()}`;
      currentToken = token;

      if (user.volunteerSubProfile) {
        syncVolunteerStats(user.volunteerSubProfile);
      }
      const { password: _, ...safeUser } = user;
      return {
        data: {
          message: 'Signed in successfully.',
          token,
          user: safeUser
        }
      };
    }

    // Create Donation
    if (cleanUrl === '/donations') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const { type, description, quantity, pickupAddress, ngoId, ngoName } = body;
      if (!type || !description || !quantity || !pickupAddress) {
        throw createError('Type, description, quantity, and pickup address are required.', 400);
      }

      const donations = getStoredDonations();
      const maxId = donations.reduce((max, d) => Math.max(max, Number(d?.id) || 0), 0);
      const id = Math.max(Date.now(), maxId + 1);
      let donationRef = generateDonationRef();
      while (donations.some((d) => d.donationRef === donationRef)) {
        donationRef = generateDonationRef();
      }
      const today = todayStr();

      const newDonation = {
        id,
        userId,
        donationRef,
        type,
        description: description.trim(),
        quantity: quantity.trim(),
        pickupAddress: pickupAddress.trim(),
        ngoId: ngoId || null,
        ngoName: ngoName || '',
        status: 'requested',
        date: today,
        lastUpdated: today
      };

      donations.unshift(newDonation);
      saveStoredDonations(donations);

      return {
        data: {
          message: 'Donation request submitted successfully.',
          donationRef,
          id: newDonation.id
        }
      };
    }

    // Activate Volunteer
    if (cleanUrl === '/volunteer/activate') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const users = getStoredUsers();
      const userIndex = users.findIndex((u) => u.id === userId);
      if (userIndex === -1) throw createError('User not found.', 404);

      const user = users[userIndex];
      const volId = user.volunteerSubProfile?.volunteerId || generateVolunteerId();

      user.isVolunteer = true;
      user.volunteerSubProfile = {
        volunteerId: volId,
        status: 'Active Volunteer',
        joinedDate: user.volunteerSubProfile?.joinedDate || todayStr(),
        hoursContributed: user.volunteerSubProfile?.hoursContributed || 0,
        drivesAttended: user.volunteerSubProfile?.drivesAttended || 0,
        availability: body.availability || user.volunteerSubProfile?.availability || 'weekends',
        interests: Array.isArray(body.interests) ? body.interests : (user.volunteerSubProfile?.interests || []),
        skills: Array.isArray(body.skills) && body.skills.length ? body.skills : (user.volunteerSubProfile?.skills || ['Community Outreach']),
        badges: user.volunteerSubProfile?.badges?.length ? user.volunteerSubProfile.badges : [
          { name: 'New Volunteer', icon: '', desc: 'Joined iVolunteer active volunteer network' }
        ],
        upcomingDrives: user.volunteerSubProfile?.upcomingDrives || [],
        attendedDrives: user.volunteerSubProfile?.attendedDrives || []
      };

      syncVolunteerStats(user.volunteerSubProfile);
      users[userIndex] = user;
      saveStoredUsers(users);

      return {
        data: {
          message: 'Volunteer subprofile activated.',
          volunteerId: volId
        }
      };
    }

    // Deactivate Volunteer
    if (cleanUrl === '/volunteer/deactivate') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const users = getStoredUsers();
      const userIndex = users.findIndex((u) => u.id === userId);
      if (userIndex === -1) throw createError('User not found.', 404);

      users[userIndex].isVolunteer = false;
      users[userIndex].volunteerSubProfile = null;
      saveStoredUsers(users);

      const { password: _, ...safeUser } = users[userIndex];
      return {
        data: {
          message: 'Volunteer subprofile deactivated.',
          user: safeUser
        }
      };
    }

    // RSVP to Volunteer Drive
    if (cleanUrl === '/volunteer/rsvp') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const { drive } = body;
      if (!drive || (!drive.id && !drive.title)) {
        throw createError('Drive information is required to RSVP.', 400);
      }

      const users = getStoredUsers();
      const userIndex = users.findIndex((u) => u.id === userId);
      if (userIndex === -1) throw createError('User not found.', 404);

      const user = users[userIndex];

      // Ensure volunteer subprofile exists
      if (!user.isVolunteer || !user.volunteerSubProfile) {
        const volId = user.volunteerSubProfile?.volunteerId || generateVolunteerId();
        user.isVolunteer = true;
        user.volunteerSubProfile = {
          volunteerId: volId,
          status: 'Active Volunteer',
          joinedDate: user.volunteerSubProfile?.joinedDate || todayStr(),
          hoursContributed: user.volunteerSubProfile?.hoursContributed || 0,
          drivesAttended: user.volunteerSubProfile?.drivesAttended || 0,
          availability: user.volunteerSubProfile?.availability || 'weekends',
          interests: user.volunteerSubProfile?.interests || ['foodDrive', 'clothingDrive'],
          skills: user.volunteerSubProfile?.skills || ['Community Support'],
          badges: [
            { name: 'New Volunteer', icon: '', desc: 'Joined iVolunteer active volunteer network' }
          ],
          upcomingDrives: [],
          attendedDrives: []
        };
      }

      if (!Array.isArray(user.volunteerSubProfile.upcomingDrives)) {
        user.volunteerSubProfile.upcomingDrives = [];
      }

      if (isCancelledDrive(drive)) {
        throw createError('Cancelled drives are not open for registration.', 400);
      }

      const isRecurringDrive = isRecurringDate(drive.date);

      // Check for duplicate RSVP by drive id or title in upcoming drives (ignoring cancelled/attended recurring entries)
      const alreadyRegistered = user.volunteerSubProfile.upcomingDrives.some(
        (d) =>
          isDriveSameIdentifier(d, drive.id, drive.title) &&
          !isCancelledDrive(d) &&
          (!isRecurringDrive || d.status !== 'Attended')
      );

      if (alreadyRegistered) {
        throw createError('You have already confirmed attendance for this drive.', 409);
      }

      // Also check if already attended (non-recurring drives only)
      if (!isRecurringDrive) {
        const alreadyAttended = (user.volunteerSubProfile.attendedDrives || []).some(
          (d) => isDriveSameIdentifier(d, drive.id, drive.title)
        );

        if (alreadyAttended) {
          throw createError('You have already attended this drive.', 409);
        }
      }

      const recurringSchedule = isRecurringDrive ? computeRecurringNextSchedule(drive.date) : { scheduledDate: null, scheduledEndTime: null };
      const driveEntry = {
        id: drive.id,
        title: drive.title,
        date: drive.date || todayStr(),
        ...(recurringSchedule.scheduledDate ? { scheduledDate: recurringSchedule.scheduledDate } : {}),
        ...(recurringSchedule.scheduledEndTime ? { scheduledEndTime: recurringSchedule.scheduledEndTime } : {}),
        ...(drive.time ? { time: drive.time } : {}),
        ...(drive.endTime ? { endTime: drive.endTime } : {}),
        ...(drive.durationHours ? { durationHours: drive.durationHours } : {}),
        ...(drive.hours ? { hours: drive.hours } : {}),
        location: drive.location || 'Chandigarh Tricity',
        organizer: drive.organiser || drive.organizer || 'iVolunteer Social Welfare Network',
        status: 'Confirmed',
        role: drive.role || 'Volunteer',
        isRecurring: isRecurringDrive
      };

      if (isRecurringDrive) {
        const prevAttendedIdx = user.volunteerSubProfile.upcomingDrives.findIndex(
          (d) => isDriveSameIdentifier(d, drive.id, drive.title) && d.status === 'Attended'
        );
        if (prevAttendedIdx !== -1) {
          user.volunteerSubProfile.upcomingDrives[prevAttendedIdx] = driveEntry;
        } else {
          user.volunteerSubProfile.upcomingDrives.push(driveEntry);
        }
      } else {
        user.volunteerSubProfile.upcomingDrives.push(driveEntry);
      }
      syncVolunteerStats(user.volunteerSubProfile);
      users[userIndex] = user;
      saveStoredUsers(users);

      return {
        data: {
          message: 'RSVP confirmed successfully.',
          drive: driveEntry
        }
      };
    }

    // ── Log Volunteer Hours for a Drive ──────────────────────────────
    // POST /volunteer/log-hours  { driveId, driveTitle, hours }
    if (cleanUrl === '/volunteer/log-hours') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const { driveId, driveTitle, hours } = body;
      if (hours === undefined || hours === null || hours === '' || typeof hours === 'boolean') {
        throw createError('Please enter a valid number of hours (greater than 0).', 400);
      }
      const hrs = Math.round(Number(hours) * 10) / 10;
      if (!Number.isFinite(hrs) || hrs <= 0) {
        throw createError('Please enter a valid number of hours (greater than 0).', 400);
      }
      if (hrs > 12) {
        throw createError('Hours per drive cannot exceed 12.', 400);
      }
      if (!driveId && !(typeof driveTitle === 'string' && driveTitle.trim())) {
        throw createError('Drive identifier (id or title) is required.', 400);
      }

      const users = getStoredUsers();
      const userIndex = users.findIndex(u => u.id === userId);
      if (userIndex === -1) throw createError('User not found.', 404);

      const user = users[userIndex];
      if (!user.isVolunteer || !user.volunteerSubProfile) {
        throw createError('Activate your volunteer profile first.', 403);
      }

      const sub = user.volunteerSubProfile;
      if (!Array.isArray(sub.attendedDrives)) sub.attendedDrives = [];
      if (!Array.isArray(sub.upcomingDrives)) sub.upcomingDrives = [];

      const activeUpcomingIdx = sub.upcomingDrives.findIndex(
        d => isDriveSameIdentifier(d, driveId, driveTitle) && d.status !== 'Attended'
      );
      const upcomingIdx = activeUpcomingIdx !== -1
        ? activeUpcomingIdx
        : sub.upcomingDrives.findIndex(d => isDriveSameIdentifier(d, driveId, driveTitle));
      const driveMatch = upcomingIdx !== -1 ? sub.upcomingDrives[upcomingIdx] : null;

      const catalogDrive = volunteerActivities.find(
        a => isDriveSameIdentifier(a, driveId, driveTitle)
      );

      if (!driveMatch && !catalogDrive) {
        throw createError('Please select a valid registered or verified community drive.', 400);
      }

      if (isCancelledDrive(body, driveMatch, catalogDrive)) {
        throw createError('Cancelled drives do not qualify for volunteer hours.', 400);
      }

      if (driveMatch) {
        const endCheck = hasScheduledDriveEnded(driveMatch, catalogDrive);
        if (!endCheck.ended) {
          throw createError(endCheck.reason, 400);
        }
      } else if (catalogDrive) {
        const catalogEndCheck = hasScheduledDriveEnded(null, catalogDrive);
        if (!catalogEndCheck.ended) {
          throw createError(catalogEndCheck.reason, 400);
        }
      }

      const resolvedDriveId = driveId || driveMatch?.id || catalogDrive?.id;
      const resolvedDriveTitle = (typeof driveTitle === 'string' && driveTitle.trim()) || driveMatch?.title || catalogDrive?.title;
      const isRecurringDrive =
        isRecurringDate(body.date) ||
        isRecurringDate(driveMatch?.date) ||
        Boolean(driveMatch?.isRecurring) ||
        isRecurringDate(catalogDrive?.date);

      const resolvedDate =
        (body.date && /^\d{4}-\d{2}-\d{2}/.test(String(body.date).trim()) && !isRecurringDate(body.date) && String(body.date).trim().slice(0, 10)) ||
        (driveMatch?.scheduledDate) ||
        (driveMatch?.date && !isRecurringDate(driveMatch.date) ? String(driveMatch.date).trim().slice(0, 10) : todayStr());

      // Check existing attended records to avoid duplicate logging or double-counting
      const existingAttendedIdx = sub.attendedDrives.findIndex((d) => {
        if (!isDriveSameIdentifier(d, resolvedDriveId, resolvedDriveTitle)) return false;
        if (!isRecurringDrive) return true;
        return String(d.date || '') === resolvedDate;
      });

      if (existingAttendedIdx !== -1) {
        const existingEntry = sub.attendedDrives[existingAttendedIdx];
        if (Number(existingEntry.hoursLogged) > 0) {
          throw createError('Hours have already been logged for this drive.', 409);
        }
        // Complete the 0-hour attended entry without double-counting drivesAttended
        sub.attendedDrives[existingAttendedIdx] = {
          ...existingEntry,
          hoursLogged: hrs
        };
        if (upcomingIdx !== -1) {
          sub.upcomingDrives[upcomingIdx] = {
            ...sub.upcomingDrives[upcomingIdx],
            status: 'Attended',
            hoursLogged: hrs
          };
        }
        syncVolunteerStats(sub);
        const { badges: newBadges, newBadgesEarned } = awardVolunteerBadges(sub);
        user.volunteerSubProfile = sub;
        users[userIndex] = user;
        saveStoredUsers(users);
        return {
          data: {
            message: `${hrs} hours logged successfully for "${existingEntry.driveTitle}".`,
            totalHours: sub.hoursContributed,
            drivesAttended: sub.drivesAttended,
            newBadgesEarned,
            badges: newBadges
          }
        };
      }

      if (isRecurringDrive && upcomingIdx !== -1 && sub.upcomingDrives[upcomingIdx]?.status === 'Attended' && Number(sub.upcomingDrives[upcomingIdx]?.hoursLogged) > 0) {
        throw createError('Hours have already been logged for this attended drive.', 409);
      }

      const resolvedLocation = body.location || driveMatch?.location || catalogDrive?.location || 'Chandigarh Tricity';
      const resolvedOrganizer = body.organizer || driveMatch?.organizer || catalogDrive?.organiser || 'iVolunteer Social Welfare Network';

      // Update upcoming drive if present
      if (upcomingIdx !== -1) {
        sub.upcomingDrives[upcomingIdx] = {
          ...sub.upcomingDrives[upcomingIdx],
          status: 'Attended',
          hoursLogged: hrs
        };
      }

      const savedEntry = {
        driveId: resolvedDriveId,
        driveTitle: resolvedDriveTitle,
        hoursLogged: hrs,
        date: resolvedDate,
        location: resolvedLocation,
        organizer: resolvedOrganizer,
        isRecurring: isRecurringDrive
      };
      sub.attendedDrives.unshift(savedEntry);

      syncVolunteerStats(sub);
      const { badges: newBadges, newBadgesEarned } = awardVolunteerBadges(sub);

      user.volunteerSubProfile = sub;
      users[userIndex] = user;
      saveStoredUsers(users);

      return {
        data: {
          message: `${hrs} hours logged successfully for "${savedEntry.driveTitle}".`,
          totalHours: sub.hoursContributed,
          drivesAttended: sub.drivesAttended,
          newBadgesEarned,
          badges: newBadges
        }
      };
    }

    // ── Mark Drive Attended (using scheduled duration or valid explicit hours) ──────────────
    // POST /volunteer/mark-attended  { driveId, driveTitle, hoursEstimate }
    if (cleanUrl === '/volunteer/mark-attended') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const { driveId, driveTitle, hoursEstimate, location = '', organizer = '' } = body;
      const hasExplicitHours = hoursEstimate !== undefined && hoursEstimate !== null && hoursEstimate !== '';
      let validatedEstimate = null;
      if (hasExplicitHours) {
        if (typeof hoursEstimate === 'boolean') {
          throw createError('Please enter a valid number of hours (greater than 0).', 400);
        }
        const parsedEstimate = Math.round(Number(hoursEstimate) * 10) / 10;
        if (!Number.isFinite(parsedEstimate) || parsedEstimate <= 0) {
          throw createError('Please enter a valid number of hours (greater than 0).', 400);
        }
        if (parsedEstimate > 12) {
          throw createError('Hours per drive cannot exceed 12.', 400);
        }
        validatedEstimate = parsedEstimate;
      }

      const users = getStoredUsers();
      const userIndex = users.findIndex(u => u.id === userId);
      if (userIndex === -1) throw createError('User not found.', 404);

      const user = users[userIndex];
      if (!user.isVolunteer || !user.volunteerSubProfile) {
        throw createError('Activate your volunteer profile first.', 403);
      }

      const sub = user.volunteerSubProfile;
      if (!Array.isArray(sub.attendedDrives)) sub.attendedDrives = [];
      if (!Array.isArray(sub.upcomingDrives)) sub.upcomingDrives = [];

      // Must be registered in upcomingDrives
      const activeUpcomingIdx = sub.upcomingDrives.findIndex(
        d => isDriveSameIdentifier(d, driveId, driveTitle) && d.status !== 'Attended'
      );
      const upcomingIdx = activeUpcomingIdx !== -1
        ? activeUpcomingIdx
        : sub.upcomingDrives.findIndex(d => isDriveSameIdentifier(d, driveId, driveTitle));
      const driveMatch = upcomingIdx !== -1 ? sub.upcomingDrives[upcomingIdx] : null;

      if (!driveMatch) {
        throw createError('You can only mark attendance for a drive you have registered for.', 400);
      }

      const catalogDrive = volunteerActivities.find(
        a => isDriveSameIdentifier(a, driveId ?? driveMatch.id, driveTitle ?? driveMatch.title)
      );

      if (isCancelledDrive(body, driveMatch, catalogDrive)) {
        throw createError('Cancelled drives cannot be marked as attended.', 400);
      }

      if (driveMatch.status === 'Attended') {
        throw createError('You have already attended and logged attendance for this drive.', 409);
      }

      const endCheck = hasScheduledDriveEnded(driveMatch, catalogDrive);
      if (!endCheck.ended) {
        throw createError(endCheck.reason, 400);
      }

      const isRecurringDrive =
        isRecurringDate(body.date) ||
        isRecurringDate(driveMatch.date) ||
        Boolean(driveMatch.isRecurring) ||
        isRecurringDate(catalogDrive?.date);

      const resolvedDriveId = driveId || driveMatch.id || catalogDrive?.id;
      const resolvedDriveTitle = driveTitle || driveMatch.title || catalogDrive?.title;
      const resolvedDate =
        (driveMatch.scheduledDate) ||
        (driveMatch.date && !isRecurringDate(driveMatch.date) ? String(driveMatch.date).trim().slice(0, 10) : todayStr());

      // Check duplicate attendance in attendedDrives
      const duplicateAttended = sub.attendedDrives.some((d) => {
        if (!isDriveSameIdentifier(d, resolvedDriveId, resolvedDriveTitle)) return false;
        if (!isRecurringDrive) return true;
        return String(d.date || '') === resolvedDate;
      });
      if (duplicateAttended) {
        throw createError('You have already attended and logged attendance for this drive.', 409);
      }

      // Use explicit validated hours or scheduled drive duration (never an arbitrary default like 3.5)
      const hrs = validatedEstimate ?? resolveScheduledDriveHours(driveMatch, catalogDrive) ?? 0;
      const resolvedLocation = location || driveMatch.location || catalogDrive?.location || 'Chandigarh Tricity';
      const resolvedOrganizer = organizer || driveMatch.organizer || catalogDrive?.organiser || 'iVolunteer Social Welfare Network';

      sub.upcomingDrives[upcomingIdx] = {
        ...sub.upcomingDrives[upcomingIdx],
        status: 'Attended',
        hoursLogged: hrs
      };

      const newAttended = {
        driveId: resolvedDriveId,
        driveTitle: resolvedDriveTitle,
        hoursLogged: hrs,
        date: resolvedDate,
        location: resolvedLocation,
        organizer: resolvedOrganizer,
        isRecurring: isRecurringDrive
      };

      sub.attendedDrives.unshift(newAttended);

      syncVolunteerStats(sub);
      awardVolunteerBadges(sub);

      user.volunteerSubProfile = sub;
      users[userIndex] = user;
      saveStoredUsers(users);

      return {
        data: {
          message: `Attendance marked for "${newAttended.driveTitle}".`,
          drivesAttended: sub.drivesAttended,
          totalHours: sub.hoursContributed
        }
      };
    }

    throw createError(`Not Found: POST ${url}`, 404);
  },

  async put(url, body = {}) {
    await delay();
    const cleanUrl = url.replace(/^\/api/, '');

    // Update Profile
    if (cleanUrl === '/profile') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const { name, phone, city, bio, isVolunteer, availability, interests, skills } = body;
      if (name !== undefined && (!name || !String(name).trim())) {
        throw createError('Name is required.', 400);
      }

      const users = getStoredUsers();
      const userIndex = users.findIndex((u) => u.id === userId);
      if (userIndex === -1) throw createError('User not found.', 404);

      const existingUser = users[userIndex];
      const updatedIsVol = typeof isVolunteer === 'boolean' ? isVolunteer : existingUser.isVolunteer;

      let updatedSubProfile = existingUser.volunteerSubProfile;
      if (updatedIsVol && !updatedSubProfile) {
        updatedSubProfile = {
          volunteerId: generateVolunteerId(),
          status: 'Active Volunteer',
          joinedDate: todayStr(),
          hoursContributed: 0,
          drivesAttended: 0,
          availability: availability || 'flexible',
          interests: Array.isArray(interests) ? interests : [],
          skills: Array.isArray(skills) && skills.length ? skills : ['Community Outreach'],
          badges: [
            { name: 'New Volunteer', icon: '', desc: 'Joined iVolunteer active volunteer network' }
          ],
          upcomingDrives: [],
          attendedDrives: []
        };
      } else if (!updatedIsVol) {
        updatedSubProfile = null;
      } else if (updatedSubProfile) {
        if (availability) updatedSubProfile.availability = availability;
        if (Array.isArray(interests)) updatedSubProfile.interests = interests;
        if (Array.isArray(skills) && skills.length) updatedSubProfile.skills = skills;
        syncVolunteerStats(updatedSubProfile);
      }

      users[userIndex] = {
        ...existingUser,
        name: name !== undefined ? String(name).trim() : existingUser.name,
        phone: phone !== undefined ? String(phone).trim() : (existingUser.phone ?? ''),
        city: city !== undefined ? String(city).trim() : (existingUser.city ?? ''),
        bio: bio !== undefined ? String(bio).trim() : (existingUser.bio ?? ''),
        isVolunteer: updatedIsVol,
        volunteerSubProfile: updatedSubProfile
      };

      saveStoredUsers(users);
      return { data: { message: 'Profile updated successfully.' } };
    }

    // Update Volunteer Profile
    if (cleanUrl === '/volunteer/profile') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const { availability, interests, skills, priorExperience } = body;

      const users = getStoredUsers();
      const userIndex = users.findIndex((u) => u.id === userId);
      if (userIndex === -1) throw createError('User not found.', 404);

      const user = users[userIndex];
      if (!user.volunteerSubProfile) {
        // Creating fresh subprofile — use provided values or safe defaults
        user.isVolunteer = true;
        user.volunteerSubProfile = {
          volunteerId: generateVolunteerId(),
          status: 'Active Volunteer',
          joinedDate: todayStr(),
          hoursContributed: 0,
          drivesAttended: 0,
          availability: availability || 'flexible',
          interests: Array.isArray(interests) ? interests : [],
          skills: Array.isArray(skills) && skills.length ? skills : ['Community Outreach'],
          priorExperience: (priorExperience || '').trim(),
          badges: [{ name: 'New Volunteer', icon: '', desc: 'Joined active volunteer network' }],
          upcomingDrives: [],
          attendedDrives: []
        };
      } else {
        // Updating existing subprofile — only update fields that are explicitly provided
        user.isVolunteer = true;
        if (availability !== undefined) {
          user.volunteerSubProfile.availability = availability;
        }
        if (Array.isArray(interests)) {
          user.volunteerSubProfile.interests = interests;
        }
        if (Array.isArray(skills) && skills.length) {
          user.volunteerSubProfile.skills = skills;
        }
        if (priorExperience !== undefined) {
          user.volunteerSubProfile.priorExperience = priorExperience.trim();
        }
      }

      if (user.volunteerSubProfile) {
        syncVolunteerStats(user.volunteerSubProfile);
      }
      users[userIndex] = user;
      saveStoredUsers(users);

      return { data: { message: 'Volunteer profile updated.' } };
    }

    throw createError(`Not Found: PUT ${url}`, 404);
  },

  async delete(url) {
    await delay();
    const cleanUrl = url.replace(/^\/api/, '');

    // Permanently delete current user account and all associated localStorage data
    if (cleanUrl === '/profile' || cleanUrl === '/account') {
      const userId = getCurrentUserId();
      if (!userId) throw createError('No token provided.', 401);

      const users = getStoredUsers();
      const targetUser = users.find((u) => u.id === userId);
      if (!targetUser) throw createError('User not found.', 404);

      const targetEmailLower = String(targetUser.email || '').trim().toLowerCase();
      const remainingUsers = users.filter((u) => u.id !== userId);
      saveStoredUsers(remainingUsers);

      removeMatchingRecordsFromKeys(
        ['ivolunteer_mock_users', 'ivolunteer_users'],
        (u) => u && u.id !== userId && String(u.email || '').trim().toLowerCase() !== targetEmailLower
      );

      if (INITIAL_USERS.some((iu) => iu.id === userId)) {
        try {
          const deletedIds = getDeletedDemoUserIds();
          if (!deletedIds.includes(userId)) {
            deletedIds.push(userId);
            localStorage.setItem(LS_DELETED_DEMO_USER_IDS, JSON.stringify(deletedIds));
          }
        } catch { /* ignore storage errors */ }
      }

      const donations = getStoredDonations();
      const remainingDonations = donations.filter((d) => d.userId !== userId);
      saveStoredDonations(remainingDonations);
      removeMatchingRecordsFromKeys(['ivolunteer_mock_donations', 'ivolunteer_donations'], (d) => d && d.userId !== userId);

      if (targetEmailLower) {
        removeMatchingRecordsFromKeys(
          ['ivolunteer_guest_registrations'],
          (g) => String(g?.email || '').trim().toLowerCase() !== targetEmailLower
        );
      }

      clearWelcomeEmailThrottle(targetUser.email);
      clearToken();

      return {
        data: {
          message: 'Account and saved data permanently deleted.',
          deletedUserId: userId,
          deletedEmail: targetUser.email
        }
      };
    }

    throw createError(`Not Found: DELETE ${url}`, 404);
  },

  setToken,
  clearToken,
  getToken
};

export default api;
