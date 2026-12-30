import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { completeOnboarding } from "@/lib/tasks.functions";
import { AGE_RANGES, GOALS, STYLES, type StyleId } from "@/lib/profile-options";
import { chip, field, primaryButton, quietButton } from "@/lib/ui-classes";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Welcome — Reflex" }] }),
  component: Onboarding,
});

function Onboarding() {
  const navigate = useNavigate();
  const submit = useServerFn(completeOnboarding);
  const qc = useQueryClient();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [age, setAge] = useState("25-34");
  const [occupation, setOccupation] = useState("");
  const [style, setStyle] = useState<StyleId>("supportive");
  const [goals, setGoals] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);

  const mut = useMutation({
    mutationFn: () =>
      submit({
        data: {
          display_name: name.trim() || "friend",
          age_range: age,
          occupation: occupation.trim(),
          communication_style: style,
          goals,
          ai_consent: consent,
        },
      }),
    onSuccess: () => {
      // Remove, not invalidate: the dashboard would first render the cached profile,
      // which still says onboarding isn't done, and send the user back here.
      qc.removeQueries({ queryKey: ["dashboard"] });
      navigate({ to: "/dashboard", replace: true });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save"),
  });

  const steps = 4;
  const canNext =
    (step === 0 && name.trim().length > 0) ||
    step === 1 ||
    (step === 2 && goals.length > 0) ||
    step === 3;

  return (
    <div className="mx-auto max-w-xl lg:py-12">
      <p className="mb-3 text-sm tabular-nums text-muted-foreground">
        Step {step + 1} of {steps}
      </p>

      <div className="mb-10 flex gap-2" aria-hidden="true">
        {Array.from({ length: steps }).map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-sm transition-colors ${i <= step ? "bg-foreground" : "bg-raised"}`}
          />
        ))}
      </div>

      <div>
        {step === 0 && (
          <div className="space-y-6">
            <h1 className="page-title">What should we call you?</h1>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your first name"
              aria-label="Your first name"
              className={field}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm">
                <span className="mb-2 block text-soft">Age range</span>
                <select value={age} onChange={(e) => setAge(e.target.value)} className={field}>
                  {AGE_RANGES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-2 block text-soft">Occupation</span>
                <input
                  value={occupation}
                  onChange={(e) => setOccupation(e.target.value)}
                  placeholder="Student, designer…"
                  className={field}
                />
              </label>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <h1 className="page-title">How should Reflex talk to you?</h1>
            <div className="space-y-2">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setStyle(s.id)}
                  aria-pressed={style === s.id}
                  className={`w-full rounded-xl border p-4 text-left transition-colors ${style === s.id ? "border-foreground bg-foreground text-background" : "border-input bg-card hover:bg-raised"}`}
                >
                  <div className="font-medium">{s.label}</div>
                  <div className="mt-1 text-sm opacity-75">{s.body}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <h1 className="page-title">What do you want to work on?</h1>
            <p className="text-sm text-soft">Pick a few. You can change these anytime.</p>
            <div className="flex flex-wrap gap-2">
              {GOALS.map((g) => {
                const on = goals.includes(g);
                return (
                  <button
                    key={g}
                    onClick={() => setGoals(on ? goals.filter((x) => x !== g) : [...goals, g])}
                    aria-pressed={on}
                    className={chip(on)}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <h1 className="page-title">Can Reflex use AI on your entries?</h1>
            <p className="leading-7 text-soft">
              To reflect on what you write, Reflex sends your check-ins, journal entries, coach
              messages, goals and saved memories to Google's Gemini models. Without this you can
              still log moods and journal, but you won't get analysis or coaching.
            </p>
            <label className="flex cursor-pointer items-start gap-3 card p-4 text-sm leading-5">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--foreground)]"
              />
              <span>
                Yes, send my entries to the AI provider for analysis. I can change this in Settings.
              </span>
            </label>
          </div>
        )}

        <div className="mt-8 flex items-center justify-between">
          <button
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
            className={`${quietButton} disabled:invisible`}
          >
            Back
          </button>
          {step < steps - 1 ? (
            <button onClick={() => setStep(step + 1)} disabled={!canNext} className={primaryButton}>
              Continue
            </button>
          ) : (
            <button
              onClick={() => mut.mutate()}
              disabled={!canNext || mut.isPending}
              className={primaryButton}
            >
              {mut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Start
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
