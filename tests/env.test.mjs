import { test } from "node:test";
import assert from "node:assert/strict";
import { checkEnv } from "../lib/check-env.mjs";

const good = { NEXT_PUBLIC_SUPABASE_URL: "https://abcd.supabase.co", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_x" };
const jwt = (role) => `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.x`;

test("correct settings pass", () => {
  checkEnv(good, true);
  checkEnv({ ...good, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: jwt("anon") }, true);
  checkEnv({}, false);
});

test("secrets and wrong URLs are refused without being repeated", () => {
  const url = "postgresql://postgres:hunter2@db.abcd.supabase.co:5432/postgres";
  assert.throws(() => checkEnv({ ...good, NEXT_PUBLIC_SUPABASE_URL: url }, false),
    (e) => /Project URL/.test(e.message) && !e.message.includes("hunter2"));
  for (const key of ["sb_secret_abc", jwt("service_role")])
    assert.throws(() => checkEnv({ ...good, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: key }, false),
      (e) => /holds a secret/.test(e.message) && !e.message.includes(key));
});

test("a real build never ships sample prices by accident", () => {
  assert.throws(() => checkEnv({}, true), /made-up prices/);
  assert.throws(() => checkEnv({ ...good, NEXT_PUBLIC_SUPABASE_URL: "" }, false), /both/);
  checkEnv({ ALLOW_DEMO: "1" }, true);
});
