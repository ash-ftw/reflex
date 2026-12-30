import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";
import { iconButton } from "@/lib/ui-classes";

/** Switches between light and dark. An icon by default; pass `labelled` for a full row. */
export function ThemeSwitch({
  labelled = false,
  className = iconButton,
}: {
  labelled?: boolean;
  className?: string;
}) {
  const { dark, setDark } = useTheme();
  const label = dark ? "Light mode" : "Dark mode";
  const Icon = dark ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={() => setDark(!dark)}
      aria-label={labelled ? undefined : label}
      title={labelled ? undefined : label}
      className={className}
    >
      <Icon className="h-4 w-4" /> {labelled && label}
    </button>
  );
}
