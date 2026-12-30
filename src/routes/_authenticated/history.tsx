import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { DiaryEntry } from "@/components/DiaryEntry";
import { MonthPage, type DiaryDay } from "@/components/MonthPage";
import { MoodMark } from "@/components/MoodMark";
import { PageLoader } from "@/components/PageLoader";
import { dayKey, recurringTriggers } from "@/lib/insights";
import { iconButton } from "@/lib/ui-classes";

const monthButton = `${iconButton} border border-input bg-card`;
import { moodOf } from "@/lib/moods";

export const Route = createFileRoute("/_authenticated/history")({
  head: () => ({ meta: [{ title: "History — Reflex" }] }),
  component: HistoryPage,
});

const LIMIT = 120;

export const getHistory = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data, error } = await supabase
      .from("checkins")
      .select(
        "id, created_at, mood, primary_emotion, stress_level, energy_level, triggers, entry_text, ai_summary",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(LIMIT);
    if (error) throw new Error(error.message);
    return data ?? [];
  });

function HistoryPage() {
  const fn = useServerFn(getHistory);
  const { data, error } = useQuery({ queryKey: ["history"], queryFn: () => fn() });
  const [index, setIndex] = useState(0);

  if (!data) return <PageLoader error={error} />;
  if (data.length === 0)
    return (
      <div className="space-y-4">
        <h1 className="page-title">History</h1>
        <p className="text-sm text-muted-foreground">
          Each day you check in gets a mark here, starting with your first
        </p>
      </div>
    );

  // Newest first. When the list is capped, its oldest month may be cut off, so leave it out.
  const months = [...new Set(data.map((c) => dayKey(new Date(c.created_at)).slice(0, 7)))];
  if (data.length === LIMIT && months.length > 1) months.pop();
  const shown = months[Math.min(index, months.length - 1)];
  const [year, month] = [Number(shown.slice(0, 4)), Number(shown.slice(5)) - 1];

  const top = recurringTriggers(data, 1)[0];
  const entries = data.filter((c) => dayKey(new Date(c.created_at)).startsWith(shown));
  const days = new Map<number, DiaryDay>();
  for (const c of entries) {
    const day = new Date(c.created_at).getDate();
    const before = days.get(day);
    days.set(day, {
      mood: before?.mood ?? c.mood,
      marked: !!before?.marked || hasTrigger(c.triggers, top?.trigger),
    });
  }
  const marked = [...days.values()].filter((d) => d.marked).length;
  const seen = new Set<number>();

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="page-title">
          {new Date(year, month).toLocaleDateString(undefined, { month: "long" })}{" "}
          <span className="text-muted-foreground">{year}</span>
        </h1>
        <div className="flex gap-2">
          <button
            aria-label="Earlier month"
            disabled={index >= months.length - 1}
            onClick={() => setIndex(index + 1)}
            className={monthButton}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            aria-label="Later month"
            disabled={index === 0}
            onClick={() => setIndex(index - 1)}
            className={monthButton}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <section aria-label="Month" className="card p-3 sm:p-6">
        <MonthPage
          year={year}
          month={month}
          days={days}
          trigger={top?.trigger}
          hrefFor={(day) => `#day-${day}`}
        />
        {top && marked > 0 && (
          <p className="mt-5 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
            <span key={shown} className="marker text-base font-medium first-letter:uppercase">
              {top.trigger}
            </span>
            <span className="text-muted-foreground">
              Your most common trigger, on {marked} {marked === 1 ? "day" : "days"} this month
            </span>
          </p>
        )}
      </section>

      <section aria-label="Check-ins" className="border-b">
        {entries.map((c) => {
          const day = new Date(c.created_at).getDate();
          const id = seen.has(day) ? undefined : `day-${day}`;
          seen.add(day);
          const mood = moodOf(c.mood);
          return (
            <DiaryEntry key={c.id} id={id} at={c.created_at}>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                {mood && (
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <MoodMark mood={mood.id} />
                    {mood.label}
                  </span>
                )}
                {c.primary_emotion && c.primary_emotion.toLowerCase() !== c.mood && (
                  <span className="inline-block first-letter:uppercase">{c.primary_emotion}</span>
                )}
                {c.stress_level !== null && (
                  <span className="tabular-nums">Stress {c.stress_level}/10</span>
                )}
                {c.energy_level !== null && (
                  <span className="tabular-nums">Energy {c.energy_level}/10</span>
                )}
              </div>
              {c.entry_text && (
                <p className="mt-3 whitespace-pre-wrap break-words leading-7">{c.entry_text}</p>
              )}
              {c.ai_summary && <p className="mt-3 text-sm leading-6 text-soft">{c.ai_summary}</p>}
            </DiaryEntry>
          );
        })}
      </section>
    </div>
  );
}

function hasTrigger(triggers: string[] | null, trigger: string | undefined) {
  return !!trigger && !!triggers?.some((t) => t.trim().toLowerCase() === trigger);
}
