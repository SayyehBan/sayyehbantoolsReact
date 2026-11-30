/**
 * Generate a cryptographically random 8-digit zero-padded string.
 */
export function generateUniqueNumber(): string {
  const gCrypto = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  let num: number;
  if (gCrypto && typeof gCrypto.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    gCrypto.getRandomValues(arr);
    num = arr[0] % 100000000;
  } else {
    num = Math.floor(Math.random() * 100000000);
  }
  return String(num).padStart(8, '0');
}

/**
 * Generate a random 16-character alphanumeric string (lowercase letters + digits).
 */
export function generate16ValueRandom(): string {
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const numbers = '0123456789';
  let out = '';
  for (let i = 0; i < 16; i++) {
    if (Math.random() < 0.5) {
      out += letters[Math.floor(Math.random() * letters.length)];
    } else {
      out += numbers[Math.floor(Math.random() * numbers.length)];
    }
  }
  return out;
}
