import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Circle } from "lucide-react";
import { ExampleMonth } from "@/components/ExampleMonth";
import { MoodMark } from "@/components/MoodMark";
import { ThemeSwitch } from "@/components/ThemeSwitch";
import { MOODS } from "@/lib/moods";
import { primaryButton, quietButton } from "@/lib/ui-classes";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Reflex — a mood diary that shows what keeps coming back" },
      {
        name: "description",
        content:
          "Log a mood in seconds and write when you want to. Reflex highlights what keeps coming back and suggests small things to do about it.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  return (
    <div className="mx-auto max-w-6xl px-5 sm:px-8">
      <header className="flex h-16 items-center justify-between">
        <span className="text-lg font-semibold">Reflex</span>
        <nav className="flex items-center gap-4">
          <ThemeSwitch />
          <Link to="/auth" className="text-sm text-soft transition-colors hover:text-foreground">
            Sign in
          </Link>
          <Link to="/auth" className={`${primaryButton} h-9`}>
            Get started
          </Link>
        </nav>
      </header>

      <main>
        <section className="grid items-center gap-12 py-12 lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:py-8">
          <div>
            <h1 className="text-balance text-[2.5rem] font-medium leading-[1.05] tracking-[-0.03em] sm:text-6xl">
              See what your bad days have in common
            </h1>
            <p className="mt-6 max-w-[30rem] text-lg leading-7 text-soft">
              Log a mood in seconds and write when you want to. Reflex highlights what keeps coming
              back, then suggests small things to do about it.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/auth" className={`${primaryButton} h-12 px-5`}>
                Start your first check-in
              </Link>
              <a href="#how" className={`${quietButton} h-12 px-5`}>
                How it works
              </a>
            </div>
          </div>

          <ExampleMonth />
        </section>

        <section id="how" className="scroll-mt-8 border-t py-20">
          <h2 className="text-3xl font-medium tracking-[-0.02em]">How it works</h2>
          <div className="mt-12 space-y-16">
            <Step
              title="Mark the day"
              body="Pick a mood and add a note if you like. It takes less than a minute."
            >
              <ul className="grid grid-cols-4 gap-y-6 sm:grid-cols-8">
                {MOODS.map((m) => (
                  <li key={m.id} className="flex flex-col items-center gap-2 text-xs text-soft">
                    <MoodMark mood={m.id} className="h-9 w-9 text-foreground" />
                    {m.label}
                  </li>
                ))}
              </ul>
            </Step>
            <Step
              title="Spot what repeats"
              body="Reflex picks out the likely triggers in what you write and highlights the ones that return."
            >
              <blockquote className="text-xl leading-9">
                Couldn't focus again. Two chapters left and the{" "}
                <span className="marker">exams</span> start Monday. Called Priya and felt a bit
                lighter after.
              </blockquote>
            </Step>
            <Step
              title="Do one small thing"
              body="Get 3 to 5 tasks of 15 minutes or less that fit how you feel right now."
            >
              <ul className="divide-y border-y text-sm">
                {[
                  { title: "Walk around the block", min: 10, done: true },
                  { title: "Pick three topics for tomorrow", min: 5, done: false },
                  { title: "Tell a friend how today went", min: 5, done: false },
                ].map((t) => (
                  <li key={t.title} className="flex items-center gap-3 py-3">
                    {t.done ? (
                      <CheckCircle2 className="h-[18px] w-[18px]" />
                    ) : (
                      <Circle className="h-[18px] w-[18px] text-muted-foreground" />
                    )}
                    <span className={t.done ? "text-muted-foreground line-through" : ""}>
                      {t.title}
                    </span>
                    <span className="ml-auto tabular-nums text-muted-foreground">{t.min} min</span>
                  </li>
                ))}
              </ul>
            </Step>
          </div>
        </section>

        <section className="grid gap-4 border-t py-20 lg:grid-cols-[1fr_2fr] lg:gap-16">
          <h2 className="text-xl font-medium leading-7">
            Reflex is a fitness tool, not a therapist
          </h2>
          <p className="max-w-[40rem] leading-7 text-soft">
            It helps you notice patterns and build small habits. It never tries to diagnose or treat
            you. If something serious comes up, it points you to people who can help. You can export
            or delete everything you've written at any time.
          </p>
        </section>
      </main>

      <footer className="border-t py-8 text-sm text-muted-foreground">
        © {new Date().getFullYear()} Reflex
      </footer>
    </div>
  );
}

function Step(props: { title: string; body: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-16">
      <div>
        <h3 className="text-xl font-medium">{props.title}</h3>
        <p className="mt-2 max-w-80 text-[15px] leading-6 text-soft">{props.body}</p>
      </div>
      <div className="self-center">{props.children}</div>
    </div>
  );
}
