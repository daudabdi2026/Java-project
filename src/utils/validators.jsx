export function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value || '');
}

export function isValidPassword(value) {
  return typeof value === 'string' && value.length >= 9 && value.length <= 20;
}

export function isValidFullName(value) {
  return typeof value === 'string' && value.trim().length >= 3 && value.trim().length <= 100;
}

export function required(value) {
  if (value === null || value === undefined) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  return true;
}

export function isPositiveNumber(value) {
  const n = Number(value);
  return !Number.isNaN(n) && n > 0;
}

export function isNonNegativeNumber(value) {
  const n = Number(value);
  return !Number.isNaN(n) && n >= 0;
}
