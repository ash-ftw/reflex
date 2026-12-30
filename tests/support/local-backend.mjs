// Stand-in for Supabase and Gemini, for running the app with no cloud services:
//   npm run dev:backend      (then `npm run dev:local` in a second terminal)
// It covers only the auth and REST calls this app makes. Data is in memory.
// Password reset links are printed here instead of emailed.
import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { asUser, createDatabase } from "./database.mjs";

const PORT = Number(process.env.PORT ?? 54321);
const SECRET = "local-only";
const db = await createDatabase();
let aiMode = "ok";

const b64 = (v) => Buffer.from(JSON.stringify(v)).toString("base64url");
const sign = (s) => createHmac("sha256", SECRET).update(s).digest("base64url");
function session(user) {
  const exp = Math.floor(Date.now() / 1000) + 3600 * 12;
  const body = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: user.id, email: user.email, role: "authenticated", aud: "authenticated", exp })}`;
  return {
    access_token: `${body}.${sign(body)}`,
    token_type: "bearer",
    expires_in: 3600 * 12,
    expires_at: exp,
    refresh_token: randomUUID(),
    user: publicUser(user),
  };
}
const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  aud: "authenticated",
  role: "authenticated",
  app_metadata: {},
  user_metadata: {},
  created_at: u.created_at,
});
function userIdFrom(req) {
  const [h, p, s] = (req.headers.authorization ?? "").replace("Bearer ", "").split(".");
  if (!s || sign(`${h}.${p}`) !== s) return null;
  return JSON.parse(Buffer.from(p, "base64url")).sub;
}

class HttpError extends Error {
  constructor(status, body) {
    super(body.message ?? body.msg);
    this.status = status;
    this.body = body;
  }
}

async function auth(path, url, req, body) {
  if (path === "signup") {
    const { rows } = await db.query(
      "INSERT INTO auth.users (email, password) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING *",
      [body.email, body.password],
    );
    if (!rows[0])
      throw new HttpError(422, { code: "user_already_exists", msg: "User already registered" });
    return session(rows[0]);
  }
  if (path === "token") {
    const { rows } = await db.query("SELECT * FROM auth.users WHERE email = $1 AND password = $2", [
      body.email ?? null,
      body.password ?? null,
    ]);
    if (!rows[0])
      throw new HttpError(400, { code: "invalid_credentials", msg: "Invalid login credentials" });
    return session(rows[0]);
  }
  if (path === "recover") {
    const { rows } = await db.query("SELECT * FROM auth.users WHERE email = $1", [body.email]);
    if (rows[0]) {
      const s = session(rows[0]);
      const hash = new URLSearchParams({
        access_token: s.access_token,
        refresh_token: s.refresh_token,
        expires_in: s.expires_in,
        expires_at: s.expires_at,
        token_type: "bearer",
        type: "recovery",
      });
      console.log(`RESET LINK ${url.searchParams.get("redirect_to")}#${hash}`);
    }
    return {};
  }
  if (path === "logout") return null;
  if (path === "user") {
    const { rows } = await db.query("SELECT * FROM auth.users WHERE id = $1", [userIdFrom(req)]);
    if (!rows[0]) throw new HttpError(403, { code: "user_not_found", msg: "User not found" });
    if (req.method === "PUT")
      await db.query("UPDATE auth.users SET password = $2 WHERE id = $1", [
        rows[0].id,
        body.password,
      ]);
    return publicUser(rows[0]);
  }
  throw new HttpError(404, { msg: `Not emulated: auth/${path}` });
}

const ident = (s) => {
  if (!/^[a-z_]+$/.test(s)) throw new HttpError(400, { message: `Bad identifier ${s}` });
  return `"${s}"`;
};
const OPS = { eq: "=", gte: ">=", lte: "<=", gt: ">", lt: "<" };

