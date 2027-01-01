export const internationalPhonePattern = /^\+[1-9]\d{7,14}$/;

export const internationalPhoneMessage =
  'phoneNumber must be in international format, for example +919876543210';

export const passwordLength = { min: 8, max: 128 } as const;
