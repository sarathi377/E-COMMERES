/**
 * Shared validation helpers for customer contact & delivery details.
 * Tailored for Indian mobile numbers (+91 / 10-digit) and delivery addresses.
 */

const STORE_PICKUP_PATTERN = /^(store\s*)?pick\s*-?\s*up\b/i
const ALLOWED_PHONE_CHARS = /^\+?[\d\s\-()]+$/

export function validatePhone(raw = '', { required = true } = {}) {
  const trimmed = String(raw).trim()

  if (!trimmed) {
    return required
      ? { valid: false, error: 'Please enter your phone number.' }
      : { valid: true, value: '' }
  }

  if (!ALLOWED_PHONE_CHARS.test(trimmed)) {
    return {
      valid: false,
      error: 'Phone number can only contain digits, spaces, hyphens, or a leading +.',
    }
  }

  // Reject a '+' anywhere other than the start
  if (trimmed.indexOf('+') > 0) {
    return {
      valid: false,
      error: 'Please enter a valid 10-digit mobile number (e.g. +91 98765 43210).',
    }
  }

  const digits = trimmed.replace(/\D/g, '')
  let localDigits = digits

  if (trimmed.startsWith('+91') && digits.length === 12) {
    localDigits = digits.slice(2)
  } else if (digits.length === 12 && digits.startsWith('91')) {
    localDigits = digits.slice(2)
  } else if (digits.length === 11 && digits.startsWith('0')) {
    localDigits = digits.slice(1)
  }

  if (localDigits.length !== 10 || !/^[6-9]\d{9}$/.test(localDigits)) {
    return {
      valid: false,
      error: 'Enter a valid 10-digit Indian mobile number starting with 6–9 (e.g. 98765 43210).',
    }
  }

  return {
    valid: true,
    value: `+91 ${localDigits.slice(0, 5)} ${localDigits.slice(5)}`,
  }
}

export function validateAddress(raw = '', { required = true } = {}) {
  const trimmed = String(raw).trim()

  if (!trimmed) {
    return required
      ? { valid: false, error: 'Please enter your delivery address or "Store Pickup".' }
      : { valid: true, value: '' }
  }

  if (STORE_PICKUP_PATTERN.test(trimmed)) {
    return { valid: true, value: trimmed }
  }

  if (trimmed.length < 10) {
    return {
      valid: false,
      error: 'Please enter a complete address (at least 10 characters, e.g. Door no, Street, Area).',
    }
  }

  if (trimmed.length > 300) {
    return {
      valid: false,
      error: 'Address must be 300 characters or fewer.',
    }
  }

  if (!/[a-zA-Z]{3,}/.test(trimmed)) {
    return {
      valid: false,
      error: 'Address must include street or area name letters.',
    }
  }

  return { valid: true, value: trimmed }
}
