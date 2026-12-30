import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { analyzeCheckin, saveCheckin } from "@/lib/checkin.functions";
import { AI_FAILURE_MESSAGE } from "@/lib/ai-messages";
import { MOODS, moodOf, type MoodId } from "@/lib/moods";
import { AiConsentNotice } from "@/components/AiConsentNotice";
import { getDashboardData, toggleTask } from "@/lib/tasks.functions";
import { CrisisResources } from "@/components/CrisisResources";
import { MoodMark } from "@/components/MoodMark";
import { PageLoader } from "@/components/PageLoader";
import { TaskRow } from "@/components/TaskRow";
import { dayKey } from "@/lib/insights";
import { field, primaryButton, quietButton } from "@/lib/ui-classes";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Today — Reflex" }] }),
  component: Dashboard,
});

function Dashboard() {
  const navigate = useNavigate();
  const fetchDashboard = useServerFn(getDashboardData);
  const save = useServerFn(saveCheckin);
  const analyze = useServerFn(analyzeCheckin);
  const toggle = useServerFn(toggleTask);
  const qc = useQueryClient();
  const [entry, setEntry] = useState("");
  const [mood, setMood] = useState<MoodId | null>(null);

  const { data, error } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => fetchDashboard(),
  });

  useEffect(() => {
    if (data && data.profile && !data.profile.onboarding_completed) {
      navigate({ to: "/onboarding", replace: true });
    }
  }, [data, navigate]);

  const refresh = () => {
    for (const key of ["dashboard", "history", "insights", "settings"])
      qc.invalidateQueries({ queryKey: [key] });
  };

  const reflect = useMutation({
    mutationFn: (id: string) => analyze({ data: { id } }),
    onSuccess: (res) => {
      if (!res.ok) toast.error(AI_FAILURE_MESSAGE[res.reason]);
      else if (res.crisis) toast.warning("We've shared crisis resources below. You matter.");
    },
    onError: () => toast.error(AI_FAILURE_MESSAGE.unavailable),
    onSettled: refresh,
  });

  const submit = useMutation({
    mutationFn: (vars: { mood: MoodId; note: string }) => save({ data: vars }),
    onSuccess: (res) => {
      setEntry("");
      setMood(null);
      refresh();
      if (res.crisis) toast.warning("We've shared crisis resources below. You matter.");
      else {
        toast.success("Check-in saved");
        if (data?.profile?.ai_consent) reflect.mutate(res.id);
      }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save your check-in"),
  });

  const toggleMut = useMutation({
    mutationFn: (vars: { taskId: string; completed: boolean }) => toggle({ data: vars }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["dashboard"] }),
  });

  if (!data) return <PageLoader error={error} />;

  const latest = data.latestCheckin;
  const latestMood = moodOf(latest?.mood);
  const todayHasEntry = latest && dayKey(new Date(latest.created_at)) === dayKey(new Date());
  const doneCount = data.tasks.filter((t) => t.completed).length;

  return (
    <div className="space-y-6">
      <h1 className="page-title">
        {new Date().toLocaleDateString(undefined, {
          weekday: "long",
          month: "long",
          day: "numeric",
        })}
      </h1>

      <section className="card p-4 sm:p-6">
        <h2 className="section-title">
          {todayHasEntry ? "Add another check-in" : "How are you right now?"}
        </h2>
        <div role="group" aria-label="Mood" className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mood === m.id}
              onClick={() => setMood(m.id)}
              className={`flex h-24 flex-col items-center justify-center gap-2 rounded-lg border text-xs transition-colors ${
                mood === m.id
                  ? "border-foreground bg-foreground text-background"
                  : "text-soft hover:bg-raised hover:text-foreground"
              }`}
            >
              <MoodMark mood={m.id} className="h-9 w-9" />
              {m.label}
            </button>
          ))}
        </div>
        <textarea
          aria-label="Note (optional)"
          value={entry}
          onChange={(e) => setEntry(e.target.value)}
          rows={4}
          placeholder="Add a note if you like"
          className={`${field} mt-4 resize-none`}
          maxLength={4000}
        />
        <div className="mt-3 flex items-center justify-between">
          <span className="text-xs tabular-nums text-muted-foreground">{entry.length}/4000</span>
          <button
            onClick={() => mood && submit.mutate({ mood, note: entry })}
            disabled={submit.isPending || reflect.isPending || !mood}
            className={primaryButton}
          >
            {submit.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {submit.isPending ? "Saving…" : "Save check-in"}
          </button>
        </div>
      </section>

      {data.profile && !data.profile.ai_consent && <AiConsentNotice />}

      {reflect.isPending && (
        <p role="status" className="card flex items-center gap-3 px-6 py-4 text-sm text-soft">
          <Loader2 className="h-4 w-4 animate-spin" /> Saved. Reflecting on your check-in…
        </p>
      )}

      {!reflect.isPending &&
        latest &&
        !latest.is_crisis &&
        latest.analysis_status !== "complete" &&
        data.profile?.ai_consent && (
          <div className="card flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm">
            <span className="text-soft">Your last check-in is saved but hasn't been analysed</span>
            <button onClick={() => reflect.mutate(latest.id)} className={quietButton}>
              Analyse it now
            </button>
          </div>
        )}

      {latest?.is_crisis && (
        <CrisisResources
          checkinId={latest.id}
          summary={latest.ai_summary}
          initialSafetyStatus={
            (latest.safety_status as "safe" | "unsure" | "unsafe" | null) ?? null
          }
          initialResourcesHelpful={latest.resources_helpful ?? null}
        />
      )}

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {latest && !latest.is_crisis && (
          <section className="card p-5 sm:p-6" aria-labelledby="latest">
            <h2 id="latest" className="section-title">
              Latest check-in
            </h2>
            <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-4">
              <Figure label="Mood">
                <span className="flex items-center gap-2 capitalize">
                  {latestMood && <MoodMark mood={latestMood.id} className="h-7 w-7" />}
                  {latestMood?.label ?? latest.primary_emotion ?? "—"}
                </span>
              </Figure>
              <Figure label="Stress">{score(latest.stress_level)}</Figure>
              <Figure label="Energy">{score(latest.energy_level)}</Figure>
            </dl>
            {latest.ai_summary && (
              <div className="mt-6 space-y-3 border-t pt-5">
                <p className="leading-7">{latest.ai_summary}</p>
                {latest.ai_insight && (
                  <p className="text-[15px] leading-6 text-soft">{latest.ai_insight}</p>
                )}
              </div>
            )}
          </section>
        )}

        {data.tasks.length > 0 && (
          <section className="card p-5 sm:p-6" aria-labelledby="tasks">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="tasks" className="section-title">
                Small things to do
              </h2>
              <span className="text-sm tabular-nums text-muted-foreground">
                {doneCount} of {data.tasks.length} done
              </span>
            </div>
            <ul className="mt-3 divide-y">
              {data.tasks.map((t) => (
                <li key={t.id}>
                  <TaskRow
                    title={t.title}
                    description={t.description}
                    minutes={t.duration_minutes}
                    category={t.category}
                    completed={t.completed}
                    onToggle={() => toggleMut.mutate({ taskId: t.id, completed: !t.completed })}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {!latest && (
        <p className="text-sm text-muted-foreground">
          Your first check-in sets the baseline. There are no wrong answers.
        </p>
      )}
    </div>
  );
}

function Figure({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-2xl font-medium tabular-nums">{children}</dd>
    </div>
  );
}

function score(n: number | null) {
  return n === null ? "—" : `${n}/10`;
}