async function rest(path, url, req, body) {
  const q = url.searchParams;
  const params = [];
  const p = (v) => `$${params.push(v)}`;
  if (path.startsWith("rpc/")) {
    const { rows } = await asUser(db, userIdFrom(req), (tx) =>
      tx.query(`SELECT public.${ident(path.slice(4))}() AS r`),
    );
    return rows[0].r === "" ? null : rows[0].r;
  }
  const table = `public.${ident(path)}`;
  const where = [];
  for (const [k, v] of q) {
    if (["select", "order", "limit", "offset", "columns", "on_conflict"].includes(k)) continue;
    const [op, ...rest] = v.split(".");
    if (!OPS[op]) throw new HttpError(400, { message: `Filter not emulated: ${k}=${v}` });
    where.push(`t.${ident(k)} ${OPS[op]} ${p(rest.join("."))}`);
  }
  const cond = where.length ? `WHERE ${where.join(" AND ")}` : "";
  let sql;
  if (req.method === "GET") {
    const order = q
      .get("order")
      ?.split(",")
      .map((o) => {
        const [c, dir] = o.split(".");
        return `t.${ident(c)} ${dir === "desc" ? "DESC" : "ASC"}`;
      });
    sql = `SELECT to_jsonb(t) AS r FROM ${table} t ${cond} ${order ? `ORDER BY ${order}` : ""} LIMIT ${Number(q.get("limit") ?? 1000)} OFFSET ${Number(q.get("offset") ?? 0)}`;
  } else if (req.method === "POST") {
    const rows = [body].flat();
    const keys = [...new Set(rows.flatMap(Object.keys))];
    const cols = keys.map(ident);
    const conflict = q.get("on_conflict");
    sql = `INSERT INTO ${table} AS t (${cols}) SELECT ${cols} FROM jsonb_populate_recordset(null::${table}, ${p(JSON.stringify(rows))}) ${
      conflict
        ? `ON CONFLICT (${ident(conflict)}) DO UPDATE SET ${cols.map((c) => `${c} = excluded.${c}`)}`
        : ""
    } RETURNING to_jsonb(t) AS r`;
  } else if (req.method === "PATCH") {
    const cols = Object.keys(body).map(ident);
    sql = `UPDATE ${table} t SET ${cols.map((c) => `${c} = n.${c}`)} FROM jsonb_populate_record(null::${table}, ${p(JSON.stringify(body))}) n ${cond} RETURNING to_jsonb(t) AS r`;
  } else {
    sql = `DELETE FROM ${table} t ${cond} RETURNING to_jsonb(t) AS r`;
  }
  const { rows } = await asUser(db, userIdFrom(req), (tx) => tx.query(sql, params));
  const want = (q.get("select") ?? "*").split(",");
  const out = rows.map(({ r }) =>
    want[0] === "*" ? r : Object.fromEntries(want.map((c) => [c, r[c]])),
  );
  if ((req.headers.accept ?? "").includes("pgrst.object")) {
    if (out.length !== 1)
      throw new HttpError(406, {
        code: "PGRST116",
        message: "Expected exactly one row",
        details: `The result contains ${out.length} rows`,
      });
    return out[0];
  }
  return out;
}

const AI = {
  micro_tasks: {
    crisis: false,
    primary_emotion: "overwhelmed",
    stress_level: 8,
    energy_level: 4,
    confidence_level: 5,
    motivation_level: 6,
    triggers: ["exams"],
    summary: "Exams are weighing on you today.",
    insight: "Exams have come up before when your stress is high.",
    memories: ["Has final exams this term"],
    micro_tasks: [
      {
        title: "Walk around the block",
        description: "Leave your phone behind.",
        category: "physical",
        duration_minutes: 10,
      },
      {
        title: "List tomorrow's topics",
        description: "Pick only three.",
        category: "productivity",
        duration_minutes: 5,
      },
      {
        title: "Message a friend",
        description: "Say how your day went.",
        category: "social",
        duration_minutes: 5,
      },
    ],
  },
  suggestion: {
    crisis: false,
    emotions: ["worried", "hopeful"],
    triggers: ["exams"],
    summary: "You're worried about exams but can see a way through.",
    suggestion: "Try one 25-minute study block tonight.",
    memories: [],
  },
  prompts: {
    prompts: [
      "What would make exams feel lighter?",
      "What went right today?",
      "Who can you study with?",
    ],
  },
  activities: {
    crisis: false,
    rationale: "Short blocks suit the low energy in your recent check-ins.",
    activities: [
      {
        title: "Plan three study blocks",
        description: "Put them in your calendar.",
        duration_minutes: 15,
      },
      { title: "Do the first block", description: "Phone in another room.", duration_minutes: 25 },
    ],
  },
  reply: {
    crisis: false,
    reply: "That sounds tiring. What is the smallest piece you could finish today?",
  },
};

function ai(body) {
  if (aiMode === "down") throw new HttpError(503, { error: { message: "down" } });
  const props = body.response_format?.json_schema?.schema?.properties ?? {};
  const key = Object.keys(AI).find((k) => k in props);
  if (!key) throw new HttpError(400, { error: { message: "No JSON schema in the request" } });
  let out = AI[key];
  if (aiMode === "crisis") out = { ...out, crisis: true };
  if (aiMode === "diagnosis")
    out = {
      ...out,
      reply: "You probably have clinical depression.",
      summary: "You have depression.",
    };
  if (aiMode === "malformed") out = { nonsense: true };
  return {
    id: "local",
    object: "chat.completion",
    created: 0,
    model: body.model,
    choices: [
      {
        index: 0,
        finish_reason: "stop",
        message: { role: "assistant", content: JSON.stringify(out) },
      },
    ],
    usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
  };
}

createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const cors = {
    "access-control-allow-origin": "*",
    "access-control-allow-headers": req.headers["access-control-request-headers"] ?? "*",
    "access-control-allow-methods": "*",
  };
  if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
  try {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    const body = raw ? JSON.parse(raw) : undefined;
    let out;
    if (url.pathname.startsWith("/auth/v1/"))
      out = await auth(url.pathname.slice(9), url, req, body);
    else if (url.pathname.startsWith("/rest/v1/"))
      out = await rest(url.pathname.slice(9), url, req, body);
    else if (url.pathname === "/ai/chat/completions") out = ai(body);
    else if (url.pathname === "/__ai") out = { mode: (aiMode = body.mode) };
    else throw new HttpError(404, { message: `Not emulated: ${url.pathname}` });
    res.writeHead(200, { ...cors, "content-type": "application/json" }).end(JSON.stringify(out));
  } catch (e) {
    if (!(e instanceof HttpError)) console.error(req.method, req.url, e.message);
    res
      .writeHead(e.status ?? 400, { ...cors, "content-type": "application/json" })
      .end(JSON.stringify(e.body ?? { code: e.code, message: e.message }));
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Local backend on http://127.0.0.1:${PORT}`));
