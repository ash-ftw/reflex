import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createPlan, deletePlan, listPlans, toggleActivity } from "@/lib/plans.functions";
import { AI_FAILURE_MESSAGE } from "@/lib/ai-messages";
import { CrisisResources } from "@/components/CrisisResources";
import { PageLoader } from "@/components/PageLoader";
import { TaskRow } from "@/components/TaskRow";
import { field, iconButton, primaryButton } from "@/lib/ui-classes";

export const Route = createFileRoute("/_authenticated/plans")({
  head: () => ({ meta: [{ title: "Plans — Reflex" }] }),
  component: PlansPage,
});

function PlansPage() {
  const qc = useQueryClient();
  const fetchPlans = useServerFn(listPlans);
  const create = useServerFn(createPlan);
  const toggle = useServerFn(toggleActivity);
  const remove = useServerFn(deletePlan);
  const [goal, setGoal] = useState("");
  const [crisis, setCrisis] = useState(false);

  const { data: plans, error } = useQuery({ queryKey: ["plans"], queryFn: () => fetchPlans() });
  const refresh = () => qc.invalidateQueries({ queryKey: ["plans"] });

  const createMut = useMutation({
    mutationFn: () => create({ data: { goal } }),
    onSuccess: (res) => {
      setCrisis(res.crisis);
      setGoal("");
      if (!res.crisis && res.fallback)
        toast.message(
          res.fallback === "unavailable"
            ? "The AI isn't reachable, so here's a general starter plan."
            : `${AI_FAILURE_MESSAGE[res.fallback]} Here's a general starter plan.`,
        );
      return refresh();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't create a plan"),
  });
  const toggleMut = useMutation({
    mutationFn: (vars: { id: string; completed: boolean }) => toggle({ data: vars }),
    onSuccess: refresh,
    onError: () => toast.error("Couldn't update that activity. Try again."),
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: refresh,
    onError: () => toast.error("Couldn't delete that plan. Try again."),
  });

  if (!plans) return <PageLoader error={error} />;

  return (
    <div className="space-y-6">
      <h1 className="page-title">Action plans</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          createMut.mutate();
        }}
        className="card p-4 sm:p-6"
      >
        <label htmlFor="goal" className="section-title block">
          What do you want to work on this week?
        </label>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            id="goal"
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            minLength={3}
            maxLength={200}
            required
            placeholder="Sleep before midnight"
            className={field}
          />
          <button disabled={createMut.isPending} className={`${primaryButton} shrink-0`}>
            {createMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {createMut.isPending ? "Building…" : "Create plan"}
          </button>
        </div>
      </form>

      {crisis && <CrisisResources />}

      {plans.length === 0 && (
        <p className="text-sm text-muted-foreground">Plans you create will appear here</p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-2">
        {plans.map((p) => {
          const done = p.activities.filter((a) => a.completed).length;
          const total = p.activities.length;
          return (
            <section key={p.id} className="card p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="section-title">{p.goal}</h2>
                  <p className="mt-1 text-sm leading-6 text-soft">
                    {p.source === "starter" && "Starter plan. "}
                    {p.rationale}
                  </p>
                </div>
                <button
                  aria-label={`Delete plan: ${p.goal}`}
                  className={`${iconButton} -mr-2 -mt-2 hover:text-destructive`}
                  onClick={() => {
                    if (window.confirm("Delete this plan? This can't be undone."))
                      deleteMut.mutate(p.id);
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 flex items-center gap-4 text-sm tabular-nums text-muted-foreground">
                <progress
                  aria-label="Plan progress"
                  value={done}
                  max={total}
                  className="plan-progress h-1 flex-1"
                />
                {done === total ? "Complete" : `${done} of ${total} done`}
              </div>
              <ul className="mt-2 divide-y">
                {p.activities.map((a) => (
                  <li key={a.id}>
                    <TaskRow
                      title={a.title}
                      description={a.description}
                      minutes={a.duration_minutes}
                      completed={a.completed}
                      onToggle={() => toggleMut.mutate({ id: a.id, completed: !a.completed })}
                    />
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
