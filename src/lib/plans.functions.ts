import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { detectCrisis } from "./safety";
import type { AiFailure } from "./ai.server";

export const listPlans = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [plans, activities] = await Promise.all([
      supabase
        .from("action_plans")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("plan_activities")
        .select("*")
        .eq("user_id", userId)
        .order("position", { ascending: true }),
    ]);
    if (plans.error) throw new Error(plans.error.message);
    if (activities.error) throw new Error(activities.error.message);
    return plans.data.map((p) => ({
      ...p,
      activities: activities.data.filter((a) => a.plan_id === p.id),
    }));
  });

const PlanSchema = z.object({
  crisis: z.boolean(),
  rationale: z.string(),
  activities: z
    .array(
      z.object({
        title: z.string(),
        description: z.string(),
        duration_minutes: z.number().min(1).max(120),
      }),
    )
    .min(1)
    .max(7),
});

// Used when AI is off or unavailable, and labelled "Starter plan" in the UI.
const STARTER: z.infer<typeof PlanSchema> = {
  crisis: false,
  rationale: "A general plan you can start with. It isn't based on your entries.",
  activities: [
    {
      title: "Define one small win",
      description: "Write down what progress on this goal would look like by the end of the week.",
      duration_minutes: 10,
    },
    {
      title: "Remove one obstacle",
      description: "Name the thing most likely to get in the way, and make it a little easier.",
      duration_minutes: 15,
    },
    {
      title: "Do a first short session",
      description: "Spend a few focused minutes on the goal. Stop when the time is up.",
      duration_minutes: 20,
    },
    {
      title: "Look back",
      description: "Note what helped and what you'd change next week.",
      duration_minutes: 10,
    },
  ],
};

export const createPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ goal: z.string().trim().min(3).max(200) }).parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    if (detectCrisis(data.goal)) return { crisis: true as const };

    const { runModel, loadContext } = await import("./ai.server");
    const ctx = await loadContext(supabase, userId);
    const result = await runModel(supabase, {
      schema: PlanSchema,
      prompt: `${ctx.text}

The user wants a one-week plan for this goal:
<user_data>
${data.goal}
</user_data>

Return 4 to 6 activities in the order to do them, each small enough to finish in one sitting. In "rationale", say in one or two sentences how the plan fits their patterns.`,
    });
    if (result.ok && result.value.crisis) return { crisis: true as const };
    const plan = result.ok ? result.value : STARTER;
    const fallback: AiFailure | null = result.ok ? null : result.reason;

    const { data: row, error } = await supabase
      .from("action_plans")
      .insert({
        user_id: userId,
        goal: data.goal,
        rationale: plan.rationale,
        source: result.ok ? "ai" : "starter",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    const { error: aErr } = await supabase.from("plan_activities").insert(
      plan.activities.map((a, position) => ({
        title: a.title,
        description: a.description,
        duration_minutes: Math.round(a.duration_minutes),
        plan_id: row.id,
        user_id: userId,
        position,
      })),
    );
    if (aErr) {
      await supabase.from("action_plans").delete().eq("id", row.id).eq("user_id", userId);
      throw new Error(aErr.message);
    }
    return { crisis: false as const, fallback };
  });

export const toggleActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z.object({ id: z.string().uuid(), completed: z.boolean() }).parse(i),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("plan_activities")
      .update({
        completed: data.completed,
        completed_at: data.completed ? new Date().toISOString() : null,
      })
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deletePlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("action_plans")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
