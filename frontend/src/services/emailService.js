// emailService.js — Centralized EmailJS integration for welcome, donation, and volunteer emails

import emailjs from '@emailjs/browser';
import { donationTypeLabels, statusLabels } from '../data/appData';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STORAGE_PREFIX = 'ivolunteer_email_sent_';
const DEFAULT_THROTTLE_MS = 10000;
const WELCOME_THROTTLE_MS = 24 * 60 * 60 * 1000; // Once per 24h per address in session
const SEND_TIMEOUT_MS = 8000;

const inMemoryTimestamps = new Map();
const inFlightRequests = new Map();
const pendingTimeoutKeys = new Set();

let customConfig = null;

/**
 * Configure overrides for automated testing (e.g., mocked EmailJS client, env, clock).
 */
export function configureEmailService(overrides = null) {
  customConfig = overrides;
}

export function resetEmailServiceState() {
  inMemoryTimestamps.clear();
  inFlightRequests.clear();
  pendingTimeoutKeys.clear();
  try {
    if (typeof sessionStorage !== 'undefined') {
      const keysToRemove = [];
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const key = sessionStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => sessionStorage.removeItem(key));
    }
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Remove any cached welcome email throttle entry when an account is permanently deleted.
 */
export function clearWelcomeEmailThrottle(email) {
  if (typeof email !== 'string' || !email.trim()) return;
  const dedupeKey = `welcome:${email.trim().toLowerCase()}`;
  inMemoryTimestamps.delete(dedupeKey);
  pendingTimeoutKeys.delete(dedupeKey);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(`${STORAGE_PREFIX}${dedupeKey}`);
    }
  } catch {
    // Ignore storage access errors
  }
}

function readEnv() {
  if (customConfig?.env) return customConfig.env;
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env;
  }
  return {};
}

function isPlaceholder(value) {
  const str = String(value || '').trim();
  return !str || /^your_/i.test(str) || str === 'undefined' || str === 'null';
}

function getEmailConfig(templateEnvKey) {
  const env = readEnv();
  const serviceId = env.VITE_EMAILJS_SERVICE_ID;
  const publicKey = env.VITE_EMAILJS_PUBLIC_KEY;
  const templateId = env[templateEnvKey];

  if (isPlaceholder(serviceId) || isPlaceholder(publicKey) || isPlaceholder(templateId)) {
    return null;
  }
  return {
    serviceId: String(serviceId).trim(),
    publicKey: String(publicKey).trim(),
    templateId: String(templateId).trim()
  };
}

function isValidEmail(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim());
}

function getNow() {
  return typeof customConfig?.now === 'function' ? customConfig.now() : Date.now();
}

function getLastSentAt(dedupeKey) {
  if (inMemoryTimestamps.has(dedupeKey)) {
    return inMemoryTimestamps.get(dedupeKey);
  }
  try {
    if (typeof sessionStorage !== 'undefined') {
      const raw = sessionStorage.getItem(`${STORAGE_PREFIX}${dedupeKey}`);
      if (raw) {
        const ts = Number(raw);
        if (Number.isFinite(ts)) return ts;
      }
    }
  } catch {
    // Ignore storage access errors
  }
  return null;
}

function recordSentAt(dedupeKey, timestamp) {
  inMemoryTimestamps.set(dedupeKey, timestamp);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(`${STORAGE_PREFIX}${dedupeKey}`, String(timestamp));
    }
  } catch {
    // Ignore storage access errors
  }
}

function getSiteUrl() {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return 'https://ivolunteer.org';
}

function getSenderFn() {
  if (typeof customConfig?.sender === 'function') {
    return customConfig.sender;
  }
  return (serviceId, templateId, templateParams, options) =>
    emailjs.send(serviceId, templateId, templateParams, options);
}

