// Server-only: tells admins, in the app, about unsafe check-ins.
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export async function notifyAdminsOfUnsafeCheckin(checkinId: string) {
  const { data: admins, error } = await supabaseAdmin
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin");
  if (error) throw new Error(error.message);
  if (admins.length === 0) return;

  // Idempotent thanks to the (admin_user_id, checkin_id, kind) unique index.
  const { error: insertError } = await supabaseAdmin.from("admin_notifications").upsert(
    admins.map((a) => ({
      admin_user_id: a.user_id,
      checkin_id: checkinId,
      kind: "unsafe_checkin",
    })),
    { onConflict: "admin_user_id,checkin_id,kind", ignoreDuplicates: true },
  );
  if (insertError) throw new Error(insertError.message);
}
