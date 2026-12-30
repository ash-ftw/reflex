const button =
  "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-[background-color,opacity,transform] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40";
export const primaryButton = `${button} bg-primary text-primary-foreground hover:opacity-85`;
export const quietButton = `${button} border border-input bg-card hover:bg-raised`;
export const dangerButton = `${button} bg-destructive text-destructive-foreground hover:opacity-85`;
export const iconButton =
  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-raised hover:text-foreground disabled:opacity-40";
export const field =
  "min-h-10 w-full rounded-lg border border-input bg-card px-3 py-[7px] text-base leading-6 transition-colors placeholder:text-muted-foreground focus:border-foreground focus:outline-none sm:text-sm sm:leading-6";
/** A toggleable option, like a goal. */
export const chip = (on: boolean) =>
  `h-9 rounded-lg border px-3 text-sm transition-colors ${on ? "border-foreground bg-foreground text-background" : "border-input bg-card hover:bg-raised"}`;
/** One option in a small two or three way switch. */
export const segment = (on: boolean) =>
  `h-8 rounded-md px-3 text-sm transition-colors ${on ? "bg-card text-foreground dark:bg-input shadow-[0_1px_2px_rgb(0_0_0/0.08)]" : "text-muted-foreground hover:text-foreground"}`;
