import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { detectCrisis } from "./safety";

const Content = z.string().trim().min(1).max(10000);

export const listJournal = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [entries, analyses] = await Promise.all([
      supabase
        .from("journal_entries")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase
        .from("analyses")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);
    if (entries.error) throw new Error(entries.error.message);
    if (analyses.error) throw new Error(analyses.error.message);
    const byEntry = new Map(analyses.data.map((a) => [a.entry_id, a]));
    return entries.data.map((e) => ({ ...e, analysis: byEntry.get(e.id) ?? null }));
  });

export const saveJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        id: z.string().uuid().optional(),
        content: Content,
        prompt: z.string().max(500).nullish(),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const crisis = detectCrisis(data.content);
    if (!data.id) {
      const { data: row, error } = await supabase
        .from("journal_entries")
        .insert({
          user_id: userId,
          content: data.content,
          prompt: data.prompt ?? null,
          is_crisis: crisis,
        })
        .select("id")
        .single();
      if (error) throw new Error(error.message);
      return { id: row.id, crisis };
    }
    const { data: row, error } = await supabase
      .from("journal_entries")
      .update({
        content: data.content,
        is_crisis: crisis,
        updated_at: new Date().toISOString(),
      })
      .eq("id", data.id)
      .eq("user_id", userId)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    // The old analysis describes text that no longer exists.
    const { error: dErr } = await supabase
      .from("analyses")
      .delete()
      .eq("entry_id", row.id)
      .eq("user_id", userId);
    if (dErr) throw new Error(dErr.message);
    return { id: row.id, crisis };
  });

export const deleteJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("journal_entries")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const EntrySchema = z.object({
  crisis: z.boolean(),
  emotions: z.array(z.string()).max(5),
  triggers: z.array(z.string()).max(5),
  summary: z.string(),
  suggestion: z.string(),
  memories: z.array(z.string()).max(2),
});

export const analyzeJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: entry, error } = await supabase
      .from("journal_entries")
      .select("id, content, is_crisis, updated_at")
      .eq("id", data.id)
      .eq("user_id", userId)
      .single();
    if (error) throw new Error(error.message);
    if (entry.is_crisis) return { ok: true as const, crisis: true };

    const { runModel, loadContext, remember } = await import("./ai.server");
    const ctx = await loadContext(supabase, userId);
    const result = await runModel(supabase, {
      schema: EntrySchema,
      prompt: `${ctx.text}

The user wrote this journal entry.
<user_data>
${entry.content}
</user_data>

Return:
- emotions: the feelings that show up, one or two lowercase words each.
- triggers: likely causes, as short reusable lowercase labels such as "exams" or "poor sleep". Reuse earlier labels where they fit. Empty if none.
- summary: one or two sentences reflecting back the heart of the entry.
- suggestion: one gentle, practical next step.
- memories: only new, lasting facts worth remembering. Usually empty.`,
    });
    if (!result.ok) return { ok: false as const, reason: result.reason };

    // If the entry was edited while the model was thinking, this result is stale.
    const { data: current } = await supabase
      .from("journal_entries")
      .select("updated_at")
      .eq("id", entry.id)
      .eq("user_id", userId)
      .maybeSingle();
    if (current?.updated_at !== entry.updated_at) return { ok: true as const, crisis: false };

    const a = result.value;
    if (a.crisis) {
      const { error: e } = await supabase
        .from("journal_entries")
        .update({ is_crisis: true })
        .eq("id", entry.id)
        .eq("user_id", userId);
      if (e) throw new Error(e.message);
      return { ok: true as const, crisis: true };
    }

    const { error: aErr } = await supabase.from("analyses").upsert(
      {
        entry_id: entry.id,
        user_id: userId,
        emotions: a.emotions,
        triggers: a.triggers,
        summary: a.summary,
        suggestion: a.suggestion,
        model: result.model,
      },
      { onConflict: "entry_id" },
    );
    if (aErr) throw new Error(aErr.message);
    if (ctx.memoryEnabled) await remember(supabase, userId, "journal", a.memories);
    return { ok: true as const, crisis: false };
  });

const FALLBACK_PROMPTS = [
  "What took most of your energy today, and was it worth it?",
  "What is one thing you handled better than you would have a year ago?",
  "What are you putting off, and what makes it feel heavy?",
  "Who made today easier, even slightly?",
  "If tomorrow went well, what would be different from today?",
];

export const getJournalPrompts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { runModel, loadContext } = await import("./ai.server");
    const ctx = await loadContext(supabase, userId);
    const result = await runModel(supabase, {
      schema: z.object({ prompts: z.array(z.string()).min(1).max(3) }),
      prompt: `${ctx.text}

Write 3 short, open journaling questions for this person today. Base them on their recent moods, triggers and goals. One sentence each.`,
    });
    if (result.ok) return { prompts: result.value.prompts, personalized: true };
    const start = Math.floor(Math.random() * FALLBACK_PROMPTS.length);
    return {
      prompts: [0, 1, 2].map((i) => FALLBACK_PROMPTS[(start + i) % FALLBACK_PROMPTS.length]),
      personalized: false,
    };
  });
