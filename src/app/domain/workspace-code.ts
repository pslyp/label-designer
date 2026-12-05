/**
 * "รหัสพื้นที่ทำงาน" — ตัวระบุงานของผู้ใช้ (ไม่มีระบบล็อกอิน) ใครถือรหัสนี้เปิดงานเดียวกันได้
 * จึงต้องสุ่มยาก: 16 ไบต์ (128 บิต) เข้ารหัส base64url = 22 ตัวอักษร
 * ฟังก์ชันในไฟล์นี้เป็นฟังก์ชันล้วน (ไม่แตะเบราว์เซอร์) เพื่อทดสอบได้ง่าย
 */

/** รูปแบบเดียวกับที่ API ตรวจ (WorkspaceKey.cs) */
const PATTERN = /^[A-Za-z0-9_-]{22,64}$/;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const HASH_PREFIX = '#ws=';

export function isWorkspaceCode(value: unknown): value is string {
  return typeof value === 'string' && PATTERN.test(value);
}

/** แปลงไบต์เป็น base64url แบบไม่มี padding (ไบต์ 16 ตัว → 22 ตัวอักษร) */
export function encodeBase64Url(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = bytes[i + 1];
    const b2 = bytes[i + 2];
    out += ALPHABET[b0 >> 2];
    out += ALPHABET[((b0 & 3) << 4) | ((b1 ?? 0) >> 4)];
    if (b1 !== undefined) out += ALPHABET[((b1 & 15) << 2) | ((b2 ?? 0) >> 6)];
    if (b2 !== undefined) out += ALPHABET[b2 & 63];
  }
  return out;
}

/** สร้างรหัสใหม่จากตัวสุ่มที่ส่งเข้ามา (ในเบราว์เซอร์ใช้ crypto.getRandomValues) */
export function newWorkspaceCode(fillRandom: (bytes: Uint8Array) => void): string {
  const bytes = new Uint8Array(16);
  fillRandom(bytes);
  return encodeBase64Url(bytes);
}

/** อ่านรหัสจากส่วน # ของ URL (เช่น "#ws=abc…") — ไม่ใช่รหัสที่ถูกต้อง → null */
export function codeFromHash(hash: string): string | null {
  if (!hash.startsWith(HASH_PREFIX)) return null;
  const code = hash.slice(HASH_PREFIX.length);
  return isWorkspaceCode(code) ? code : null;
}

export function hashFor(code: string): string {
  return HASH_PREFIX + code;
}

/** ผู้ใช้อาจวางทั้งลิงก์หรือแค่รหัส — ดึงรหัสออกมาให้ (ไม่ถูกต้อง → null) */
export function parseWorkspaceInput(input: string): string | null {
  const text = input.trim();
  const at = text.indexOf(HASH_PREFIX);
  const candidate = at >= 0 ? text.slice(at + HASH_PREFIX.length) : text;
  return isWorkspaceCode(candidate) ? candidate : null;
}
