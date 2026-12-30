import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getInsights } from "@/lib/checkin.functions";
import {
  dailyTrend,
  moodDistribution,
  recurringTriggers,
  stressfulWeekday,
  weekOverWeek,
} from "@/lib/insights";
import { MoodMark } from "@/components/MoodMark";
import { PageLoader } from "@/components/PageLoader";
import { segment } from "@/lib/ui-classes";

export const Route = createFileRoute("/_authenticated/insights")({
  head: () => ({ meta: [{ title: "Insights — Reflex" }] }),
  component: InsightsPage,
});

// Stress leads in full ink. The other two are quieter and told apart by dash, not colour.
const SERIES = [
  { key: "stress", label: "Stress", color: "var(--foreground)", width: 2.5, dash: undefined },
  {
    key: "energy",
    label: "Energy",
    color: "var(--muted-foreground)",
    width: 1.75,
    dash: undefined,
  },
  {
    key: "motivation",
    label: "Motivation",
    color: "var(--muted-foreground)",
    width: 1.75,
    dash: "2 5",
  },
] as const;

function InsightsPage() {
  const fetchInsights = useServerFn(getInsights);
  const { data, error } = useQuery({ queryKey: ["insights"], queryFn: () => fetchInsights() });
  const [days, setDays] = useState<7 | 30>(7);

  const view = useMemo(() => {
    if (!data) return null;
    return {
      moods: moodDistribution(data.checkins),
      weeks: weekOverWeek(data.checkins),
      triggers: recurringTriggers([...data.checkins, ...data.journalTriggers]),
      weekday: stressfulWeekday(data.checkins),
    };
  }, [data]);
  const trend = useMemo(() => (data ? dailyTrend(data.checkins, days) : []), [data, days]);

  if (!data || !view) return <PageLoader error={error} />;

  if (data.checkins.length === 0)
    return (
      <div className="space-y-4">
        <h1 className="page-title">Insights</h1>
        <p className="text-sm text-muted-foreground">
          Trends appear after your first{" "}
          <Link to="/dashboard" className="text-foreground underline">
            check-in
          </Link>
          .
        </p>
      </div>
    );

  const hasScores = trend.some((d) => d.stress !== null);
  const topMood = view.moods[0]?.count ?? 1;

  return (
    <div className="space-y-6">
      <h1 className="page-title">Insights</h1>

      <section className="card p-5 sm:p-6" aria-labelledby="changes">
        <h2 id="changes" className="section-title">
          This week and last week
        </h2>
        <dl className="mt-5 grid grid-cols-2 gap-6 sm:grid-cols-4">
          <Change label="Mood" unit="/5" {...view.weeks.mood} />
          <Change label="Stress" unit="/10" {...view.weeks.stress} />
          <Change label="Energy" unit="/10" {...view.weeks.energy} />
          <Change label="Motivation" unit="/10" {...view.weeks.motivation} />
        </dl>
      </section>

      <section className="card p-5 sm:p-6" aria-labelledby="trend">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="trend" className="section-title">
            Daily averages
          </h2>
          <div role="group" aria-label="Period" className="flex rounded-lg bg-raised p-1">
            {([7, 30] as const).map((d) => (
              <button
                key={d}
                aria-pressed={days === d}
                onClick={() => setDays(d)}
                className={segment(days === d)}
              >
                {d} days
              </button>
            ))}
          </div>
        </div>
        {hasScores ? (
          <>
            <ul className="mt-4 flex flex-wrap gap-5 text-sm text-soft">
              {SERIES.map((s) => (
                <li key={s.key} className="flex items-center gap-2">
                  <svg width="24" height="8" aria-hidden="true">
                    <line
                      x1="2"
                      x2="22"
                      y1="4"
                      y2="4"
                      stroke={s.color}
                      strokeWidth={s.width}
                      strokeDasharray={s.dash}
                      strokeLinecap="round"
                    />
                  </svg>
                  {s.label}
                </li>
              ))}
            </ul>
            <div className="mt-4 h-72">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 8, right: 8, bottom: 0, left: -24 }}>
                  <CartesianGrid vertical={false} stroke="var(--border)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={16}
                  />
                  <YAxis
                    domain={[0, 10]}
                    ticks={[0, 5, 10]}
                    tick={{ fill: "var(--muted-foreground)", fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      background: "var(--card)",
                      border: "1px solid var(--border)",
                      borderRadius: 10,
                      fontSize: 13,
                    }}
                    itemStyle={{ color: "var(--foreground)" }}
                    cursor={{ stroke: "var(--muted-foreground)" }}
                  />
                  {SERIES.map((s) => (
                    <Line
                      key={s.key}
                      type="linear"
                      dataKey={s.key}
                      name={s.label}
                      stroke={s.color}
                      strokeWidth={s.width}
                      strokeDasharray={s.dash}
                      strokeLinecap="round"
                      dot={{
                        r: 4,
                        fill: s.color,
                        stroke: "var(--card)",
                        strokeWidth: 2,
                        strokeDasharray: "0",
                      }}
                      activeDot={{ r: 5 }}
                      connectNulls
                      isAnimationActive={false}
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-muted-foreground">Show as a table</summary>
              <table className="mt-3 w-full text-left text-sm tabular-nums">
                <thead className="text-muted-foreground">
                  <tr>
                    <th className="py-2 font-medium">Day</th>
                    {SERIES.map((s) => (
                      <th key={s.key} className="py-2 font-medium">
                        {s.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {trend
                    .filter((d) => d.stress !== null)
                    .map((d) => (
                      <tr key={d.day} className="border-t border-border">
                        <td className="py-2">{d.label}</td>
                        <td>{d.stress ?? "—"}</td>
                        <td>{d.energy ?? "—"}</td>
                        <td>{d.motivation ?? "—"}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </details>
          </>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            No scores in this period. They come from AI analysis of your check-ins.
          </p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <section className="card p-5 sm:p-6" aria-labelledby="moods">
          <h2 id="moods" className="section-title">
            Moods, last 30 days
          </h2>
          {view.moods.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No moods logged in this period</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm">
              {view.moods.map((m) => (
                <li key={m.mood} className="grid grid-cols-[8rem_1fr_2rem] items-center gap-3">
                  <span className="flex items-center gap-3">
                    <MoodMark mood={m.mood} />
                    {m.label}
                  </span>
                  <span className="h-2">
                    <span
                      className="block h-full rounded-r bg-soft"
                      style={{ width: `${(m.count / topMood) * 100}%` }}
                    />
                  </span>
                  <span className="text-right tabular-nums">{m.count}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 sm:p-6" aria-labelledby="patterns">
          <h2 id="patterns" className="section-title">
            Recurring triggers
          </h2>
          {view.triggers.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Nothing has come up twice in the last 90 days
            </p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm">
              {view.triggers.map((t, i) => (
                <li key={t.trigger} className="flex items-baseline justify-between gap-3">
                  <span
                    className={`first-letter:uppercase ${i === 0 ? "marker text-xl font-medium" : "inline-block"}`}
                  >
                    {t.trigger}
                  </span>
                  <span className="shrink-0 tabular-nums text-muted-foreground">
                    {t.count} entries, last{" "}
                    {new Date(t.last).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {view.weekday && (
            <p className="mt-5 border-t pt-4 text-sm leading-6 text-soft">
              Your stress averages {view.weekday.avg.toFixed(1)} on {view.weekday.name}s, against{" "}
              {view.weekday.overall.toFixed(1)} overall.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}

function Change(props: {
  label: string;
  unit: string;
  now: number | null;
  before: number | null;
  change: number | null;
}) {
  const { label, unit, now, before, change } = props;
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-[1.75rem] font-medium leading-9 tabular-nums">
        {now === null ? "—" : `${now.toFixed(1)}${unit}`}
      </dd>
      <dd className="mt-1 text-sm text-muted-foreground">
        {change === null
          ? "Not enough data to compare"
          : change === 0
            ? "Same as last week"
            : `${change > 0 ? "Up" : "Down"} from ${before!.toFixed(1)} last week`}
      </dd>
    </div>
  );
}
