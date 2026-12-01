// ClinicFlow247 plan → features. Plain JS so next.config.mjs can import it too.
// Sources (read-only): the legacy tiers from clinicflow-frontend pricingData.ts; the modular bundle "Clinic Complete"
// from clinicflow-api plan/catalog/{Bundle,ProductModule}.java + plan/service/PlanService.java (checked 1 Dec 2026):
//   WEBSITE            clinic website, gallery, maps, enquiry form, own logo and colours
//   BOOKING_REMINDERS  online booking, confirmation + reminder (WhatsApp, SMS fallback), digital prescriptions, basic analytics
//   REVIEW_BOOSTER     thank-you, Google review request, one review reminder
// Not in Clinic Complete: white-label, hosted subdomain, own domain (add-on), no-show nudges, win-back campaigns.
// Full analytics only at the 'busy' volume band. Only features that change something on THIS website are gated.

/** @typedef {'free'|'starter'|'pro'|'clinic_complete'|'enterprise'} Plan */

const ALL = /** @type {Plan[]} */ (['free', 'starter', 'pro', 'clinic_complete', 'enterprise']);
const PAID = /** @type {Plan[]} */ (['starter', 'pro', 'clinic_complete', 'enterprise']);

/** @type {Record<string, Plan[]>} feature → plans that include it */
export const FEATURE_PLANS = {
  onlineBooking: ALL,
  digitalPrescriptions: ALL,
  liveQueue: ALL,
  emailReminders: PAID,
  whatsappReminders: PAID,
  smsReminders: PAID,
  clinicWebsite: PAID,
  enquiryForm: PAID,
  analyticsBasic: PAID,
  portalGallery: ['pro', 'clinic_complete', 'enterprise'],
  reviewRequests: ['pro', 'clinic_complete', 'enterprise'],
  analytics: ['pro', 'enterprise'],
  noShowAlerts: ['pro', 'enterprise'],
  winBackCampaigns: ['pro', 'enterprise'],
  waitlist: ['pro', 'enterprise'],
  // Enterprise only
  brandedPortal: ['enterprise'],
  customSubdomain: ['enterprise'],
  customAppointmentFields: ['enterprise'],
  dedicatedOnboarding: ['enterprise'],
};

/** @param {Plan} plan @param {string} feature */
export function planHas(plan, feature) {
  const plans = FEATURE_PLANS[feature];
  if (!plans) throw new Error(`Unknown plan feature "${feature}"`);
  return plans.includes(plan);
}
