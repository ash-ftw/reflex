import { moodOf } from "@/lib/moods";
import { MoodMark } from "./MoodMark";

export interface DiaryDay {
  mood: string | null;
  /** True when the recurring trigger came up that day. */
  marked: boolean;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** One month of the diary: a pen mark per day, with highlighter where the trigger came up. */
export function MonthPage(props: {
  year: number;
  month: number;
  /** Keyed by day of the month. */
  days: Map<number, DiaryDay>;
  trigger?: string | null;
  /** Where a logged day links to. Days are plain text without it. */
  hrefFor?: (day: number) => string;
}) {
  const { year, month, days, trigger, hrefFor } = props;
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  const rest = (7 - ((offset + count) % 7)) % 7;

  return (
    <div>
      <div
        className="grid grid-cols-7 pb-2 text-center text-xs text-muted-foreground"
        aria-hidden="true"
      >
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <ol className="grid grid-cols-7 border-l border-t">
        {offset > 0 && (
          <li
            aria-hidden="true"
            className="border-b border-r"
            style={{ gridColumn: `span ${offset}` }}
          />
        )}
        {Array.from({ length: count }, (_, i) => i + 1).map((day) => {
          const entry = days.get(day);
          const mood = moodOf(entry?.mood);
          const label = [
            String(day),
            mood?.label ?? (entry ? "Check-in" : "nothing logged"),
            entry?.marked && trigger ? trigger : null,
          ]
            .filter(Boolean)
            .join(", ");
          const cell = (
            <>
              <span
                aria-hidden="true"
                className={`absolute left-1 top-1 text-xs tabular-nums sm:left-2 ${entry?.marked ? "" : "text-muted-foreground"}`}
              >
                {day}
              </span>
              {mood ? (
                <MoodMark mood={mood.id} className="mt-3 h-7 w-7 sm:h-8 sm:w-8" />
              ) : (
                entry && (
                  <span aria-hidden="true" className="mt-3 h-1.5 w-1.5 rounded-full bg-current" />
                )
              )}
            </>
          );
          const box = `relative flex h-14 w-full items-center justify-center sm:h-16 ${entry?.marked ? "bg-marker text-marker-ink" : ""}`;
          return (
            <li key={day} className="border-b border-r">
              {entry && hrefFor ? (
                <a
                  href={hrefFor(day)}
                  aria-label={label}
                  className={`${box} transition-colors ${entry.marked ? "" : "hover:bg-raised"}`}
                >
                  {cell}
                </a>
              ) : (
                <span className={box}>
                  <span className="sr-only">{label}</span>
                  {cell}
                </span>
              )}
            </li>
          );
        })}
        {rest > 0 && (
          <li
            aria-hidden="true"
            className="border-b border-r"
            style={{ gridColumn: `span ${rest}` }}
          />
        )}
      </ol>
    </div>
  );
}
