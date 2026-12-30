import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { STYLE_IDS } from "./profile-options";

export const getSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const [profile, memory] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).single(),
      supabase
        .from("memory_items")
        .select("id, context, source, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false }),
    ]);
    if (profile.error) throw new Error(profile.error.message);
    if (memory.error) throw new Error(memory.error.message);
    return { profile: profile.data, memory: memory.data };
  });

export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({
        display_name: z.string().trim().min(1).max(80),
        age_range: z.string().max(40),
        occupation: z.string().trim().max(80),
        communication_style: z.enum(STYLE_IDS),
        goals: z.array(z.string().max(40)).max(6),
      })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updatePrivacy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({ ai_consent: z.boolean().optional(), memory_enabled: z.boolean().optional() })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("profiles")
      .update({
        ...data,
        ...(data.ai_consent === undefined
          ? {}
          : { ai_consent_at: data.ai_consent ? new Date().toISOString() : null }),
      })
      .eq("id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveMemory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z
      .object({ id: z.string().uuid().optional(), context: z.string().trim().min(1).max(300) })
      .parse(i),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { error } = data.id
      ? await supabase
          .from("memory_items")
          .update({ context: data.context, source: "user", updated_at: new Date().toISOString() })
          .eq("id", data.id)
          .eq("user_id", userId)
      : await supabase.from("memory_items").insert({ user_id: userId, context: data.context });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMemory = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ id: z.string().uuid() }).parse(i))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase
      .from("memory_items")
      .delete()
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

const EXPORT_TABLES = [
  "checkins",
  "microtasks",
  "journal_entries",
  "analyses",
  "memory_items",
  "action_plans",
  "plan_activities",
  "coach_messages",
] as const;
const PAGE = 1000;

export const exportData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId, claims } = context;
    const { data: profile, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single();
    if (error) throw new Error(error.message);
    const tables = await Promise.all(
      EXPORT_TABLES.map(async (table) => {
        // PostgREST caps a response at 1000 rows, so page until a short one.
        const rows: unknown[] = [];
        for (let from = 0; ; from += PAGE) {
          const { data, error: e } = await supabase
            .from(table)
            .select("*")
            .eq("user_id", userId)
            .order("id")
            .range(from, from + PAGE - 1);
          if (e) throw new Error(e.message);
          rows.push(...data);
          if (data.length < PAGE) return [table, rows] as const;
        }
      }),
    );
    // A string, because server functions only return known serializable shapes.
    return JSON.stringify(
      {
        exported_at: new Date().toISOString(),
        email: claims.email ?? null,
        profile,
        ...Object.fromEntries(tables),
      },
      null,
      2,
    );
  });

export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ confirm: z.literal("DELETE") }).parse(i))
  .handler(async ({ context }) => {
    const { error } = await context.supabase.rpc("delete_own_account");
    if (error) throw new Error(error.message);
    return { ok: true };
  });
