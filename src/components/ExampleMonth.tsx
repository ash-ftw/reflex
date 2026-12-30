import { MonthPage, type DiaryDay } from "./MonthPage";

// An example month, May 2026. Highlighted days are the ones that mention exams.
const EXAMPLE: Array<[day: number, mood: string, marked?: boolean]> = [
  [1, "calm"],
  [2, "happy"],
  [4, "motivated"],
  [5, "stressed", true],
  [6, "tired"],
  [7, "calm"],
  [9, "happy"],
  [11, "anxious", true],
  [12, "stressed", true],
  [13, "tired"],
  [14, "calm"],
  [15, "motivated"],
  [17, "sad"],
  [18, "anxious", true],
  [19, "stressed", true],
  [20, "angry"],
  [21, "tired"],
  [22, "stressed", true],
  [23, "calm"],
  [24, "happy"],
  [26, "calm"],
];
const DAYS = new Map<number, DiaryDay>(
  EXAMPLE.map(([day, mood, marked = false]) => [day, { mood, marked }]),
);

/** The product's own month view, filled with example data. */
export function ExampleMonth() {
  return (
    <figure className="card p-4 shadow-[0_8px_24px_rgb(0_0_0/0.06)] sm:p-6">
      <div className="mb-5 flex items-baseline justify-between">
        <span className="text-xl font-medium">May</span>
        <span className="text-sm text-muted-foreground">Example month</span>
      </div>
      <MonthPage year={2026} month={4} days={DAYS} trigger="exams" />
      <figcaption className="mt-5 flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="marker text-base font-medium">Exams</span>
        <span className="text-muted-foreground">6 entries, last on 22 May</span>
      </figcaption>
    </figure>
  );
}
