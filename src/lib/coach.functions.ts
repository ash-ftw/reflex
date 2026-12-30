import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { CRISIS_INSIGHT, CRISIS_SUMMARY, detectCrisis } from "./safety";

export const getCoachMessages = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase
      .from("coach_messages")
      .select("id, role, content, is_crisis, helpful, created_at")
      .eq("user_id", context.userId)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(error.message);
    return data.reverse();
  });

export const sendCoachMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z.object({ content: z.string().trim().min(1).max(2000) }).parse(i),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const save = async (role: "user" | "assistant", content: string, is_crisis: boolean) => {
      const { error } = await supabase
        .from("coach_messages")
        .insert({ user_id: userId, role, content, is_crisis });
      if (error) throw new Error(error.message);
    };
    const crisisReply = () => save("assistant", `${CRISIS_SUMMARY} ${CRISIS_INSIGHT}`, true);

    const { data: earlier, error } = await supabase
      .from("coach_messages")
      .select("role, content")
      .eq("user_id", userId)
      .eq("is_crisis", false)
      .order("created_at", { ascending: false })
      .limit(12);
    if (error) throw new Error(error.message);

    const crisis = detectCrisis(data.content);
    await save("user", data.content, crisis);
    if (crisis) {
      await crisisReply();
      return { ok: true as const };
    }

    const { runModel, loadContext } = await import("./ai.server");
    const ctx = await loadContext(supabase, userId);
    const result = await runModel(supabase, {
      schema: z.object({ crisis: z.boolean(), reply: z.string().min(1) }),
      prompt: `${ctx.text}

Conversation so far:
<user_data>
${earlier
  .reverse()
  .map((m) => `${m.role === "user" ? "User" : "Reflex"}: ${m.content}`)
  .join("\n")}
User: ${data.content}
</user_data>

Write Reflex's next reply in "reply": plain text, at most 120 words. Acknowledge first, then offer one practical suggestion or one question. Use their history only where it helps.`,
    });
    if (!result.ok) return { ok: false as const, reason: result.reason };
    if (result.value.crisis) await crisisReply();
    else await save("assistant", result.value.reply, false);
    return { ok: true as const };
  });

export const rateCoachMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z.object({ id: z.string().uuid(), helpful: z.boolean() }).parse(i),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("coach_messages")
      .update({ helpful: data.helpful })
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .eq("role", "assistant");
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const clearCoachMessages = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { error } = await context.supabase
      .from("coach_messages")
      .delete()
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
