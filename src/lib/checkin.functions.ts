import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { CRISIS_INSIGHT, CRISIS_SUMMARY, detectCrisis } from "./safety";
import { MOOD_IDS, moodOf } from "./moods";

const CRISIS_FIELDS = {
  is_crisis: true,
  analysis_status: "skipped",
  primary_emotion: "distress",
  ai_summary: CRISIS_SUMMARY,
  ai_insight: CRISIS_INSIGHT,
};

/** Saves the check-in on its own, so it survives any AI failure. */
export const saveCheckin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z.object({ mood: z.enum(MOOD_IDS), note: z.string().trim().max(4000) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // SAFETY: crisis check-ins never reach the AI or get micro-tasks.
    const crisis = detectCrisis(data.note);
    const { data: row, error } = await supabase
      .from("checkins")
      .insert({
        user_id: userId,
        mood: data.mood,
        entry_text: data.note,
        ...(crisis ? CRISIS_FIELDS : {}),
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { id: row.id, crisis };
  });

const AnalysisSchema = z.object({
  crisis: z.boolean(),
  primary_emotion: z.string(),
  stress_level: z.number().min(1).max(10),
  energy_level: z.number().min(1).max(10),
  confidence_level: z.number().min(1).max(10),
  motivation_level: z.number().min(1).max(10),
  triggers: z.array(z.string()).max(5),
  summary: z.string(),
  insight: z.string(),
  memories: z.array(z.string()).max(2),
  micro_tasks: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        category: z.enum(["physical", "cognitive", "social", "productivity"]),
        duration_minutes: z.number().min(1).max(15),
      }),
    )
    .max(5),
});

export const analyzeCheckin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: checkin, error } = await supabase
      .from("checkins")
      .select("id, mood, entry_text, is_crisis, analysis_status")
      .eq("id", data.id)
      .eq("user_id", userId)
      .single();
    if (error) throw new Error(error.message);
    if (checkin.is_crisis) return { ok: true as const, crisis: true };
    if (checkin.analysis_status === "complete") return { ok: true as const, crisis: false };

    const { runModel, loadContext, remember } = await import("./ai.server");
    const ctx = await loadContext(supabase, userId);
    const result = await runModel(supabase, {
      schema: AnalysisSchema,
      prompt: `${ctx.text}

The user just checked in.
<user_data>
Mood: ${moodOf(checkin.mood)?.label ?? "not given"}
Note: ${checkin.entry_text || "(no note)"}
</user_data>

Return:
- primary_emotion: one or two words, consistent with the chosen mood.
- stress, energy, confidence and motivation from 1 (low) to 10 (high).
- triggers: likely causes the user mentioned, as short reusable lowercase labels such as "exams" or "poor sleep". Reuse earlier labels where they fit. Empty if none.
- summary: one sentence reflecting back what they shared.
- insight: one pattern or connection worth noticing, using their history if relevant.
- memories: only new, lasting facts worth remembering (such as "Has a heavy exam season each May"). Usually empty.
- micro_tasks: 3 to 5 varied tasks of 15 minutes or less that fit how they feel now.`,
    });

    if (!result.ok) {
      await supabase
        .from("checkins")
        .update({ analysis_status: result.reason === "no_consent" ? "skipped" : "failed" })
        .eq("id", checkin.id)
        .eq("user_id", userId);
      return { ok: false as const, reason: result.reason };
    }

    const a = result.value;
    if (a.crisis) {
      const { error: e } = await supabase
        .from("checkins")
        .update({ ...CRISIS_FIELDS, ai_model: result.model })
        .eq("id", checkin.id)
        .eq("user_id", userId);
      if (e) throw new Error(e.message);
      return { ok: true as const, crisis: true };
    }

    if (a.micro_tasks.length > 0) {
      const { error: e } = await supabase.from("microtasks").insert(
        a.micro_tasks.map((t) => ({
          ...t,
          duration_minutes: Math.round(t.duration_minutes),
          checkin_id: checkin.id,
          user_id: userId,
        })),
      );
      if (e) throw new Error(e.message);
    }
    const { error: uErr } = await supabase
      .from("checkins")
      .update({
        analysis_status: "complete",
        ai_model: result.model,
        primary_emotion: a.primary_emotion,
        stress_level: Math.round(a.stress_level),
        energy_level: Math.round(a.energy_level),
        confidence_level: Math.round(a.confidence_level),
        motivation_level: Math.round(a.motivation_level),
        triggers: a.triggers,
        ai_summary: a.summary,
        ai_insight: a.insight,
      })
      .eq("id", checkin.id)
      .eq("user_id", userId);
    if (uErr) throw new Error(uErr.message);
    if (ctx.memoryEnabled) await remember(supabase, userId, "checkin", a.memories);
    return { ok: true as const, crisis: false };
  });

/** Everything the Insights page needs; the maths runs in the browser, in the user's time zone. */
export const getInsights = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const since = new Date(Date.now() - 90 * 86_400_000).toISOString();
    const [checkins, analyses] = await Promise.all([
      supabase
        .from("checkins")
        .select("created_at, mood, stress_level, energy_level, motivation_level, triggers")
        .eq("user_id", userId)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(1000),
      supabase
        .from("analyses")
        .select("created_at, triggers")
        .eq("user_id", userId)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(1000),
    ]);
    if (checkins.error) throw new Error(checkins.error.message);
    if (analyses.error) throw new Error(analyses.error.message);
    return { checkins: checkins.data, journalTriggers: analyses.data };
  });
