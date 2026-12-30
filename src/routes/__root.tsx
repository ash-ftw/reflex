import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { THEME_SCRIPT, useTheme } from "@/lib/theme";
import { primaryButton, quietButton } from "@/lib/ui-classes";
import { supabase } from "@/integrations/supabase/client";

function Notice(props: { title: string; body: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col justify-center px-6">
      <h1 className="page-title">{props.title}</h1>
      <p className="mt-3 text-soft">{props.body}</p>
      <div className="mt-6 flex flex-wrap gap-3">{props.children}</div>
    </main>
  );
}

function NotFoundComponent() {
  return (
    <Notice title="This page is blank" body="Nothing lives at this address. It may have moved.">
      <Link to="/" className={primaryButton}>
        Go home
      </Link>
    </Notice>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  const router = useRouter();
  return (
    <Notice title="Something didn't load" body={error.message}>
      <button
        onClick={() => {
          router.invalidate();
          reset();
        }}
        className={primaryButton}
      >
        Try again
      </button>
      <a href="/" className={quietButton}>
        Go home
      </a>
    </Notice>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Reflex — a mood diary that shows what keeps coming back" },
      {
        name: "description",
        content:
          "Log a mood in seconds and write when you want to. Reflex highlights what keeps coming back and suggests small things to do about it.",
      },
      {
        property: "og:title",
        content: "Reflex — a mood diary that shows what keeps coming back",
      },
      {
        property: "og:description",
        content: "Log a mood, write when you want to, and see what keeps coming back.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function AuthSync() {
  const router = useRouter();
  const queryClient = useQueryClient();
  useEffect(() => {
    // Supabase also fires events when a token refreshes or the tab regains focus.
    // Only reload when the signed-in person actually changes.
    let current: string | null | undefined;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user.id ?? null;
      const changed = current !== undefined && current !== next;
      current = next;
      if (!changed) return;
      router.invalidate();
      queryClient.invalidateQueries();
    });
    return () => subscription.unsubscribe();
  }, [router, queryClient]);
  return null;
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { dark } = useTheme();
  return (
    <QueryClientProvider client={queryClient}>
      <AuthSync />
      <Outlet />
      <Toaster
        theme={dark ? "dark" : "light"}
        position="top-center"
        toastOptions={{
          style: {
            background: "var(--card)",
            borderColor: "var(--border)",
            color: "var(--foreground)",
            borderRadius: 10,
          },
        }}
      />
    </QueryClientProvider>
  );
}
