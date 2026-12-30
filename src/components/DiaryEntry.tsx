import type { ReactNode } from "react";

/** One dated entry, with the date in the margin like a diary page. */
export function DiaryEntry(props: { id?: string; at: string; children: ReactNode }) {
  const date = new Date(props.at);
  return (
    <article
      id={props.id}
      className="grid scroll-mt-4 gap-4 border-t py-6 sm:grid-cols-[7rem_1fr] sm:gap-8"
    >
      <time dateTime={props.at} className="flex items-baseline gap-3 sm:block">
        <span className="text-3xl font-medium leading-none tabular-nums">{date.getDate()}</span>
        <span className="text-sm text-soft sm:mt-2 sm:block">
          {date.toLocaleDateString(undefined, { weekday: "short" })},{" "}
          {date.toLocaleDateString(undefined, { month: "short" })}
        </span>
        <span className="text-xs tabular-nums text-muted-foreground sm:mt-1 sm:block">
          {date.toLocaleTimeString(undefined, { timeStyle: "short" })}
        </span>
      </time>
      <div className="min-w-0 max-w-[44rem]">{props.children}</div>
    </article>
  );
}
