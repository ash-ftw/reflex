import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, expect, it } from "vitest";
import { z } from "zod";
import { runModel } from "../src/lib/ai.server";
import { STYLES } from "../src/lib/profile-options";

let server: Server;
let system = "";

beforeAll(async () => {
  server = createServer(async (req, res) => {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    system = JSON.parse(raw).messages[0].content;
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        id: "t",
        object: "chat.completion",
        created: 0,
        model: "t",
        choices: [
          { index: 0, finish_reason: "stop", message: { role: "assistant", content: '{"a":"b"}' } },
        ],
      }),
    );
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  process.env.GEMINI_API_KEY = "test";
  process.env.GEMINI_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => void server.close());

async function toneFor(style: string | null) {
  const db = {
    from: () => ({
      select: () => ({
        maybeSingle: async () => ({ data: { ai_consent: true, communication_style: style } }),
      }),
    }),
    rpc: async () => ({ data: true, error: null }),
  } as unknown as Parameters<typeof runModel>[0];
  const result = await runModel(db, { schema: z.object({ a: z.string() }), prompt: "hi" });
  expect(result.ok).toBe(true);
  return system.split("\n").at(-1);
}

it("sends a different tone to the AI for every style, and adapts for adaptive", async () => {
  const tones = [];
  for (const s of STYLES) tones.push(await toneFor(s.id));
  expect(new Set(tones).size).toBe(STYLES.length);
  expect(await toneFor("adaptive")).toContain("match the user's latest message");
  expect(await toneFor(null)).toBe(await toneFor("supportive"));
});
