import { Loader2 } from "lucide-react";

/** Loading and error states shared by the signed-in pages. */
export function PageLoader({ error }: { error?: Error | null }) {
  return (
    <div
      role={error ? "alert" : "status"}
      className="flex h-64 items-center justify-center text-sm text-muted-foreground"
    >
      {error ? (
        `This page couldn't load: ${error.message}`
      ) : (
        <Loader2 aria-label="Loading" className="h-5 w-5 animate-spin" />
      )}
    </div>
  );
}
