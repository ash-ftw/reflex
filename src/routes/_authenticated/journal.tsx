import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Pencil, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  analyzeJournalEntry,
  deleteJournalEntry,
  getJournalPrompts,
  listJournal,
  saveJournalEntry,
} from "@/lib/journal.functions";
import { AI_FAILURE_MESSAGE } from "@/lib/ai-messages";
import { getDashboardData } from "@/lib/tasks.functions";
import { AiConsentNotice } from "@/components/AiConsentNotice";
import { CrisisResources } from "@/components/CrisisResources";
import { DiaryEntry } from "@/components/DiaryEntry";
import { PageLoader } from "@/components/PageLoader";
import { recurringTriggers } from "@/lib/insights";
import { field, iconButton, primaryButton, quietButton } from "@/lib/ui-classes";

export const Route = createFileRoute("/_authenticated/journal")({
  head: () => ({ meta: [{ title: "Journal — Reflex" }] }),
  component: JournalPage,
});

function JournalPage() {
  const qc = useQueryClient();
  const list = useServerFn(listJournal);
  const save = useServerFn(saveJournalEntry);
  const analyze = useServerFn(analyzeJournalEntry);
  const remove = useServerFn(deleteJournalEntry);
  const fetchPrompts = useServerFn(getJournalPrompts);
  const fetchDashboard = useServerFn(getDashboardData);

  const [text, setText] = useState("");
  const [prompt, setPrompt] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [crisisId, setCrisisId] = useState<string | null>(null);

  const { data: entries, error } = useQuery({ queryKey: ["journal"], queryFn: () => list() });
  const { data: dash } = useQuery({ queryKey: ["dashboard"], queryFn: () => fetchDashboard() });
  const consent = dash?.profile?.ai_consent;

  const refresh = () => {
    for (const key of ["journal", "insights", "settings"])
      qc.invalidateQueries({ queryKey: [key] });
  };

  const analyzeMut = useMutation({
    mutationFn: (id: string) => analyze({ data: { id } }),
    onSuccess: (res, id) => {
      if (!res.ok) toast.error(AI_FAILURE_MESSAGE[res.reason]);
      else if (res.crisis) setCrisisId(id);
    },
    onError: () => toast.error(AI_FAILURE_MESSAGE.unavailable),
    onSettled: refresh,
  });

  const saveMut = useMutation({
    mutationFn: () =>
      save({
        data: { id: editingId ?? undefined, content: text, prompt: editingId ? null : prompt },
      }),
    onSuccess: (res) => {
      reset();
      refresh();
      setCrisisId(res.crisis ? res.id : null);
      if (!res.crisis) {
        toast.success("Entry saved");
        if (consent) analyzeMut.mutate(res.id);
      }
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Couldn't save your entry"),
  });

  const deleteMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: (_, id) => {
      if (id === editingId) reset();
      if (id === crisisId) setCrisisId(null);
      toast.success("Entry deleted");
      refresh();
    },
    onError: () => toast.error("Couldn't delete that entry. Try again."),
  });

  const promptsMut = useMutation({
    mutationFn: () => fetchPrompts(),
    onError: () => toast.error("Couldn't load prompts. Try again."),
  });

  function reset() {
    setText("");
    setPrompt(null);
    setEditingId(null);
  }

  if (!entries) return <PageLoader error={error} />;

  const recurring = new Set(
    recurringTriggers(
      entries.map((e) => ({ created_at: e.created_at, triggers: e.analysis?.triggers ?? null })),
    ).map((t) => t.trigger),
  );

  return (
    <div className="space-y-6">
      <h1 className="page-title">Journal</h1>

      <section className="card p-4 sm:p-6">
        <div className="flex min-h-10 flex-wrap items-center justify-between gap-3">
          <h2 className="section-title">
            {editingId ? "Editing an entry" : "What's on your mind?"}
          </h2>
          {!editingId && (
            <button
              onClick={() => promptsMut.mutate()}
              disabled={promptsMut.isPending}
              className={quietButton}
            >
              {promptsMut.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Suggest prompts
            </button>
          )}
        </div>

        {!editingId && promptsMut.data && !prompt && (
          <div className="mt-4">
            {!promptsMut.data.personalized && (
              <p className="mb-2 text-xs text-muted-foreground">
                General prompts, not based on your entries
              </p>
            )}
            <ul className="divide-y border-y">
              {promptsMut.data.prompts.map((p) => (
                <li key={p}>
                  <button
                    onClick={() => setPrompt(p)}
                    className="w-full py-3 text-left text-sm text-soft transition-colors hover:text-foreground"
                  >
                    {p}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {prompt && !editingId && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-lg bg-raised py-1 pl-4 pr-1 text-sm">
            <span className="py-2">{prompt}</span>
            <button
              onClick={() => setPrompt(null)}
              aria-label="Remove prompt"
              className={iconButton}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        <textarea
          aria-label="Journal entry"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          maxLength={10000}
          className={`${field} mt-4 resize-y`}
        />
        <div className="mt-3 flex items-center justify-end gap-2">
          {editingId && (
            <button onClick={reset} className={quietButton}>
              Cancel
            </button>
          )}
          <button
            onClick={() => saveMut.mutate()}
            disabled={!text.trim() || saveMut.isPending}
            className={primaryButton}
          >
            {saveMut.isPending ? "Saving…" : editingId ? "Save changes" : "Save entry"}
          </button>
        </div>
      </section>

      {crisisId && <CrisisResources />}
      {consent === false && <AiConsentNotice />}

      {entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">Your entries will appear here</p>
      ) : (
        <div className="border-b">
          {entries.map((e) => {
            const analyzing = analyzeMut.isPending && analyzeMut.variables === e.id;
            return (
              <DiaryEntry key={e.id} at={e.created_at}>
                <div className="flex items-start gap-4">
                  <div className="min-w-0 flex-1">
                    {e.prompt && <p className="mb-2 text-sm text-muted-foreground">{e.prompt}</p>}
                    <p className="whitespace-pre-wrap break-words leading-7">{e.content}</p>
                  </div>
                  <div className="-mt-1 flex shrink-0">
                    <button
                      aria-label="Edit entry"
                      className={iconButton}
                      onClick={() => {
                        setEditingId(e.id);
                        setText(e.content);
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      aria-label="Delete entry"
                      className={`${iconButton} hover:text-destructive`}
                      onClick={() => {
                        if (window.confirm("Delete this entry? This can't be undone."))
                          deleteMut.mutate(e.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {e.is_crisis ? (
                  crisisId !== e.id && (
                    <button onClick={() => setCrisisId(e.id)} className={`${quietButton} mt-4`}>
                      Show helplines
                    </button>
                  )
                ) : e.analysis ? (
                  <div className="mt-4 space-y-2 border-t pt-4 text-sm leading-6 text-soft">
                    <p>{e.analysis.summary}</p>
                    <p>{e.analysis.suggestion}</p>
                    <Words label="Feelings" items={e.analysis.emotions} />
                    <Words
                      label="Likely triggers"
                      items={e.analysis.triggers}
                      recurring={recurring}
                    />
                  </div>
                ) : (
                  consent && (
                    <button
                      onClick={() => analyzeMut.mutate(e.id)}
                      disabled={analyzeMut.isPending}
                      className={`${quietButton} mt-4`}
                    >
                      {analyzing && <Loader2 className="h-4 w-4 animate-spin" />}
                      {analyzing ? "Reflecting…" : "Analyse this entry"}
                    </button>
                  )
                )}
              </DiaryEntry>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** A labelled list of words. The ones that keep coming back get the highlighter. */
function Words(props: { label: string; items: string[]; recurring?: Set<string> }) {
  if (props.items.length === 0) return null;
  return (
    <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
      <span className="text-muted-foreground">{props.label}</span>
      {props.items.map((t) => (
        <span
          key={t}
          className={
            props.recurring?.has(t.trim().toLowerCase()) ? "marker font-medium" : "text-foreground"
          }
        >
          {t}
        </span>
      ))}
    </p>
  );
}