async function sendTemplateEmail({
  templateEnvKey,
  recipientEmail,
  templateParams,
  dedupeKey,
  throttleMs = DEFAULT_THROTTLE_MS
}) {
  if (!isValidEmail(recipientEmail)) {
    if (!customConfig?.quiet) {
      console.warn('[iVolunteer EmailJS] Skipped send: invalid recipient email.', recipientEmail);
    }
    return { sent: false, reason: 'invalid_email' };
  }

  const config = getEmailConfig(templateEnvKey);
  if (!config) {
    if (!customConfig?.quiet) {
      console.warn(`[iVolunteer EmailJS] Missing or placeholder config for ${templateEnvKey}. Add real credentials to frontend/.env and restart the Vite server.`);
    }
    return { sent: false, reason: 'not_configured' };
  }

  const normalizedKey = String(dedupeKey || `${templateEnvKey}:${recipientEmail.trim().toLowerCase()}`);

  if (inFlightRequests.has(normalizedKey)) {
    return inFlightRequests.get(normalizedKey);
  }

  if (pendingTimeoutKeys.has(normalizedKey)) {
    if (!customConfig?.quiet) {
      console.warn(
        `[iVolunteer EmailJS] Skipped send: previous request for ${normalizedKey} timed out and may still be completing on the server.`
      );
    }
    return { sent: false, reason: 'throttled' };
  }

  const lastSentAt = getLastSentAt(normalizedKey);
  const now = getNow();
  if (lastSentAt !== null && now - lastSentAt < throttleMs) {
    if (!customConfig?.quiet) {
      console.warn(
        `[iVolunteer EmailJS] Skipped send: throttled duplicate for ${normalizedKey}. Use a new browser tab or a different email to test again.`
      );
    }
    return { sent: false, reason: 'throttled' };
  }

  const requestPromise = (async () => {
    let timedOut = false;
    let sendPromise;
    try {
      const sender = getSenderFn();
      sendPromise = Promise.resolve(
        sender(config.serviceId, config.templateId, templateParams, {
          publicKey: config.publicKey
        })
      );

      let response;
      const timeoutMs = typeof customConfig?.timeoutMs === 'number' ? customConfig.timeoutMs : SEND_TIMEOUT_MS;
      if (timeoutMs > 0) {
        let timerId;
        try {
          response = await Promise.race([
            sendPromise,
            new Promise((_, reject) => {
              timerId = setTimeout(() => {
                timedOut = true;
                pendingTimeoutKeys.add(normalizedKey);
                reject(new Error('Email request timed out.'));
              }, timeoutMs);
            })
          ]);
        } finally {
          clearTimeout(timerId);
        }

        if (timedOut) {
          // Handle late settlement cleanly after client timeout without throwing unhandled rejections.
        }
      } else {
        response = await sendPromise;
      }

      recordSentAt(normalizedKey, getNow());
      if (!customConfig?.quiet) {
        console.info(
          `[iVolunteer EmailJS] Email sent via ${templateEnvKey} (${config.templateId}) to ${recipientEmail.trim()}.`,
          response?.status || 200
        );
      }
      return { sent: true, reason: 'ok', status: response?.status };
    } catch (error) {
      if (timedOut && sendPromise) {
        sendPromise
          .then(
            () => {
              recordSentAt(normalizedKey, getNow());
            },
            () => {
              // Underlying request failed after timeout; safe to clear pending lock below.
            }
          )
          .finally(() => {
            pendingTimeoutKeys.delete(normalizedKey);
          });
      }
      const message = error?.text || error?.message || (typeof error === 'string' ? error : 'Email delivery failed.');
      if (!customConfig?.quiet) {
        console.error('[iVolunteer EmailJS] Email send failed:', error?.status || '', message);
      }
      return {
        sent: false,
        reason: 'send_failed',
        status: error?.status,
        error: message
      };
    } finally {
      inFlightRequests.delete(normalizedKey);
    }
  })();

  inFlightRequests.set(normalizedKey, requestPromise);
  return requestPromise;
}

