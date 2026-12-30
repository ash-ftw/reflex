import { describe, expect, it } from "vitest";
import {
  dailyTrend,
  moodDistribution,
  recurringTriggers,
  stressfulWeekday,
  weekOverWeek,
  type CheckinPoint,
} from "../src/lib/insights";

const now = new Date(2026, 5, 17, 12); // a Wednesday
const at = (daysAgo: number, extra: Partial<CheckinPoint> = {}): CheckinPoint => ({
  created_at: new Date(2026, 5, 17 - daysAgo, 9).toISOString(),
  mood: null,
  stress_level: null,
  energy_level: null,
  motivation_level: null,
  triggers: null,
  ...extra,
});

describe("dailyTrend", () => {
  it("averages a day's check-ins and leaves empty days null", () => {
    const t = dailyTrend(
      [at(0, { stress_level: 4 }), at(0, { stress_level: 7 }), at(2, { stress_level: 2 })],
      7,
      now,
    );
    expect(t).toHaveLength(7);
    expect(t.map((d) => d.stress)).toEqual([null, null, null, null, 2, null, 5.5]);
    expect(t[6].day).toBe("2026-06-17");
  });
});

describe("moodDistribution", () => {
  it("counts the last 30 days, most frequent first", () => {
    const d = moodDistribution(
      [
        at(1, { mood: "sad" }),
        at(2, { mood: "happy" }),
        at(3, { mood: "happy" }),
        at(40, { mood: "sad" }),
      ],
      30,
      now,
    );
    expect(d.map((m) => [m.mood, m.count])).toEqual([
      ["happy", 2],
      ["sad", 1],
    ]);
  });
});

describe("weekOverWeek", () => {
  it("compares two weeks", () => {
    const w = weekOverWeek([at(1, { stress_level: 8 }), at(8, { stress_level: 5 })], now);
    expect(w.stress).toEqual({ now: 8, before: 5, change: 3 });
  });
  it("reports no change when a week is empty", () => {
    expect(weekOverWeek([at(1, { stress_level: 8 })], now).stress.change).toBeNull();
  });
});

describe("recurringTriggers", () => {
  it("needs two separate entries and ignores case and repeats", () => {
    const r = recurringTriggers([
      at(1, { triggers: ["Exams", "exams "] }),
      at(2, { triggers: ["exams"] }),
      at(3, { triggers: ["commute", "commute"] }),
      at(4, { triggers: null }),
    ]);
    expect(r.map((t) => [t.trigger, t.count])).toEqual([["exams", 2]]);
  });
});

describe("stressfulWeekday", () => {
  it("names a weekday that stands out", () => {
    const rows = [
      at(3, { stress_level: 9 }),
      at(10, { stress_level: 9 }),
      at(1, { stress_level: 3 }),
      at(0, { stress_level: 3 }),
    ];
    expect(stressfulWeekday(rows)?.name).toBe("Sunday");
  });
  it("stays quiet on thin data", () => {
    expect(stressfulWeekday([at(3, { stress_level: 9 })])).toBeNull();
  });
});
