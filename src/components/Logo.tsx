/** A jagged pen stroke settling into a calm one, on the highlighter. Same art as public/favicon.svg. */
export function Logo() {
  return (
    <span className="flex items-center gap-2 text-lg font-semibold">
      <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="h-6 w-6 shrink-0">
        <path
          fill="#ffe14a"
          d="M5.5 2.5 26 1.6c2.6-.1 4.3 1.5 4.4 4L31 25.5c.1 2.9-1.6 4.7-4.4 4.8L6.5 31c-3 .1-4.9-1.6-5-4.5L1 7.5c-.1-3 1.5-4.9 4.5-5Z"
        />
        <path
          stroke="#171918"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M5.5 17 9 9l4.5 15L17.5 12.5c1.5 6 3 6 4.5 4.5s2.8-1.5 4.5-.5"
        />
      </svg>
      Reflex
    </span>
  );
}
