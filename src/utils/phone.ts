export interface CountryCodeOption {
  code: string;
  label: string;
}

export const COUNTRY_CODES: readonly CountryCodeOption[] = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'USA / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+971', label: 'UAE (+971)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+966', label: 'Saudi Arabia (+966)' },
  { code: '+974', label: 'Qatar (+974)' },
  { code: '+965', label: 'Kuwait (+965)' },
  { code: '+977', label: 'Nepal (+977)' },
];

export interface PhoneValidationResult {
  isValid: boolean;
  isEmpty: boolean;
  normalizedDigits: string;
  displayFormatted: string;
  error?: string;
}

/**
 * Strips formatting characters from a country code and phone number and validates E.164 WhatsApp readiness.
 */
export function validateWhatsAppPhone(
  countryCode: string,
  rawPhone: string
): PhoneValidationResult {
  const trimmed = rawPhone.trim();
  if (!trimmed) {
    return {
      isValid: true,
      isEmpty: true,
      normalizedDigits: '',
      displayFormatted: '',
    };
  }

  const codeDigits = countryCode.replace(/\D/g, '');
  if (!codeDigits || codeDigits.length > 4) {
    return {
      isValid: false,
      isEmpty: false,
      normalizedDigits: '',
      displayFormatted: trimmed,
      error: 'Enter a valid country code (e.g. +91).',
    };
  }

  let localDigits = trimmed.replace(/\D/g, '');

  // If user pasted full international number starting with country code when it's longer than standard local length
  if (localDigits.startsWith(codeDigits) && localDigits.length > codeDigits.length + 6) {
    localDigits = localDigits.slice(codeDigits.length);
  }

  // Strip a single leading trunk '0' commonly typed in India/UK/AU numbers
  if (localDigits.startsWith('0') && localDigits.length >= 10) {
    localDigits = localDigits.slice(1);
  }

  if (codeDigits === '91') {
    if (!/^[6-9]\d{9}$/.test(localDigits)) {
      return {
        isValid: false,
        isEmpty: false,
        normalizedDigits: '',
        displayFormatted: `+91 ${localDigits || trimmed}`,
        error: 'Enter a valid 10-digit Indian mobile number (starting with 6–9).',
      };
    }
    return {
      isValid: true,
      isEmpty: false,
      normalizedDigits: `91${localDigits}`,
      displayFormatted: `+91 ${localDigits.slice(0, 5)} ${localDigits.slice(5)}`,
    };
  }

  const fullDigits = `${codeDigits}${localDigits}`;
  if (localDigits.length < 6 || fullDigits.length < 8 || fullDigits.length > 15) {
    return {
      isValid: false,
      isEmpty: false,
      normalizedDigits: '',
      displayFormatted: `+${codeDigits} ${localDigits}`,
      error: 'Enter a valid international phone number (8–15 digits including country code).',
    };
  }

  return {
    isValid: true,
    isEmpty: false,
    normalizedDigits: fullDigits,
    displayFormatted: `+${codeDigits} ${localDigits}`,
  };
}

/**
 * Strips spaces, brackets, hyphens, and plus symbols from any phone number.
 */
export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[\s()+-]/g, '').replace(/\D/g, '');
}
