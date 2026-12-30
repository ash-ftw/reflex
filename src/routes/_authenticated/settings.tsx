import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import {
  deleteAccount,
  deleteMemory,
  exportData,
  getSettings,
  saveMemory,
  updatePrivacy,
  updateProfile,
} from "@/lib/settings.functions";
import { AGE_RANGES, GOALS, STYLES, type StyleId } from "@/lib/profile-options";
import { PageLoader } from "@/components/PageLoader";
import { Switch } from "@/components/ui/switch";
import {
  chip,
  dangerButton,
  field,
  iconButton,
  primaryButton,
  quietButton,
} from "@/lib/ui-classes";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — Reflex" }] }),
  component: SettingsPage,
});

/** A settings row: name on the left, controls on the right. */
const row = "grid gap-4 border-t py-8 lg:grid-cols-[14rem_minmax(0,44rem)] lg:gap-8";

type Settings = Awaited<ReturnType<typeof getSettings>>;

function SettingsPage() {
  const fetchSettings = useServerFn(getSettings);
  const { data, error } = useQuery({ queryKey: ["settings"], queryFn: () => fetchSettings() });
  if (!data) return <PageLoader error={error} />;
  return (
    <div>
      <h1 className="page-title mb-8">Settings</h1>
      <ProfileForm profile={data.profile} />
      <PrivacySection profile={data.profile} />
      <MemorySection profile={data.profile} memory={data.memory} />
      <AccountSection />
    </div>
  );
}

function useRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    return qc.invalidateQueries({ queryKey: ["settings"] });
  };
}

function ProfileForm({ profile }: { profile: Settings["profile"] }) {
  const update = useServerFn(updateProfile);
  const refresh = useRefresh();
  const [form, setForm] = useState({
    display_name: profile.display_name ?? "",
    age_range: profile.age_range ?? "",
    occupation: profile.occupation ?? "",
    communication_style: (profile.communication_style ?? "supportive") as StyleId,
    goals: profile.goals ?? [],
  });
  const mut = useMutation({
    mutationFn: () => update({ data: form }),
    onSuccess: () => {
      toast.success("Profile saved");
      return refresh();
    },
    onError: () => toast.error("Couldn't save your profile. Try again."),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        mut.mutate();
      }}
      className={row}
    >
      <h2 className="section-title">Profile</h2>
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="text-sm">
            <span className="mb-2 block text-soft">Name</span>
            <input
              required
              maxLength={80}
              value={form.display_name}
              onChange={(e) => setForm({ ...form, display_name: e.target.value })}
              className={field}
            />
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-soft">Age range</span>
            <select
              value={form.age_range}
              onChange={(e) => setForm({ ...form, age_range: e.target.value })}
              className={field}
            >
              <option value="">Not given</option>
              {AGE_RANGES.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            <span className="mb-2 block text-soft">Occupation</span>
            <input
              maxLength={80}
              value={form.occupation}
              onChange={(e) => setForm({ ...form, occupation: e.target.value })}
              className={field}
            />
          </label>
        </div>
        <label className="block text-sm">
          <span className="mb-2 block text-soft">How Reflex talks to you</span>
          <select
            value={form.communication_style}
            onChange={(e) => setForm({ ...form, communication_style: e.target.value as StyleId })}
            className={field}
          >
            {STYLES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <fieldset>
          <legend className="mb-2 text-sm text-soft">Goals</legend>
          <div className="flex flex-wrap gap-2">
            {GOALS.map((g) => {
              const on = form.goals.includes(g);
              return (
                <button
                  key={g}
                  type="button"
                  aria-pressed={on}
                  onClick={() =>
                    setForm({
                      ...form,
                      goals: on ? form.goals.filter((x) => x !== g) : [...form.goals, g],
                    })
                  }
                  className={chip(on)}
                >
                  {g}
                </button>
              );
            })}
          </div>
        </fieldset>
        <button disabled={mut.isPending} className={primaryButton}>
          {mut.isPending ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}

function usePrivacy() {
  const update = useServerFn(updatePrivacy);
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (vars: { ai_consent?: boolean; memory_enabled?: boolean }) =>
      update({ data: vars }),
    onSuccess: refresh,
    onError: () => toast.error("Couldn't change that setting. Try again."),
  });
}

function PrivacySection({ profile }: { profile: Settings["profile"] }) {
  const mut = usePrivacy();
  return (
    <section className={row}>
      <h2 id="ai-label" className="section-title">
        AI analysis
      </h2>
      <div>
        <div className="flex items-start justify-between gap-6">
          <p className="text-sm leading-6 text-soft">
            When this is on, your check-ins, journal entries, coach messages, goals and saved
            memories are sent to Google's Gemini models. When it's off, they stay in Reflex.
          </p>
          <Switch
            aria-labelledby="ai-label"
            checked={profile.ai_consent}
            disabled={mut.isPending}
            onCheckedChange={(ai_consent) => mut.mutate({ ai_consent })}
          />
        </div>
        <p className="mt-4 border-t pt-4 text-sm leading-6 text-soft">
          If a check-in shows signs of crisis and you answer that you're not safe or not sure,
          Reflex administrators can read that check-in. Nothing else you write is shown to them.
        </p>
      </div>
    </section>
  );
}

function MemorySection({ profile, memory }: Settings) {
  const privacy = usePrivacy();
  const save = useServerFn(saveMemory);
  const remove = useServerFn(deleteMemory);
  const refresh = useRefresh();
  const [adding, setAdding] = useState("");
  const [editing, setEditing] = useState<{ id: string; context: string } | null>(null);

  const saveMut = useMutation({
    mutationFn: (vars: { id?: string; context: string }) => save({ data: vars }),
    onSuccess: (_, vars) => {
      if (vars.id) setEditing(null);
      else setAdding("");
      return refresh();
    },
    onError: () => toast.error("Couldn't save that. Try again."),
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: refresh,
    onError: () => toast.error("Couldn't delete that. Try again."),
  });

  return (
    <section className={row}>
      <h2 id="memory-label" className="section-title">
        Memory
      </h2>
      <div>
        <div className="flex items-start justify-between gap-6">
          <p className="text-sm leading-6 text-soft">
            Lasting facts Reflex uses to personalise what it says. Turning this off stops it using
            or adding to them. It doesn't delete them.
          </p>
          <Switch
            aria-labelledby="memory-label"
            checked={profile.memory_enabled}
            disabled={privacy.isPending}
            onCheckedChange={(memory_enabled) => privacy.mutate({ memory_enabled })}
          />
        </div>

        <ul className="mt-4 divide-y text-sm">
          {memory.map((m) => (
            <li key={m.id} className="flex items-center gap-2 py-3">
              {editing?.id === m.id ? (
                <>
                  <input
                    autoFocus
                    aria-label="Edit memory"
                    maxLength={300}
                    value={editing.context}
                    onChange={(e) => setEditing({ id: m.id, context: e.target.value })}
                    className={field}
                  />
                  <IconButton
                    label="Save"
                    disabled={!editing.context.trim()}
                    onClick={() => saveMut.mutate(editing)}
                  >
                    <Check className="h-4 w-4" />
                  </IconButton>
                  <IconButton label="Cancel" onClick={() => setEditing(null)}>
                    <X className="h-4 w-4" />
                  </IconButton>
                </>
              ) : (
                <>
                  <span className="flex-1">
                    {m.context}
                    <span className="ml-2 text-xs text-muted-foreground">
                      {m.source === "user"
                        ? "from you"
                        : m.source === "journal"
                          ? "from your journal"
                          : "from a check-in"}
                    </span>
                  </span>
                  <IconButton
                    label={`Edit: ${m.context}`}
                    onClick={() => setEditing({ id: m.id, context: m.context })}
                  >
                    <Pencil className="h-4 w-4" />
                  </IconButton>
                  <IconButton label={`Delete: ${m.context}`} onClick={() => deleteMut.mutate(m.id)}>
                    <Trash2 className="h-4 w-4" />
                  </IconButton>
                </>
              )}
            </li>
          ))}
        </ul>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMut.mutate({ context: adding });
          }}
          className="mt-3 flex items-center gap-2"
        >
          <input
            aria-label="Add a memory"
            required
            maxLength={300}
            value={adding}
            onChange={(e) => setAdding(e.target.value)}
            placeholder="My exams are in May"
            className={field}
          />
          <button disabled={saveMut.isPending} className={quietButton}>
            Add
          </button>
        </form>
      </div>
    </section>
  );
}