/**
 * Send welcome email strictly after successful account registration.
 */
export async function sendWelcomeEmail(user) {
  if (!user || !isValidEmail(user.email)) {
    if (!customConfig?.quiet) {
      console.warn('[iVolunteer EmailJS] Skipped welcome email: missing or invalid user email.', user?.email);
    }
    return { sent: false, reason: 'invalid_email' };
  }

  const cleanEmail = user.email.trim();
  const cleanName = (user.name || '').trim() || 'Community Member';
  const roleLabel = user.isVolunteer ? 'Active Volunteer & Donor' : 'Community Donor';
  const welcomeMessage = `Welcome to iVolunteer, ${cleanName}! iVolunteer connects donors and volunteers with verified NGOs, orphanages, and old-age homes across Chandigarh Tricity & Punjab. Thank you for joining our community.`;

  return sendTemplateEmail({
    templateEnvKey: 'VITE_EMAILJS_WELCOME_TEMPLATE_ID',
    recipientEmail: cleanEmail,
    dedupeKey: `welcome:${cleanEmail.toLowerCase()}`,
    throttleMs: WELCOME_THROTTLE_MS,
    templateParams: {
      to_name: cleanName,
      to_email: cleanEmail,
      name: cleanName,
      user_name: cleanName,
      email: cleanEmail,
      user_email: cleanEmail,
      recipient_email: cleanEmail,
      to: cleanEmail,
      reply_to: 'support@ivolunteer.org',
      app_name: 'iVolunteer',
      site_url: getSiteUrl(),
      user_city: (user.city || '').trim() || 'Chandigarh Tricity',
      volunteer_status: roleLabel,
      joined_date: user.joinedDate || 'Today',
      title: `Welcome to iVolunteer, ${cleanName}!`,
      message: welcomeMessage,
      welcome_message: welcomeMessage
    }
  });
}

/**
 * Send confirmation email after a donation request is saved successfully.
 */
export async function sendDonationConfirmationEmail({ user, donation, ngo } = {}) {
  if (!user || !isValidEmail(user.email) || !donation || !donation.donationRef) {
    return { sent: false, reason: !user || !isValidEmail(user?.email) ? 'invalid_email' : 'invalid_payload' };
  }

  const cleanEmail = user.email.trim();
  const cleanName = (user.name || '').trim() || 'iVolunteer Donor';
  const categoryLabel = donationTypeLabels[donation.type] || donation.type || 'Essentials';
  const statusLabel = statusLabels[donation.status] || 'Requested';
  const ngoDisplay = ngo?.name || donation.ngoName || 'Verified Partner Organisation';

  return sendTemplateEmail({
    templateEnvKey: 'VITE_EMAILJS_DONATION_TEMPLATE_ID',
    recipientEmail: cleanEmail,
    dedupeKey: `donation:${donation.donationRef}:${cleanEmail.toLowerCase()}`,
    throttleMs: 24 * 60 * 60 * 1000,
    templateParams: {
      to_name: cleanName,
      to_email: cleanEmail,
      name: cleanName,
      user_name: cleanName,
      email: cleanEmail,
      user_email: cleanEmail,
      recipient_email: cleanEmail,
      to: cleanEmail,
      reply_to: 'support@ivolunteer.org',
      app_name: 'iVolunteer',
      site_url: getSiteUrl(),
      donation_ref: donation.donationRef,
      order_id: donation.donationRef,
      donation_category: categoryLabel,
      donation_items: donation.description || 'Material donation items',
      donation_quantity: donation.quantity || '1 unit',
      pickup_address: donation.pickupAddress || 'Chandigarh Tricity',
      ngo_name: ngoDisplay,
      submission_date: donation.date || '',
      donation_status: statusLabel,
      status_note:
        'Your donation request has been submitted and is awaiting pickup scheduling. It has not yet been delivered to the organisation.'
    }
  });
}
