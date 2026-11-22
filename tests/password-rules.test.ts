import { test } from "node:test";
import assert from "node:assert/strict";
import { checkNewPassword, MIN_PASSWORD_LENGTH } from "../src/lib/password-rules.ts";

const ok = "correct horse battery";

test("accepts a long, matching, new password", () => {
  assert.equal(checkNewPassword("old-password-1", ok, ok), null);
});

test("rejects one shorter than the minimum", () => {
  const short = "x".repeat(MIN_PASSWORD_LENGTH - 1);
  assert.match(checkNewPassword("old", short, short) ?? "", /לפחות/);
  const exact = "x".repeat(MIN_PASSWORD_LENGTH);
  assert.equal(checkNewPassword("old", exact, exact), null);
});

test("rejects a confirmation that does not match", () => {
  assert.match(checkNewPassword("old", ok, ok + "!") ?? "", /אינן זהות/);
});

test("rejects the current password", () => {
  assert.match(checkNewPassword(ok, ok, ok) ?? "", /זהה/);
});
