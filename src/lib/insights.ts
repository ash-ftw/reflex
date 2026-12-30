import { MOODS, moodOf } from "./moods";

export interface CheckinPoint {
  created_at: string;
  mood: string | null;
  stress_level: number | null;
  energy_level: number | null;
  motivation_level: number | null;
  triggers: string[] | null;
}
export interface TriggerSource {
  created_at: string;
  triggers: string[] | null;
}

const DAY = 86_400_000;

export function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function mean(values: Array<number | null | undefined>): number | null {
  const nums = values.filter((v): v is number => typeof v === "number");
  if (nums.length === 0) return null;
  return Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 10) / 10;
}

/** One row per local calendar day for the last `days` days; null where nothing was logged. */
export function dailyTrend(checkins: CheckinPoint[], days: number, now = new Date()) {
  const byDay = new Map<string, CheckinPoint[]>();
  for (const c of checkins) {
    const k = dayKey(new Date(c.created_at));
    byDay.set(k, [...(byDay.get(k) ?? []), c]);
  }
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i));
    const rows = byDay.get(dayKey(d)) ?? [];
    return {
      day: dayKey(d),
      label: d.toLocaleDateString(undefined, { weekday: "short", day: "numeric" }),
      stress: mean(rows.map((r) => r.stress_level)),
      energy: mean(rows.map((r) => r.energy_level)),
      motivation: mean(rows.map((r) => r.motivation_level)),
    };
  });
}

export function moodDistribution(checkins: CheckinPoint[], days = 30, now = new Date()) {
  const since = now.getTime() - days * DAY;
  const recent = checkins.filter((c) => c.mood && new Date(c.created_at).getTime() >= since);
  return MOODS.map((m) => ({
    mood: m.id,
    label: m.label,
    count: recent.filter((c) => c.mood === m.id).length,
  }))
    .filter((m) => m.count > 0)
    .sort((a, b) => b.count - a.count);
}

/** Last 7 days against the 7 before. A metric is null unless both weeks have data. */
export function weekOverWeek(checkins: CheckinPoint[], now = new Date()) {
  const t = now.getTime();
  const age = (c: CheckinPoint) => t - new Date(c.created_at).getTime();
  const current = checkins.filter((c) => age(c) < 7 * DAY);
  const previous = checkins.filter((c) => age(c) >= 7 * DAY && age(c) < 14 * DAY);
  const compare = (pick: (c: CheckinPoint) => number | null | undefined) => {
    const now = mean(current.map(pick));
    const before = mean(previous.map(pick));
    const change = now === null || before === null ? null : Math.round((now - before) * 10) / 10;
    return { now, before, change };
  };
  return {
    stress: compare((c) => c.stress_level),
    energy: compare((c) => c.energy_level),
    motivation: compare((c) => c.motivation_level),
    mood: compare((c) => moodOf(c.mood)?.valence),
  };
}

/** Triggers seen in at least two separate entries, most frequent first. */
export function recurringTriggers(sources: TriggerSource[], limit = 6) {
  const counts = new Map<string, { trigger: string; count: number; last: string }>();
  for (const s of sources) {
    for (const key of new Set((s.triggers ?? []).map((t) => t.trim().toLowerCase()))) {
      if (!key) continue;
      const hit = counts.get(key) ?? { trigger: key, count: 0, last: s.created_at };
      hit.count += 1;
      if (s.created_at > hit.last) hit.last = s.created_at;
      counts.set(key, hit);
    }
  }
  return [...counts.values()]
    .filter((c) => c.count >= 2)
    .sort((a, b) => b.count - a.count || b.last.localeCompare(a.last))
    .slice(0, limit);
}

/** The weekday whose average stress stands out, if there is enough data to say so. */
export function stressfulWeekday(checkins: CheckinPoint[]) {
  const scored = checkins.filter((c) => c.stress_level !== null);
  const overall = mean(scored.map((c) => c.stress_level));
  if (overall === null) return null;
  const best = Array.from({ length: 7 }, (_, weekday) => {
    const rows = scored.filter((c) => new Date(c.created_at).getDay() === weekday);
    return { weekday, n: rows.length, avg: mean(rows.map((r) => r.stress_level)) ?? 0 };
  })
    .filter((d) => d.n >= 2 && d.avg - overall >= 1)
    .sort((a, b) => b.avg - a.avg)[0];
  if (!best) return null;
  const name = new Date(2024, 0, 7 + best.weekday).toLocaleDateString(undefined, {
    weekday: "long",
  });
  return { name, avg: best.avg, overall };
}
