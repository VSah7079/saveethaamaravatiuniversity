import assert from "node:assert/strict";
import test from "node:test";
import {
  createSessionToken,
  hashPassword,
  hashRateLimitKey,
  hashSessionToken,
  verifyPassword,
} from "../lib/studentAuth.js";

test("password hashes verify without exposing the original password", async () => {
  const password = "a-long-test-password";
  const encoded = await hashPassword(password);

  assert.notEqual(encoded, password);
  assert.match(encoded, /^scrypt\$32768\$8\$1\$/);
  assert.equal(await verifyPassword(password, encoded), true);
  assert.equal(await verifyPassword("incorrect-password", encoded), false);
});

test("malformed password hashes are rejected", async () => {
  assert.equal(await verifyPassword("password", "not-a-password-hash"), false);
});

test("session tokens are random and only their hashes are persisted", () => {
  const first = createSessionToken();
  const second = createSessionToken();

  assert.notEqual(first, second);
  assert.notEqual(hashSessionToken(first), first);
  assert.equal(hashSessionToken(first), hashSessionToken(first));
  assert.notEqual(hashRateLimitKey("127.0.0.1"), "127.0.0.1");
});
