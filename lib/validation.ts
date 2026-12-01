export interface PersonalInfo {
  name: string;
  email: string;
  phone: string;
}

export type InfoErrors = Partial<Record<keyof PersonalInfo, string>>;

/**
 * Email must have a real domain with a TLD of at least 2 characters,
 * so `a@b.c` and `ash@loremcompany` are rejected — the same rule used
 * in the newsletter-signup fix.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateInfo(info: PersonalInfo): InfoErrors {
  const errors: InfoErrors = {};
  if (!info.name.trim()) errors.name = "This field is required";
  if (!info.email.trim()) errors.email = "This field is required";
  else if (!EMAIL_PATTERN.test(info.email.trim())) {
    errors.email = "Please enter a valid email address";
  }
  const phoneDigits = info.phone.replace(/\D/g, "");
  if (!info.phone.trim()) errors.phone = "This field is required";
  else if (phoneDigits.length < 7 || phoneDigits.length > 15) {
    errors.phone = "Please enter a valid phone number";
  }
  return errors;
}