function IconButton(props: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={props.label}
      disabled={props.disabled}
      onClick={props.onClick}
      className={iconButton}
    >
      {props.children}
    </button>
  );
}

function AccountSection() {
  const router = useRouter();
  const qc = useQueryClient();
  const fetchExport = useServerFn(exportData);
  const remove = useServerFn(deleteAccount);
  const [confirm, setConfirm] = useState("");

  const exportMut = useMutation({
    mutationFn: () => fetchExport(),
    onSuccess: (json) => {
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `reflex-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    },
    onError: () => toast.error("Couldn't export your data. Try again."),
  });
  const deleteMut = useMutation({
    mutationFn: () => remove({ data: { confirm: "DELETE" } }),
    onSuccess: async () => {
      await supabase.auth.signOut({ scope: "local" });
      qc.clear();
      toast.success("Your account and data are deleted");
      router.navigate({ to: "/", replace: true });
    },
    onError: () => toast.error("Couldn't delete your account. Nothing was removed."),
  });

  return (
    <>
      <section className={row}>
        <h2 className="section-title">Your data</h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm leading-6 text-soft">
            Download everything Reflex holds about you as a JSON file
          </p>
          <button
            onClick={() => exportMut.mutate()}
            disabled={exportMut.isPending}
            className={quietButton}
          >
            {exportMut.isPending ? "Preparing…" : "Export data"}
          </button>
        </div>
      </section>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          deleteMut.mutate();
        }}
        className={row}
      >
        <h2 className="section-title">Delete account</h2>
        <div>
          <p className="text-sm leading-6 text-soft">
            This permanently deletes your account and everything in it
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <input
              aria-label="Type DELETE to confirm"
              placeholder="Type DELETE to confirm"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={`${field} max-w-xs`}
            />
            <button disabled={confirm !== "DELETE" || deleteMut.isPending} className={dangerButton}>
              {deleteMut.isPending ? "Deleting…" : "Delete my account"}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
