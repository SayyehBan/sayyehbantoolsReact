/**
 * Compute lowercase hex SHA-256 hash using Web Crypto API (works in browsers & Node 18+).
 */
export async function computeSha256Hex(input: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto is not available in this environment.');
  }
  const encoded = new TextEncoder().encode(input);
  const digest = await subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const DEFAULT_WEAK_PASSWORDS = new Set([
  '123456',
  '12345678',
  '123456789',
  'password',
  'qwerty',
  'abc123',
  '111111',
  '000000',
  'admin',
  'admin123',
]);

/**
 * Check whether a password matches a built-in or custom common-password list (plaintext or SHA-256 hashes).
 */
export async function isWeakPassword(
  password: string,
  commonHashesOrPlaintext?: ReadonlySet<string> | readonly string[]
): Promise<boolean> {
  if (!password) return true;
  if (DEFAULT_WEAK_PASSWORDS.has(password.toLowerCase())) return true;
  if (!commonHashesOrPlaintext) return false;

  const set =
    commonHashesOrPlaintext instanceof Set
      ? commonHashesOrPlaintext
      : new Set(commonHashesOrPlaintext);

  if (set.has(password)) return true;
  const hash = await computeSha256Hex(password);
  return set.has(hash);
}
