import { moodOf } from "@/lib/moods";

/** A mood as one pen stroke. Decorative: always sits next to, or is labelled by, its name. */
export function MoodMark({ mood, className = "h-6 w-6" }: { mood: string; className?: string }) {
  const m = moodOf(mood);
  if (!m) return null;
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={m.stroke} />
    </svg>
  );
}
