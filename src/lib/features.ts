// Wording that depends on feature switches (content/features.json). Pure, unit-tested.

/** Channel lists used in consent and legal copy: WhatsApp is only named while it is switched on. */
export function channelPhrases(whatsappEnabled: boolean): Record<'contactMethods' | 'messageServices' | 'confirmationChannels', string> {
  return whatsappEnabled
    ? { contactMethods: 'SMS, WhatsApp, phone or email', messageServices: 'SMS, WhatsApp and email', confirmationChannels: 'SMS, WhatsApp or email' }
    : { contactMethods: 'SMS, phone or email', messageServices: 'SMS and email', confirmationChannels: 'SMS or email' };
}
