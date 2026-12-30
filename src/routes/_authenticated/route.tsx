import { createFileRoute, Outlet, redirect, Link, useRouter } from "@tanstack/react-router";
import {
  Bell,
  BookOpen,
  CalendarDays,
  LineChart,
  ListChecks,
  LogOut,
  Menu,
  MessageCircle,
  PenLine,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { checkIsAdmin, getAdminNotifications } from "@/lib/admin.functions";
import { useQueryClient } from "@tanstack/react-query";
import { Logo } from "@/components/Logo";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { iconButton } from "@/lib/ui-classes";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthedLayout,
});

function AuthedLayout() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const qc = useQueryClient();
  const fetchAdmin = useServerFn(checkIsAdmin);
  const fetchNotifs = useServerFn(getAdminNotifications);
  const { data: adminData } = useQuery({
    queryKey: ["is-admin"],
    queryFn: () => fetchAdmin(),
    staleTime: 60_000,
  });
  const isAdmin = !!adminData?.isAdmin;
  const { data: notifs } = useQuery({
    queryKey: ["admin-notifications"],
    queryFn: () => fetchNotifs(),
    enabled: isAdmin,
    refetchInterval: 60_000,
  });

  // Realtime: refetch on new admin_notifications inserts for the current admin.
  useEffect(() => {
    if (!isAdmin) return;
    let userId: string | null = null;
    supabase.auth.getUser().then(({ data }) => {
      userId = data.user?.id ?? null;
    });
    const channel = supabase
      .channel("admin-notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "admin_notifications" },
        (payload) => {
          const row = payload.new as { admin_user_id: string };
          if (!userId || row.admin_user_id === userId) {
            qc.invalidateQueries({ queryKey: ["admin-notifications"] });
            qc.invalidateQueries({ queryKey: ["admin-safety-queue"] });
          }
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, qc]);

  async function signOut() {
    await supabase.auth.signOut();
    // Don't leave one person's entries cached for the next one on this device.
    qc.clear();
    router.navigate({ to: "/" });
  }

  const unread = notifs?.unread ?? 0;

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[15rem_1fr]">
      <div className="flex flex-col border-b bg-sidebar lg:sticky lg:top-0 lg:h-svh lg:border-b-0 lg:border-r">
        <div className="flex h-16 shrink-0 items-center justify-between pl-6 pr-4">
          <Link to="/dashboard" onClick={close}>
            <Logo />
          </Link>
          <button
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="menu"
            aria-label="Menu"
            className={`${iconButton} lg:hidden`}
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
        <div
          id="menu"
          className={`${open ? "flex" : "hidden"} min-h-0 flex-1 flex-col justify-between gap-6 overflow-y-auto px-3 pb-4 pt-1 lg:flex`}
        >
          <nav aria-label="Main" className="flex flex-col gap-0.5">
            <NavItem to="/dashboard" icon={PenLine} label="Today" onClick={close} />
            <NavItem to="/journal" icon={BookOpen} label="Journal" onClick={close} />
            <NavItem to="/insights" icon={LineChart} label="Insights" onClick={close} />
            <NavItem to="/coach" icon={MessageCircle} label="Coach" onClick={close} />
            <NavItem to="/plans" icon={ListChecks} label="Plans" onClick={close} />
            <NavItem to="/history" icon={CalendarDays} label="History" onClick={close} />
          </nav>
          <div className="flex flex-col gap-0.5">
            {isAdmin && (
              <>
                <NavItem to="/admin" icon={ShieldCheck} label="Admin" onClick={close} />
                <Link
                  to="/admin"
                  hash="notifications"
                  onClick={close}
                  aria-label={`Admin notifications${unread ? `, ${unread} unread` : ""}`}
                  className={`${navRow} ${navIdle}`}
                >
                  <Bell className="h-4 w-4" /> Alerts
                  {unread > 0 && (
                    <span className="ml-auto font-medium tabular-nums text-destructive">
                      {unread}
                    </span>
                  )}
                </Link>
              </>
            )}
            <NavItem to="/settings" icon={Settings} label="Settings" onClick={close} />
            <ThemeSwitch labelled className={`${navRow} ${navIdle}`} />
            <button onClick={signOut} className={`${navRow} ${navIdle}`}>
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </div>
      <main className="mx-auto w-full min-w-0 max-w-6xl px-4 py-8 sm:px-8 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}

const navRow = "flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm transition-colors";
const navIdle = "text-soft hover:bg-raised hover:text-foreground";

function NavItem({
  to,
  icon: Icon,
  label,
  onClick,
}: {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
}) {
  return (
    <Link
      to={to}
      onClick={onClick}
      className={navRow}
      activeProps={{ className: "bg-card font-medium shadow-[0_0_0_1px_var(--border)]" }}
      inactiveProps={{ className: navIdle }}
    >
      <Icon className="h-4 w-4" /> {label}
    </Link>
  );
}
