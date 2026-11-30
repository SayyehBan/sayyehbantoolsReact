/**
 * Validate an IPv4 address string.
 */
export function isValidIPAddress(ipAddress: string | null | undefined): boolean {
  if (!ipAddress) return false;
  if (!/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(ipAddress)) return false;
  const parts = ipAddress.split('.');
  if (parts.length !== 4) return false;
  return parts.every((p) => {
    const n = Number(p);
    return Number.isInteger(n) && n >= 0 && n <= 255;
  });
}

/**
 * Convert an IPv4 address string (e.g. "192.168.0.1") to a 32-bit unsigned integer.
 */
export function ipToNumber(ipAddress: string): number {
  if (!ipAddress) throw new Error('آدرس IP نامعتبر است');
  if (!isValidIPAddress(ipAddress)) throw new Error('فرمت آدرس IP نامعتبر است');
  const [a, b, c, d] = ipAddress.split('.').map(Number);
  return a * 16777216 + b * 65536 + c * 256 + d;
}

/**
 * Convert a 32-bit unsigned integer to an IPv4 address string.
 */
export function numberToIPAddress(ipNumber: number): string {
  if (!Number.isInteger(ipNumber) || ipNumber < 0 || ipNumber > 4294967295) {
    throw new Error('عدد IP نامعتبر است');
  }
  const o1 = Math.floor(ipNumber / 16777216);
  const o2 = Math.floor((ipNumber % 16777216) / 65536);
  const o3 = Math.floor((ipNumber % 65536) / 256);
  const o4 = ipNumber % 256;
  return `${o1}.${o2}.${o3}.${o4}`;
}
