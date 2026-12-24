import {
  createHash,
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
} from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const scryptParameters = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const passwordKeyLength = 64;

export async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const key = await scrypt(password, salt, passwordKeyLength, scryptParameters);
  return `scrypt$32768$8$1$${salt}$${Buffer.from(key).toString("hex")}`;
}

export async function verifyPassword(password, encodedHash) {
  const [algorithm, n, r, p, salt, expectedHex, extra] = String(encodedHash ?? "").split("$");
  if (
    extra !== undefined ||
    algorithm !== "scrypt" ||
    n !== "32768" ||
    r !== "8" ||
    p !== "1" ||
    !/^[a-f0-9]{32}$/.test(salt ?? "") ||
    !/^[a-f0-9]{128}$/.test(expectedHex ?? "")
  ) {
    return false;
  }

  const actual = Buffer.from(
    await scrypt(password, salt, passwordKeyLength, scryptParameters),
  );
  const expected = Buffer.from(expectedHex, "hex");
  return timingSafeEqual(actual, expected);
}

export function createSessionToken() {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function hashRateLimitKey(value) {
  return createHash("sha256").update(value).digest("hex");
}
