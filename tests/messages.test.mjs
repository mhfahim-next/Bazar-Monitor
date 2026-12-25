// The contact page's messages.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { freshDb, runAs } from "./helpers.mjs";

const [ADMIN, A, B] = "0ab".split("").map((x) => `00000000-0000-4000-8000-00000000000${x}`);
let db, as;

before(async () => {
  db = await freshDb();
  as = runAs(db);
  await db.query("insert into auth.users select unnest($1::uuid[])", [[ADMIN, A, B]]);
  await db.query("insert into public.admins values ($1)", [ADMIN]);
});

const call = (user, fn, ...args) =>
  as("authenticated", user, `select * from public.${fn}(${args.map((_, i) => `$${i + 1}`).join(",")})`, args);

test("a message reaches the admin and leaves the list once seen", async () => {
  await call(A, "send_message", "  আলুর দাম ভুল দেখাচ্ছে।\nঠিক করুন। \n", " রহিম ", "");
  const [m] = await call(ADMIN, "admin_messages");
  assert.deepEqual([m.name, m.contact, m.message], ["রহিম", null, "আলুর দাম ভুল দেখাচ্ছে।\nঠিক করুন।"]);
  await call(ADMIN, "admin_close_message", m.id);
  assert.equal((await call(ADMIN, "admin_messages")).length, 0);
});

test("empty, short and overlong messages are refused", async () => {
  for (const args of [["   "], [null], ["ছোট"], ["ক".repeat(2001)], ["ঠিকঠাক লম্বা বার্তা", "ক".repeat(61)], ["ঠিকঠাক লম্বা বার্তা", null, "1".repeat(121)]])
    await assert.rejects(call(B, "send_message", ...args), /BAD_MESSAGE/);
});

test("one person can send five a day", async () => {
  for (let i = 0; i < 5; i++) await call(B, "send_message", `এটা বার্তা নম্বর ${i}`);
  await assert.rejects(call(B, "send_message", "এটা ছয় নম্বর বার্তা"), /MESSAGE_LIMIT/);
});

test("only the admin can read messages", async () => {
  await assert.rejects(call(A, "admin_messages"), /NOT_ADMIN/);
  await assert.rejects(call(A, "admin_close_message", 1), /NOT_ADMIN/);
  await assert.rejects(call(null, "send_message", "এটা একটা বার্তা"), /NOT_SIGNED_IN/);
  for (const q of ["send_message('এটা একটা বার্তা')", "admin_messages()", "admin_close_message(1)"])
    await assert.rejects(as("anon", null, `select public.${q}`), /permission denied/);
  for (const user of [A, ADMIN])
    await assert.rejects(as("authenticated", user, "select * from public.contact_messages"), /permission denied/);
});
