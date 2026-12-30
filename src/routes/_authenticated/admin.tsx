import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { PageLoader } from "@/components/PageLoader";
import { field, primaryButton, quietButton, segment } from "@/lib/ui-classes";
import {
  getSafetyQueue,
  markCheckinReviewed,
  getAdminNotifications,
  markAdminNotificationsRead,
} from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — Reflex" }] }),
  component: AdminPage,
});

function AdminPage() {
  const fetchQueue = useServerFn(getSafetyQueue);
  const review = useServerFn(markCheckinReviewed);
  const qc = useQueryClient();
  const [filter, setFilter] = useState<"open" | "all">("open");

  const { data, error } = useQuery({
    queryKey: ["admin-safety-queue"],
    queryFn: () => fetchQueue(),
    retry: false,
  });

  const mut = useMutation({
    mutationFn: (vars: { checkinId: string; clear?: boolean; note?: string }) =>
      review({ data: vars }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-safety-queue"] });
      toast.success("Updated");
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  if (error)
    return (
      <div className="max-w-md">
        <h1 className="page-title">Admins only</h1>
        <p className="mt-3 text-soft">
          {error instanceof Error ? error.message : "You don't have access to this page."}
        </p>
      </div>
    );
  if (!data) return <PageLoader />;

  const queue = filter === "open" ? data.queue.filter((q) => !q.reviewed_at) : data.queue;

  const helpfulPct =
    data.totals.helpful + data.totals.notHelpful > 0
      ? Math.round((data.totals.helpful / (data.totals.helpful + data.totals.notHelpful)) * 100)
      : null;

  const maxWeek = data.aggregates.reduce((m, w) => Math.max(m, w.total), 1);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="page-title">Safety review</h1>
        <p className="mt-2 text-soft">
          Check-ins where someone said they were unsafe or unsure, from the past 12 weeks
        </p>
      </header>

      <NotificationsPanel />

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Unsafe" value={String(data.totals.unsafe)} accent="destructive" />
        <Stat label="Unsure" value={String(data.totals.unsure)} />
        <Stat label="Safe" value={String(data.totals.safe)} />
        <Stat
          label="Resources helpful"
          value={helpfulPct !== null ? `${helpfulPct}%` : "—"}
          sub={`${data.totals.helpful} yes, ${data.totals.notHelpful} no`}
        />
      </section>

      <section className="card p-5 sm:p-6">
        <h2 className="section-title">Weekly safety responses</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          What people answered when asked how safe they felt
        </p>
        <div className="mt-5 flex h-48 items-end gap-2">
          {data.aggregates.length === 0 && (
            <p className="m-auto text-sm text-muted-foreground">No safety responses yet</p>
          )}
          {data.aggregates.map((w, i) => {
            const h = (w.total / maxWeek) * 100;
            const unsafeH = (w.unsafe / w.total) * h;
            const unsureH = (w.unsure / w.total) * h;
            const safeH = (w.safe / w.total) * h;
            return (
              <div
                key={w.week}
                className="relative flex h-full max-w-16 flex-1 flex-col-reverse gap-0.5"
                title={`Week of ${w.week} — safe ${w.safe}, unsure ${w.unsure}, unsafe ${w.unsafe}, resources helpful ${w.helpful}, not helpful ${w.notHelpful}`}
              >
                <div style={{ height: `${safeH}%` }} className="w-full bg-foreground/25" />
                <div style={{ height: `${unsureH}%` }} className="w-full bg-caution" />
                <div
                  style={{ height: `${unsafeH}%` }}
                  className="w-full rounded-t-sm bg-destructive"
                />
                <span
                  className={`absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-xs text-muted-foreground ${i % 2 ? "hidden sm:inline" : ""}`}
                >
                  {new Date(`${w.week}T00:00`).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-12 flex gap-5 text-sm text-soft">
          <Legend color="bg-destructive" label="Unsafe" />
          <Legend color="bg-caution" label="Unsure" />
          <Legend color="bg-foreground/25" label="Safe" />
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="section-title">Review queue</h2>
          <div className="flex rounded-lg bg-raised p-1">
            <button
              onClick={() => setFilter("open")}
              aria-pressed={filter === "open"}
              className={segment(filter === "open")}
            >
              Open ({data.queue.filter((q) => !q.reviewed_at).length})
            </button>
            <button
              onClick={() => setFilter("all")}
              aria-pressed={filter === "all"}
              className={segment(filter === "all")}
            >
              All ({data.queue.length})
            </button>
          </div>
        </div>

        {queue.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing in the queue</p>
        ) : (
          <div className="space-y-3">
            {queue.map((c) => (
              <article key={c.id} className="card p-5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span
                    className={`inline-block font-medium first-letter:uppercase ${
                      c.safety_status === "unsafe" ? "text-destructive" : "text-foreground"
                    }`}
                  >
                    {c.safety_status}
                  </span>
                  {c.is_crisis && (
                    <span className="inline-flex items-center gap-2 text-destructive">
                      <AlertTriangle className="h-4 w-4" /> Crisis
                    </span>
                  )}
                  {c.resources_helpful === true && <span>Resources helped</span>}
                  {c.resources_helpful === false && <span>Resources didn't help</span>}
                  <span className="ml-auto">
                    {c.safety_responded_at &&
                      new Date(c.safety_responded_at).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                  </span>
                </div>
                <p className="mt-3 max-w-[44rem] whitespace-pre-wrap break-words leading-7">
                  {c.entry_text}
                </p>
                {c.ai_summary && (
                  <p className="mt-3 max-w-[44rem] text-sm leading-6 text-soft">{c.ai_summary}</p>
                )}
                <div className="mt-4 text-sm text-muted-foreground">
                  User <code className="text-xs">{c.user_id.slice(0, 8)}…</code>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {c.reviewed_at ? (
                    <>
                      <span className="inline-flex items-center gap-2 text-sm">
                        <Check className="h-4 w-4" /> Reviewed{" "}
                        {new Date(c.reviewed_at).toLocaleDateString()}
                      </span>
                      {c.reviewer_note && (
                        <span className="text-sm text-muted-foreground">"{c.reviewer_note}"</span>
                      )}
                      <button
                        disabled={mut.isPending}
                        onClick={() => mut.mutate({ checkinId: c.id, clear: true })}
                        className={`${quietButton} ml-auto`}
                      >
                        Reopen
                      </button>
                    </>
                  ) : (
                    <ReviewForm
                      pending={mut.isPending}
                      onSubmit={(note) => mut.mutate({ checkinId: c.id, note })}
                    />
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ReviewForm({ pending, onSubmit }: { pending: boolean; onSubmit: (note: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        aria-label="Review note"
        placeholder="Note, if any"
        maxLength={2000}
        className={`${field} min-w-0 max-w-md flex-1`}
      />
      <button disabled={pending} onClick={() => onSubmit(note)} className={primaryButton}>
        {pending && <Loader2 className="h-4 w-4 animate-spin" />}
        Mark reviewed
      </button>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: "destructive";
}) {
  return (
    <div className="card p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p
        className={`mt-2 text-3xl font-medium leading-none tabular-nums ${accent === "destructive" ? "text-destructive" : ""}`}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-sm text-muted-foreground">{sub}</p>}
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className={`h-3 w-3 rounded-sm ${color}`} /> {label}
    </span>
  );
}

function NotificationsPanel() {
  const fetchNotifs = useServerFn(getAdminNotifications);
  const markRead = useServerFn(markAdminNotificationsRead);
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: () => fetchNotifs(),
    refetchInterval: 60_000,
  });
  const mut = useMutation({
    mutationFn: (vars: { ids?: string[]; all?: boolean }) => markRead({ data: vars }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-notifications"] }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });

  const items = data?.items ?? [];
  const unread = data?.unread ?? 0;

  return (
    <section id="notifications" className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="section-title">Inbox</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {unread > 0
              ? `${unread} new unsafe check-in${unread === 1 ? "" : "s"} to review`
              : "No unread alerts"}
          </p>
        </div>
        {unread > 0 && (
          <button
            onClick={() => mut.mutate({ all: true })}
            disabled={mut.isPending}
            className={quietButton}
          >
            Mark all read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">No notifications yet</p>
      ) : (
        <ul className="mt-4 divide-y">
          {items.slice(0, 8).map((n) => (
            <li key={n.id} className="flex items-start gap-3 py-3">
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read_at ? "bg-input" : "bg-destructive"}`}
                aria-hidden
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-3 text-sm text-muted-foreground">
                  <span className="font-medium text-destructive">Unsafe</span>
                  <span>
                    {new Date(n.created_at).toLocaleString(undefined, {
                      dateStyle: "short",
                      timeStyle: "short",
                    })}
                  </span>
                </div>
                <p className="mt-1 truncate text-sm text-foreground">
                  {n.entry_preview || "(no entry text)"}
                </p>
              </div>
              {!n.read_at && (
                <button
                  onClick={() => mut.mutate({ ids: [n.id] })}
                  disabled={mut.isPending}
                  className="h-9 shrink-0 rounded-md px-3 text-sm text-muted-foreground transition-colors hover:bg-raised hover:text-foreground"
                >
                  Mark read
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
