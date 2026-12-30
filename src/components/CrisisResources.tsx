import { CheckCircle2, ExternalLink, Loader2, ThumbsDown, ThumbsUp } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { recordSafetyCheck } from "@/lib/tasks.functions";
import { toast } from "sonner";
import { useState } from "react";
import { chip } from "@/lib/ui-classes";

const RESOURCES = [
  {
    region: "United States",
    name: "988 Suicide & Crisis Lifeline",
    action: "Call or text 988",
    href: "tel:988",
  },
  {
    region: "United States",
    name: "Crisis Text Line",
    action: "Text HOME to 741741",
    href: "sms:741741?body=HOME",
  },
  {
    region: "United Kingdom",
    name: "Samaritans",
    action: "Call 116 123",
    href: "tel:116123",
  },
  {
    region: "Canada",
    name: "9-8-8 Suicide Crisis Helpline",
    action: "Call or text 988",
    href: "tel:988",
  },
  {
    region: "Australia",
    name: "Lifeline",
    action: "Call 13 11 14",
    href: "tel:131114",
  },
  { region: "India", name: "Tele-MANAS", action: "Call 14416", href: "tel:14416" },
  {
    region: "International",
    name: "Find a Helpline",
    action: "findahelpline.com",
    href: "https://findahelpline.com",
  },
];

type SafetyStatus = "safe" | "unsure" | "unsafe";

export function CrisisResources({
  checkinId,
  summary,
  initialSafetyStatus,
  initialResourcesHelpful,
}: {
  /** Omit outside check-ins: helplines still show, without the recorded follow-up questions. */
  checkinId?: string;
  summary?: string | null;
  initialSafetyStatus?: SafetyStatus | null;
  initialResourcesHelpful?: boolean | null;
}) {
  const record = useServerFn(recordSafetyCheck);
  const [safety, setSafety] = useState<SafetyStatus | null>(initialSafetyStatus ?? null);
  const [helpful, setHelpful] = useState<boolean | null>(initialResourcesHelpful ?? null);

  const mut = useMutation({
    mutationFn: (vars: { safety_status?: SafetyStatus; resources_helpful?: boolean }) =>
      record({ data: { checkinId: checkinId!, ...vars } }),
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save your response"),
  });

  const setSafetyStatus = (s: SafetyStatus) => {
    setSafety(s);
    mut.mutate({ safety_status: s });
    if (s === "safe")
      toast.success("Thanks for letting us know. We're glad you're safe right now.");
    if (s === "unsure")
      toast.message("It's okay to be unsure. Please stay with a hotline or someone you trust.");
    if (s === "unsafe")
      toast.warning("Please call 988 or your local emergency number right now. You matter.");
  };

  const setHelpfulness = (h: boolean) => {
    setHelpful(h);
    mut.mutate({ resources_helpful: h });
  };

  return (
    <section
      role="alert"
      aria-live="assertive"
      className="rounded-xl border-2 border-destructive bg-card p-5 sm:p-6"
    >
      <h2 className="text-xl font-medium">You're not alone. Please reach out now</h2>
      <p className="mt-2 max-w-[44rem] text-[15px] leading-6 text-soft">
        {summary ?? "What you shared sounds serious."} Reflex is an emotional fitness app, not a
        crisis service. A trained human can help you right now, free and confidentially.
      </p>
      <p className="mt-3 max-w-[44rem] text-[15px] font-medium leading-6">
        If you're in immediate danger, call your local emergency number (911 in the US and Canada,
        112 in the EU and India, 999 in the UK, 000 in Australia). Your life matters.
      </p>

      <ul className="mt-5 grid gap-x-8 border-b lg:grid-cols-2">
        {RESOURCES.map((r) => {
          const external = r.href.startsWith("http");
          return (
            <li key={r.name} className="border-t">
              <a
                href={r.href}
                target={external ? "_blank" : undefined}
                rel={external ? "noreferrer" : undefined}
                className="flex min-h-16 items-center justify-between gap-4 py-3 transition-colors hover:bg-raised"
              >
                <span className="min-w-0 text-sm">
                  <span className="block font-medium">{r.name}</span>
                  <span className="block text-muted-foreground">{r.region}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-destructive underline underline-offset-4">
                  {r.action}
                  {external && <ExternalLink className="h-4 w-4" />}
                </span>
              </a>
            </li>
          );
        })}
      </ul>

      {checkinId && (
        <>
          <div className="mt-6">
            <p className="text-sm font-medium">How safe are you feeling right now?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(
                [
                  { key: "safe", label: "I'm safe right now" },
                  { key: "unsure", label: "I'm not sure" },
                  { key: "unsafe", label: "I'm not safe" },
                ] as const
              ).map((opt) => {
                const active = safety === opt.key;
                return (
                  <button
                    key={opt.key}
                    aria-pressed={active}
                    onClick={() => setSafetyStatus(opt.key)}
                    disabled={mut.isPending}
                    className={`${chip(active)} inline-flex items-center gap-2 disabled:opacity-60`}
                  >
                    {active && <CheckCircle2 className="h-4 w-4" />}
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {safety === "unsafe" && (
              <p className="mt-3 text-sm font-medium text-destructive">
                Please call 988 (US), 116 123 (UK), or 112 (EU) right now. Stay on the line with
                someone.
              </p>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 border-t pt-4 text-sm">
            <span className="text-soft">Were these resources helpful?</span>
            <div className="flex items-center gap-2">
              <button
                aria-pressed={helpful === true}
                onClick={() => setHelpfulness(true)}
                disabled={mut.isPending}
                className={`${chip(helpful === true)} inline-flex items-center gap-2 disabled:opacity-60`}
              >
                <ThumbsUp className="h-4 w-4" /> Yes
              </button>
              <button
                aria-pressed={helpful === false}
                onClick={() => setHelpfulness(false)}
                disabled={mut.isPending}
                className={`${chip(helpful === false)} inline-flex items-center gap-2 disabled:opacity-60`}
              >
                <ThumbsDown className="h-4 w-4" /> Not really
              </button>
              {mut.isPending && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            </div>
          </div>
          {helpful === false && (
            <p className="mt-3 text-sm text-soft">
              Thanks for telling us. Try{" "}
              <a
                className="underline"
                href="https://findahelpline.com"
                target="_blank"
                rel="noreferrer"
              >
                findahelpline.com
              </a>{" "}
              for more options in your region, or reach out to someone you trust.
            </p>
          )}
        </>
      )}
    </section>
  );
}
