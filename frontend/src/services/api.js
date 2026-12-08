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
        { name: 'First Drive', icon: '', desc: 'Attended your first community volunteer drive!' },
        { name: 'Community Helper', icon: '', desc: 'Logged 5+ volunteer hours on iVolunteer.' }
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
const MILESTONE_BADGE_NAMES = new Set([
  'First Drive',
  'Community Helper',
  'Drive Regular',
  'Drive Pro',
  'Community Star',
  'Tricity Champion'
]);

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
  } catch (error) {
    if (error instanceof ReferenceError || error instanceof TypeError || error instanceof SyntaxError) {
      throw error;
    }
    /* storage blocked */
  }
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
  } catch (error) {
    if (error instanceof ReferenceError || error instanceof TypeError || error instanceof SyntaxError) {
      throw error;
    }
    /* storage blocked */
  }
}

function persistSyncedUserIfChanged(users, userIndex, beforeSnapshot) {
  const user = users[userIndex];
  if (!user?.volunteerSubProfile) return;
  if (JSON.stringify(user.volunteerSubProfile) !== beforeSnapshot) {
    try {
      saveStoredUsers(users);
    } catch {
      // Ignore read-time persistence failures when storage is full
    }
  }
}

export function setToken(token, remember = true) {
  currentToken = token;
  try {
    if (token) {
      if (remember) {
        try {
          localStorage.setItem('ivolunteer_token', token);
          localStorage.setItem('iv_token', token);
          sessionStorage.removeItem('ivolunteer_token');
          sessionStorage.removeItem('iv_token');
        } catch {
          sessionStorage.setItem('ivolunteer_token', token);
          sessionStorage.setItem('iv_token', token);
        }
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
  const serialized = JSON.stringify(users);
  try {
    localStorage.setItem(LS_USERS, serialized);
  } catch (error) {
    throw createError(
      error?.message || 'Unable to save user data to browser storage. Please ensure storage is enabled and not full.',
      500
    );
  }
  try {
    localStorage.setItem('ivolunteer_mock_users_v2', serialized);
  } catch {
    try { localStorage.removeItem('ivolunteer_mock_users_v2'); } catch { /* ignore */ }
  }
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
  const serialized = JSON.stringify(donations);
  try {
    localStorage.setItem(LS_DONATIONS, serialized);
  } catch (error) {
    throw createError(
      error?.message || 'Unable to save donation data to browser storage. Please ensure storage is enabled and not full.',
      500
    );
  }
  try {
    localStorage.setItem('ivolunteer_mock_donations_v2', serialized);
  } catch {
    try { localStorage.removeItem('ivolunteer_mock_donations_v2'); } catch { /* ignore */ }
  }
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

function parseValidCalendarDate(dateStr) {
  if (typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T\s])/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const candidate = new Date(year, month - 1, day);
  if (
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

function shiftCalendarDateStr(yyyyMmDd, daysOffset) {
  const valid = parseValidCalendarDate(yyyyMmDd);
  if (!valid) return null;
  const [y, m, d] = valid.split('-').map((n) => parseInt(n, 10));
  const shifted = new Date(y, m - 1, d + daysOffset);
  return formatLocalDate(shifted);
}

function extractRecurringDays(dateStr) {
  if (typeof dateStr !== 'string') return [];
  const lower = dateStr.toLowerCase();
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
  if (targetDays.length > 0) return targetDays;
  if (/\bweekdays?\b/.test(lower)) return [1, 2, 3, 4, 5];
  if (/\bweekends?\b/.test(lower)) return [0, 6];
  return [];
}

function doesDateMatchRecurringSchedule(dateStr, scheduleStr) {
  const validDate = parseValidCalendarDate(dateStr);
  if (!validDate) return false;
  if (typeof scheduleStr !== 'string' || !isRecurringDate(scheduleStr)) return true;
  const targetDays = extractRecurringDays(scheduleStr);
  if (targetDays.length === 0) return true;
  const [y, m, d] = validDate.split('-').map((n) => parseInt(n, 10));
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  return targetDays.includes(dayOfWeek);
}

function parseTimeToken(raw) {
  if (!raw) return null;
  const trimmed = String(raw).trim();
  const match = trimmed.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;
  const rawHours = parseInt(match[1], 10);
  const mins = match[2] ? parseInt(match[2], 10) : 0;
  const meridiem = match[3] ? match[3].toUpperCase() : null;
  if (mins < 0 || mins > 59) return null;
  let hours = rawHours;
  if (meridiem) {
    if (hours < 1 || hours > 12) return null;
    if (meridiem === 'AM' && hours === 12) hours = 0;
    if (meridiem === 'PM' && hours !== 12) hours += 12;
  } else if (hours < 0 || hours > 23) {
    return null;
  }
  const hasExplicit24hFormat = !meridiem && (rawHours >= 13 || rawHours === 0 || /^\d{2}:\d{2}$/.test(trimmed));
  return {
    rawHours,
    mins,
    meridiem,
    totalMins: hours * 60 + mins,
    hasExplicit24hFormat,
    hasColonOrMeridiem: Boolean(match[2] || meridiem)
  };
}

function applyMeridiem(rawHours, mins, meridiem) {
  if (rawHours < 1 || rawHours > 12) return null;
  let h = rawHours;
  if (meridiem === 'AM' && h === 12) h = 0;
  if (meridiem === 'PM' && h !== 12) h += 12;
  return h * 60 + mins;
}

function extractTimeRangeInfo(text) {
  if (typeof text !== 'string') return null;
  const rangeMatch = text.match(/(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)\s*(?:[-–]|\bto\b)\s*(\d{1,2}(?::\d{2})?\s*(?:AM|PM)?)/i);
  if (!rangeMatch) return null;
  const startToken = parseTimeToken(rangeMatch[1]);
  const endToken = parseTimeToken(rangeMatch[2]);
  if (!startToken || !endToken) return null;
  if (!startToken.hasColonOrMeridiem && !endToken.hasColonOrMeridiem) {
    return null;
  }

  let startMins = startToken.totalMins;
  let endMins = endToken.totalMins;
  let isAmbiguous = false;

  if (!startToken.meridiem && endToken.meridiem && startToken.rawHours >= 1 && startToken.rawHours <= 12) {
    const sameMeridiem = applyMeridiem(startToken.rawHours, startToken.mins, endToken.meridiem);
    const otherMeridiem = applyMeridiem(startToken.rawHours, startToken.mins, endToken.meridiem === 'PM' ? 'AM' : 'PM');
    const sameDiff = sameMeridiem !== null ? endMins - sameMeridiem : -1;
    const otherDiff = otherMeridiem !== null ? endMins - otherMeridiem : -1;
    if (sameDiff > 0 && sameDiff <= 12 * 60) {
      startMins = sameMeridiem;
    } else if (otherDiff > 0 && otherDiff <= 12 * 60) {
      startMins = otherMeridiem;
    } else if (sameMeridiem !== null) {
      startMins = sameMeridiem;
    }
  } else if (startToken.meridiem && !endToken.meridiem && endToken.rawHours >= 1 && endToken.rawHours <= 12) {
    const sameMeridiem = applyMeridiem(endToken.rawHours, endToken.mins, startToken.meridiem);
    const otherMeridiem = applyMeridiem(endToken.rawHours, endToken.mins, startToken.meridiem === 'PM' ? 'AM' : 'PM');
    const sameDiff = sameMeridiem !== null ? sameMeridiem - startMins : -1;
    const otherDiff = otherMeridiem !== null ? otherMeridiem - startMins : -1;
    if (sameDiff > 0 && sameDiff <= 12 * 60) {
      endMins = sameMeridiem;
    } else if (otherDiff > 0 && otherDiff <= 12 * 60) {
      endMins = otherMeridiem;
    } else {
      isAmbiguous = true;
    }
  } else if (!startToken.meridiem && !endToken.meridiem) {
    if (startToken.rawHours < 13 && endToken.rawHours < 13 && startToken.rawHours !== 0 && endToken.rawHours !== 0) {
      isAmbiguous = true;
    }
  }

  return {
    startMins,
    endMins,
    wrapsMidnight: endMins <= startMins,
    isAmbiguous
  };
}

function extractEndInfoFromSource(src) {
  if (!src || typeof src !== 'object') return null;

  for (const field of [src.scheduledEndTime, src.endTime]) {
    if (field !== undefined && field !== null && String(field).trim() !== '') {
      const token = parseTimeToken(field);
      if (token && (token.meridiem || token.hasExplicit24hFormat)) {
        const range = extractTimeRangeInfo(src.time) || extractTimeRangeInfo(src.date);
        const startToken = !range && typeof src.time === 'string' ? parseTimeToken(src.time) : null;
        const startMins = range ? range.startMins : (startToken ? startToken.totalMins : null);
        return {
          endMins: token.totalMins,
          wrapsMidnight: startMins !== null && token.totalMins <= startMins
        };
      }
      return null;
    }
  }

  const range = extractTimeRangeInfo(src.time) || extractTimeRangeInfo(src.date);
  if (range) {
    if (range.isAmbiguous) return null;
    return { endMins: range.endMins, wrapsMidnight: range.wrapsMidnight };
  }

  // Single start time without an end time is ambiguous unless paired with a valid scheduled duration
  if (typeof src.time === 'string') {
    const startToken = parseTimeToken(src.time);
    const duration = Number(src.durationHours ?? src.hours);
    if (
      startToken &&
      (startToken.meridiem || startToken.hasExplicit24hFormat) &&
      Number.isFinite(duration) &&
      duration > 0 &&
      duration <= 12
    ) {
      const rawEnd = Math.round(startToken.totalMins + duration * 60);
      return {
        endMins: rawEnd % (24 * 60),
        wrapsMidnight: rawEnd >= 24 * 60
      };
    }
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
    extractTimeRangeInfo(driveMatch?.time) ||
    extractTimeRangeInfo(driveMatch?.date) ||
    extractTimeRangeInfo(catalogDrive?.time) ||
    extractTimeRangeInfo(catalogDrive?.date);
  if (range) {
    let diff = range.endMins - range.startMins;
    if (diff <= 0) diff += 24 * 60;
    const hrs = Math.round((diff / 60) * 10) / 10;
    if (hrs > 0 && hrs <= 12) return hrs;
  }
  return null;
}

function computeRecurringNextSchedule(dateStr, now = new Date(), excludedDates = new Set()) {
  if (!isRecurringDate(dateStr)) return { scheduledDate: null, scheduledEndTime: null };
  const range = extractTimeRangeInfo(dateStr);
  const explicitEndMins = range && !range.isAmbiguous ? range.endMins : null;

  const targetDays = extractRecurringDays(dateStr);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  for (let offset = 0; offset <= 14; offset += 1) {
    const candidate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const candidateStr = formatLocalDate(candidate);
    const matchesDay = targetDays.length === 0 || targetDays.includes(candidate.getDay());
    if (!matchesDay) continue;
    if (excludedDates.has(candidateStr)) continue;
    if (offset === 0 && explicitEndMins !== null && !range.wrapsMidnight && nowMins >= explicitEndMins) continue;
    return {
      scheduledDate: candidateStr,
      scheduledEndTime: explicitEndMins !== null ? formatMinutesAsHHMM(explicitEndMins) : null
    };
  }

  const fallback = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return {
    scheduledDate: formatLocalDate(fallback),
    scheduledEndTime: explicitEndMins !== null ? formatMinutesAsHHMM(explicitEndMins) : null
  };
}

export function isCancelledDrive(...sources) {
  return sources.some((src) => {
    if (!src || typeof src !== 'object') return false;
    const status = String(src.status || '').trim().toLowerCase();
    return status === 'cancelled' || status === 'canceled' || Boolean(src.cancelled || src.isCancelled);
  });
}

export function hasScheduledDriveEnded(driveMatch, catalogDrive, now = new Date(), occurrenceDateOverride = null) {
  const effectiveDate = occurrenceDateOverride || driveMatch?.scheduledDate || driveMatch?.date || catalogDrive?.date;
  const today = formatLocalDate(now);
  const nowMins = now.getHours() * 60 + now.getMinutes();

  if (!occurrenceDateOverride) {
    const explicitEndAt = [driveMatch?.endAt, catalogDrive?.endAt].find(
      (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v.trim())
    );
    if (explicitEndAt) {
      const dt = new Date(explicitEndAt.trim());
      if (!Number.isNaN(dt.getTime())) {
        if (now.getTime() < dt.getTime()) {
          const endDate = formatLocalDate(dt);
          return {
            ended: false,
            reason: endDate > today ? "This drive hasn't taken place yet." : 'Attendance can only be marked after the scheduled drive has ended.'
          };
        }
        return { ended: true };
      }
    }
  }

  const endInfo = extractEndInfoFromSource(driveMatch) ?? extractEndInfoFromSource(catalogDrive);

  if (typeof effectiveDate === 'string') {
    const datePart = parseValidCalendarDate(effectiveDate);
    if (datePart) {
      if (datePart > today) {
        return { ended: false, reason: "This drive hasn't taken place yet." };
      }

      if (endInfo?.wrapsMidnight) {
        const endDatePart = shiftCalendarDateStr(datePart, 1);
        if (endDatePart > today || (endDatePart === today && nowMins < endInfo.endMins)) {
          return { ended: false, reason: 'Attendance can only be marked after the scheduled drive has ended.' };
        }
        return { ended: true };
      }

      if (datePart === today) {
        // Require a known unambiguous end time before allowing same-day attendance
        if (!endInfo || nowMins < endInfo.endMins) {
          return { ended: false, reason: 'Attendance can only be marked after the scheduled drive has ended.' };
        }
        return { ended: true };
      }

      return { ended: true };
    }
  }

  return { ended: false, reason: 'A valid past drive occurrence date is required before marking attendance.' };
}

function isDriveSameIdentifier(entry, driveId, driveTitle) {
  if (!entry || typeof entry !== 'object') return false;
  const entryId = entry.id ?? entry.driveId;
  const hasDriveId = driveId !== undefined && driveId !== null && String(driveId).trim() !== '';
  const hasEntryId = entryId !== undefined && entryId !== null && String(entryId).trim() !== '';
  const entryTitle = String(entry.title ?? entry.driveTitle ?? '').trim().toLowerCase();
  const targetTitle = String(driveTitle || '').trim().toLowerCase();
  if (hasDriveId && hasEntryId) {
    if (String(entryId).trim() !== String(driveId).trim()) return false;
    if (targetTitle && entryTitle && entryTitle !== targetTitle) return false;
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

function dedupeAndReconcileBadges(sub) {
  const stats = getVolunteerContributionStats(sub);
  const completedCount = stats.completedDrivesCount;
  const totalHours = stats.totalHours;

  const earnedMilestoneSet = new Set();
  if (completedCount >= 1 && totalHours > 0) earnedMilestoneSet.add('First Drive');
  if (totalHours >= 5) earnedMilestoneSet.add('Community Helper');
  if (completedCount >= 5 && totalHours > 0) earnedMilestoneSet.add('Drive Regular');
  if (completedCount >= 10 && totalHours > 0) earnedMilestoneSet.add('Drive Pro');
  if (totalHours >= 25) earnedMilestoneSet.add('Community Star');
  if (totalHours >= 50) earnedMilestoneSet.add('Tricity Champion');

  const seenNames = new Set();
  const reconciled = [];
  for (const badge of (Array.isArray(sub.badges) ? sub.badges : [])) {
    const name = String(badge?.name || '').trim();
    if (!name || seenNames.has(name.toLowerCase())) continue;
    if (MILESTONE_BADGE_NAMES.has(name) && !earnedMilestoneSet.has(name)) continue;
    seenNames.add(name.toLowerCase());
    reconciled.push(badge);
  }
  sub.badges = reconciled;
}

function syncVolunteerStats(sub) {
  if (!sub || typeof sub !== 'object') return sub;
  const cleanedAttended = dedupeAttendedHistory(sub.attendedDrives);
  sub.attendedDrives = cleanedAttended;
  const stats = getVolunteerContributionStats(sub);
  sub.hoursContributed = stats.totalHours;
  sub.drivesAttended = cleanedAttended.length;
  dedupeAndReconcileBadges(sub);
  awardVolunteerBadges(sub);
  return sub;
}

function awardVolunteerBadges(sub) {
  const badgesBefore = Array.isArray(sub.badges) ? sub.badges : [];
  const nextBadges = [...badgesBefore];
  const hasBadge = (name) => nextBadges.some(b => String(b?.name || '').trim().toLowerCase() === name.toLowerCase());
  const stats = getVolunteerContributionStats(sub);
  const completedCount = stats.completedDrivesCount;
  const totalHours = stats.totalHours;

  if (completedCount >= 1 && totalHours > 0 && !hasBadge('First Drive')) {
    nextBadges.push({ name: 'First Drive', icon: '', desc: 'Attended your first community volunteer drive!' });
  }
  if (totalHours >= 5 && !hasBadge('Community Helper')) {
    nextBadges.push({ name: 'Community Helper', icon: '', desc: 'Logged 5+ volunteer hours on iVolunteer.' });
  }
  if (completedCount >= 5 && totalHours > 0 && !hasBadge('Drive Regular')) {
    nextBadges.push({ name: 'Drive Regular', icon: '', desc: 'Attended 5 drives — a reliable iVolunteer!' });
  }
  if (completedCount >= 10 && totalHours > 0 && !hasBadge('Drive Pro')) {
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
      const userIndex = users.findIndex((u) => u.id === userId);
      const user = userIndex !== -1 ? users[userIndex] : null;
      if (!user) {
        clearToken();
        throw createError('User not found.', 404);
      }

      if (user.volunteerSubProfile) {
        const beforeSync = JSON.stringify(user.volunteerSubProfile);
        syncVolunteerStats(user.volunteerSubProfile);
        persistSyncedUserIfChanged(users, userIndex, beforeSync);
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
      const userIndex = users.findIndex((u) => u.email.toLowerCase() === lowerEmail);
      const user = userIndex !== -1 ? users[userIndex] : null;

      if (!user) {
        throw createError('No account found with this email address.', 401);
      }
      if (user.password !== password) {
        throw createError('Incorrect password. Please try again.', 401);
      }

      const token = `mock_token_${user.id}_${Date.now()}`;
      currentToken = token;

      if (user.volunteerSubProfile) {
        const beforeSync = JSON.stringify(user.volunteerSubProfile);
        syncVolunteerStats(user.volunteerSubProfile);
        persistSyncedUserIfChanged(users, userIndex, beforeSync);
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

      const attendedDatesForDrive = new Set(
        (user.volunteerSubProfile.attendedDrives || [])
          .filter((d) => isDriveSameIdentifier(d, drive.id, drive.title) && d.date)
          .map((d) => String(d.date))
      );
      const recurringSchedule = isRecurringDrive
        ? computeRecurringNextSchedule(drive.date, new Date(), attendedDatesForDrive)
        : { scheduledDate: null, scheduledEndTime: null };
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

      const zeroHourAttendedFallback = !driveMatch
        ? sub.attendedDrives.find(
            (d) => isDriveSameIdentifier(d, driveId, driveTitle) && !isCancelledDrive(d) && !(Number(d.hoursLogged) > 0)
          )
        : null;

      const catalogDrive = volunteerActivities.find(
        a => isDriveSameIdentifier(a, driveId ?? driveMatch?.id ?? zeroHourAttendedFallback?.driveId, driveTitle ?? driveMatch?.title ?? zeroHourAttendedFallback?.driveTitle)
      );

      if (!driveMatch && !zeroHourAttendedFallback) {
        throw createError('You can only log hours for a drive you have registered for.', 400);
      }

      if (isCancelledDrive(body, driveMatch, zeroHourAttendedFallback, catalogDrive)) {
        throw createError('Cancelled drives do not qualify for volunteer hours.', 400);
      }

      const resolvedDriveId = driveId || driveMatch?.id || zeroHourAttendedFallback?.driveId || catalogDrive?.id;
      const resolvedDriveTitle =
        (typeof driveTitle === 'string' && driveTitle.trim()) ||
        driveMatch?.title ||
        zeroHourAttendedFallback?.driveTitle ||
        catalogDrive?.title;
      const recurringScheduleSource =
        (isRecurringDate(driveMatch?.date) && driveMatch.date) ||
        (isRecurringDate(catalogDrive?.date) && catalogDrive.date) ||
        null;
      const isRecurringDrive =
        Boolean(recurringScheduleSource) ||
        Boolean(driveMatch?.isRecurring) ||
        Boolean(zeroHourAttendedFallback?.isRecurring);

      const hasExplicitBodyDate =
        body.date !== undefined && body.date !== null && String(body.date).trim() !== '';
      let resolvedDate = null;

      if (hasExplicitBodyDate) {
        const parsedBodyDate = parseValidCalendarDate(String(body.date).trim());
        if (!parsedBodyDate || isRecurringDate(body.date)) {
          throw createError('Please provide a valid drive occurrence date (YYYY-MM-DD).', 400);
        }
        const registeredFixedDate =
          parseValidCalendarDate(driveMatch?.scheduledDate) ||
          (!isRecurringDate(driveMatch?.date) ? parseValidCalendarDate(driveMatch?.date) : null) ||
          parseValidCalendarDate(zeroHourAttendedFallback?.date);
        if (!isRecurringDrive && registeredFixedDate && parsedBodyDate !== registeredFixedDate) {
          throw createError('The selected date does not match your registered drive date.', 400);
        }
        if (isRecurringDrive && recurringScheduleSource && !doesDateMatchRecurringSchedule(parsedBodyDate, recurringScheduleSource)) {
          throw createError('The selected date does not match this recurring drive schedule.', 400);
        }
        resolvedDate = parsedBodyDate;
      } else {
        resolvedDate =
          parseValidCalendarDate(zeroHourAttendedFallback?.date) ||
          parseValidCalendarDate(driveMatch?.scheduledDate) ||
          (!isRecurringDate(driveMatch?.date) ? parseValidCalendarDate(driveMatch?.date) : null);
      }

      if (!resolvedDate) {
        throw createError('A valid past drive occurrence date is required before logging hours.', 400);
      }

      const endCheck = hasScheduledDriveEnded(driveMatch || zeroHourAttendedFallback, catalogDrive, new Date(), resolvedDate);
      if (!endCheck.ended) {
        throw createError(endCheck.reason, 400);
      }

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
          const matchingUpcoming = sub.upcomingDrives[upcomingIdx];
          if (!isRecurringDrive || !matchingUpcoming.scheduledDate || matchingUpcoming.scheduledDate === resolvedDate) {
            sub.upcomingDrives[upcomingIdx] = {
              ...matchingUpcoming,
              status: 'Attended',
              hoursLogged: hrs
            };
          }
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

      if (
        isRecurringDrive &&
        upcomingIdx !== -1 &&
        sub.upcomingDrives[upcomingIdx]?.status === 'Attended' &&
        sub.upcomingDrives[upcomingIdx]?.scheduledDate === resolvedDate &&
        Number(sub.upcomingDrives[upcomingIdx]?.hoursLogged) > 0
      ) {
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
        isRecurringDate(driveMatch.date) ||
        Boolean(driveMatch.isRecurring) ||
        isRecurringDate(catalogDrive?.date);

      const resolvedDriveId = driveId || driveMatch.id || catalogDrive?.id;
      const resolvedDriveTitle = driveTitle || driveMatch.title || catalogDrive?.title;
      const resolvedDate =
        parseValidCalendarDate(driveMatch.scheduledDate) ||
        (!isRecurringDate(driveMatch.date) ? parseValidCalendarDate(driveMatch.date) : null);

      if (!resolvedDate) {
        throw createError('A valid past drive occurrence date is required before marking attendance.', 400);
      }
      if (isRecurringDrive) {
        const recurringScheduleSource =
          (isRecurringDate(driveMatch.date) && driveMatch.date) ||
          (isRecurringDate(catalogDrive?.date) && catalogDrive.date) ||
          null;
        if (recurringScheduleSource && !doesDateMatchRecurringSchedule(resolvedDate, recurringScheduleSource)) {
          throw createError('The selected date does not match this recurring drive schedule.', 400);
        }
      }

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
        } catch (error) {
          throw createError(error?.message || 'Unable to persist account deletion in browser storage.', 500);
        }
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

// Seed once after all module helpers & constants are initialized
seedUsersOnce();
seedDonationsOnce();

export default api;
