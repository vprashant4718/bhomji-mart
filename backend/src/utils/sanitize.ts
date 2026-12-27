/**
 * Escapes regex metacharacters and bounds length to prevent ReDoS & regex injection.
 */
export const escapeRegex = (input: unknown, maxLength = 100): string => {
  const str = String(input ?? '').trim().slice(0, maxLength);
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/**
 * Recursively strips MongoDB operator keys ($...) and prototype-pollution keys
 * from user-controlled objects without mutating primitives.
 */
export const stripDangerousKeys = (value: any, depth = 0): any => {
  if (depth > 10 || value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, depth + 1));
  }

  const clean: Record<string, any> = {};
  for (const [key, val] of Object.entries(value)) {
    if (DANGEROUS_KEYS.has(key) || key.startsWith('$') || key.includes('.')) {
      continue;
    }
    clean[key] = stripDangerousKeys(val, depth + 1);
  }
  return clean;
};

/**
 * Escapes HTML special characters to prevent reflected/stored XSS.
 */
export const escapeHtml = (input: string): string => {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};
