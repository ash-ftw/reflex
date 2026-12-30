import { CheckCircle2, Circle } from "lucide-react";

/** A small action that can be ticked off. Used by Today and Plans. */
export function TaskRow(props: {
  title: string;
  description: string | null;
  minutes: number | null;
  category?: string | null;
  completed: boolean;
  onToggle: () => void;
}) {
  const { title, description, minutes, category, completed, onToggle } = props;
  const Icon = completed ? CheckCircle2 : Circle;
  return (
    <button
      role="checkbox"
      aria-checked={completed}
      onClick={onToggle}
      className="group flex w-full items-start gap-3 py-3 text-left text-sm leading-5"
    >
      <Icon
        className={`mt-0.5 h-4 w-4 shrink-0 transition-colors ${completed ? "" : "text-muted-foreground group-hover:text-foreground"}`}
      />
      <span className="min-w-0 flex-1">
        <span className={`font-medium ${completed ? "text-muted-foreground line-through" : ""}`}>
          {title}
        </span>
        {description && <span className="mt-0.5 block text-muted-foreground">{description}</span>}
        {category && (
          <span className="mt-1 block text-xs text-muted-foreground first-letter:uppercase">
            {category}
          </span>
        )}
      </span>
      {minutes && (
        <span className="shrink-0 tabular-nums text-muted-foreground">{minutes} min</span>
      )}
    </button>
  );
}
