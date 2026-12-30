import { beforeAll, describe, expect, it } from "vitest";
// @ts-expect-error plain JS helper
import { asUser, createDatabase } from "./support/database.mjs";

const PRD = "20261230090000";
const TABLES = [
  "profiles",
  "checkins",
  "microtasks",
  "journal_entries",
  "analyses",
  "memory_items",
  "action_plans",
  "plan_activities",
  "coach_messages",
  "user_roles",
  "admin_notifications",
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
let db: Any;
let ann: string;
let bob: string;

async function addUser(target: Any, email: string): Promise<string> {
  return (await target.query("INSERT INTO auth.users (email) VALUES ($1) RETURNING id", [email]))
    .rows[0].id;
}
const as = (id: string | null, sql: string, params: unknown[] = []) =>
  asUser(db, id, (tx: Any) => tx.query(sql, params)).then((r: Any) => r.rows);

beforeAll(async () => {
  db = await createDatabase();
  ann = await addUser(db, "ann@example.test");
  bob = await addUser(db, "bob@example.test");
  await as(ann, "INSERT INTO checkins (user_id, mood) VALUES ($1, 'sad')", [ann]);
  const [e] = await as(
    ann,
    "INSERT INTO journal_entries (user_id, content) VALUES ($1, 'x') RETURNING id",
    [ann],
  );
  await as(
    ann,
    "INSERT INTO analyses (entry_id, user_id, summary, suggestion, model) VALUES ($1, $2, 's', 's', 'm')",
    [e.id, ann],
  );
  await as(ann, "INSERT INTO memory_items (user_id, context) VALUES ($1, 'c')", [ann]);
  await as(ann, "INSERT INTO coach_messages (user_id, role, content) VALUES ($1, 'user', 'hi')", [
    ann,
  ]);
  const [p] = await as(
    ann,
    "INSERT INTO action_plans (user_id, goal) VALUES ($1, 'g') RETURNING id",
    [ann],
  );
  await as(ann, "INSERT INTO plan_activities (plan_id, user_id, title) VALUES ($1, $2, 't')", [
    p.id,
    ann,
  ]);
});

describe("access rules", () => {
  it("lets a user read their own rows", async () => {
    for (const t of [
      "checkins",
      "journal_entries",
      "analyses",
      "memory_items",
      "coach_messages",
      "action_plans",
      "plan_activities",
    ])
      expect(await as(ann, `SELECT * FROM ${t}`), t).toHaveLength(1);
  });

  it("hides them from everyone else, admins included", async () => {
    await db.query("INSERT INTO user_roles (user_id, role) VALUES ($1, 'admin')", [bob]);
    for (const t of TABLES)
      expect(
        await as(bob, `SELECT * FROM ${t} WHERE to_jsonb(${t})::text LIKE '%${ann}%'`),
        t,
      ).toHaveLength(0);
  });

  it("blocks writing as, or attaching to, another user", async () => {
    await expect(
      as(bob, "INSERT INTO journal_entries (user_id, content) VALUES ($1, 'x')", [ann]),
    ).rejects.toThrow(/row-level security/);
    const [{ id }] = (await db.query("SELECT id FROM journal_entries")).rows;
    await expect(
      as(
        bob,
        "INSERT INTO analyses (entry_id, user_id, summary, suggestion, model) VALUES ($1, $2, 's', 's', 'm')",
        [id, bob],
      ),
    ).rejects.toThrow();
  });

  it("gives signed-out visitors nothing", async () => {
    await expect(as(null, "SELECT * FROM journal_entries")).rejects.toThrow(/permission denied/);
    await expect(as(null, "SELECT delete_own_account()")).rejects.toThrow(/permission denied/);
  });
});

describe("AI quota", () => {
  it("stops at 60 calls a day and can't be reset by the user", async () => {
    const results = await asUser(db, ann, async (tx: Any) => {
      const out = [];
      for (let i = 0; i < 61; i++)
        out.push((await tx.query("SELECT consume_ai_quota() AS ok")).rows[0].ok);
      return out;
    });
    expect(results.filter(Boolean)).toHaveLength(60);
    expect(results[60]).toBe(false);
    await expect(as(ann, "DELETE FROM ai_usage")).rejects.toThrow(/permission denied/);
  });
});

describe("delete_own_account", () => {
  it("removes the caller and all their data, and nobody else", async () => {
    await as(ann, "SELECT delete_own_account()");
    for (const t of [...TABLES, "ai_usage"])
      expect(
        (await db.query(`SELECT * FROM ${t} WHERE to_jsonb(${t})::text LIKE '%${ann}%'`)).rows,
        t,
      ).toHaveLength(0);
    expect((await db.query("SELECT id FROM auth.users")).rows).toEqual([{ id: bob }]);
  });
});

describe("migrating existing data", () => {
  it("keeps old check-ins and marks them analysed; reads worked for nobody before", async () => {
    const old = await createDatabase({ upTo: PRD });
    const user = await addUser(old, "old@example.test");
    await old.query(
      "INSERT INTO checkins (user_id, entry_text, primary_emotion) VALUES ($1, 'old note', 'calm')",
      [user],
    );
    await expect(
      asUser(old, user, (tx: Any) => tx.query("SELECT * FROM checkins")),
    ).rejects.toThrow(/has_role/);

    const { readFile, readdir } = await import("node:fs/promises");
    const dir = new URL("../supabase/migrations/", import.meta.url);
    const file = (await readdir(dir)).find((f) => f.startsWith(PRD))!;
    await old.exec(await readFile(new URL(file, dir), "utf8"));
    const { rows } = await asUser(old, user, (tx: Any) =>
      tx.query("SELECT entry_text, mood, analysis_status FROM checkins"),
    );
    expect(rows).toEqual([{ entry_text: "old note", mood: null, analysis_status: "complete" }]);
  });
});
