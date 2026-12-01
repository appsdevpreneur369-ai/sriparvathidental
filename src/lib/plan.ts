// Plan gating for the website. content/plan.json → features. Pure (unit-tested).
import type { PlanName } from './content/schemas';
import { FEATURE_PLANS, planHas } from './plan-matrix.mjs';

export type PlanFeature = keyof typeof FEATURE_PLANS;

export const hasFeature = (plan: PlanName, feature: PlanFeature): boolean => planHas(plan, feature);

/** Patient-facing benefits of the clinic's plan, shown on About/Home. Never lists anything the plan lacks. */
const PATIENT_BENEFITS: { feature: PlanFeature; text: string }[] = [
  { feature: 'onlineBooking', text: 'Book online at any hour, even when the clinic is closed' },
  { feature: 'emailReminders', text: 'Email confirmation and a reminder before your visit' },
  { feature: 'whatsappReminders', text: 'Appointment reminders on WhatsApp' },
  { feature: 'smsReminders', text: 'Appointment reminders by SMS' },
  { feature: 'liveQueue', text: 'A live queue display at the clinic, so you know when you are next' },
  { feature: 'digitalPrescriptions', text: 'Clear digital prescriptions' },
  { feature: 'reviewRequests', text: 'A thank-you after your visit, with an easy way to share feedback' },
  { feature: 'waitlist', text: 'Join a waitlist and be told when an earlier slot opens' },
];

/** WhatsApp is listed only while the clinic's WhatsApp switch (content/features.json) is on. */
export function patientBenefits(plan: PlanName, whatsappEnabled = false): string[] {
  return PATIENT_BENEFITS.filter((b) => hasFeature(plan, b.feature) && (b.feature !== 'whatsappReminders' || whatsappEnabled)).map((b) => b.text);
}
