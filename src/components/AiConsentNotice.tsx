import { Link } from "@tanstack/react-router";
import { quietButton } from "@/lib/ui-classes";

export function AiConsentNotice() {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-sm">
      <p className="text-soft">AI analysis is off, so Reflex only saves what you write</p>
      <Link to="/settings" className={quietButton}>
        Review in Settings
      </Link>
    </div>
  );
}
