import { z } from "zod";

const WHITESPACE_PATTERN = /\s/;

function hasControlCharacter(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Validates that a string is an absolute HTTP or HTTPS URL without control characters or whitespace.
 */
export function isSafeHttpUrl(value: string): boolean {
  if (value.length === 0 || WHITESPACE_PATTERN.test(value) || hasControlCharacter(value)) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  return parsed.hostname.length > 0;
}

/**
 * Returns the canonical URL string if safe (`http:` or `https:`), or `null` otherwise.
 */
export function normalizeSafeHttpUrl(value: string): string | null {
  const trimmed = value.trim();
  if (!isSafeHttpUrl(trimmed)) {
    return null;
  }
  return new URL(trimmed).toString();
}

export const SafeHttpUrlSchema = z
  .string()
  .refine(isSafeHttpUrl, {
    message: "URL must be a valid absolute http:// or https:// URL",
  });
