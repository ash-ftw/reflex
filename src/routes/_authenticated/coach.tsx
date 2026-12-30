import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { Loader2, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import {
  clearCoachMessages,
  getCoachMessages,
  rateCoachMessage,
  sendCoachMessage,
} from "@/lib/coach.functions";
import { AI_FAILURE_MESSAGE } from "@/lib/ai-messages";
import { CrisisResources } from "@/components/CrisisResources";
import { PageLoader } from "@/components/PageLoader";
import { field, iconButton, primaryButton, quietButton } from "@/lib/ui-classes";

export const Route = createFileRoute("/_authenticated/coach")({
  head: () => ({ meta: [{ title: "Coach — Reflex" }] }),
  component: CoachPage,
});

function CoachPage() {
  const qc = useQueryClient();
  const fetchMessages = useServerFn(getCoachMessages);
  const send = useServerFn(sendCoachMessage);
  const rate = useServerFn(rateCoachMessage);
  const clear = useServerFn(clearCoachMessages);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);

  const { data: messages, error } = useQuery({
    queryKey: ["coach"],
    queryFn: () => fetchMessages(),
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["coach"] });

  const sendMut = useMutation({
    mutationFn: (content: string) => send({ data: { content } }),
    onSuccess: (res) => {
      setText("");
      if (!res.ok) toast.error(AI_FAILURE_MESSAGE[res.reason]);
      return refresh();
    },
    onError: () => {
      toast.error("Your message didn't send. Try again.");
      return refresh();
    },
  });
  const rateMut = useMutation({
    mutationFn: (vars: { id: string; helpful: boolean }) => rate({ data: vars }),
    onSuccess: refresh,
    onError: () => toast.error("Couldn't save your feedback."),
  });
  const clearMut = useMutation({
    mutationFn: () => clear(),
    onSuccess: refresh,
    onError: () => toast.error("Couldn't clear the conversation."),
  });

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages?.length, sendMut.isPending]);

  if (!messages) return <PageLoader error={error} />;
  const crisis = messages.at(-1)?.is_crisis;

  function submit() {
    if (text.trim() && !sendMut.isPending) sendMut.mutate(text.trim());
  }

  return (
    <div className="mx-auto flex min-h-[calc(100svh-8rem)] max-w-3xl flex-col gap-6 lg:min-h-[calc(100svh-5rem)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Coach</h1>
          <p className="mt-2 text-sm text-soft">
            An AI for everyday support. It can be wrong, and it isn't a therapist.
          </p>
        </div>
        {messages.length > 0 && (
          <button
            className={quietButton}
            disabled={clearMut.isPending}
            onClick={() => {
              if (window.confirm("Delete this whole conversation? This can't be undone."))
                clearMut.mutate();
            }}
          >
            Clear
          </button>
        )}
      </div>

      <div className="flex-1 space-y-6" aria-live="polite">
        {messages.length === 0 && !sendMut.isPending && (
          <p className="text-sm text-muted-foreground">
            Try "I keep putting off my assignment" or "How do I wind down after work?"
          </p>
        )}
        {messages.map((m) =>
          m.role === "user" ? (
            <UserBubble key={m.id}>{m.content}</UserBubble>
          ) : (
            <div key={m.id} className="max-w-[85%]">
              <p className="whitespace-pre-wrap leading-7">{m.content}</p>
              {!m.is_crisis && (
                <div className="-ml-2 mt-1 flex">
                  {[true, false].map((helpful) => (
                    <button
                      key={String(helpful)}
                      aria-label={helpful ? "Helpful" : "Not helpful"}
                      aria-pressed={m.helpful === helpful}
                      onClick={() => rateMut.mutate({ id: m.id, helpful })}
                      className={`${iconButton} ${m.helpful === helpful ? "bg-raised [&]:text-foreground" : ""}`}
                    >
                      {helpful ? (
                        <ThumbsUp className="h-4 w-4" />
                      ) : (
                        <ThumbsDown className="h-4 w-4" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ),
        )}
        {sendMut.isPending && (
          <>
            <UserBubble>{sendMut.variables}</UserBubble>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
            </p>
          </>
        )}
      </div>

      {crisis && <CrisisResources />}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
        className="sticky bottom-0 -mb-2 flex items-end gap-2 bg-background pb-4 pt-2"
      >
        <textarea
          aria-label="Message"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit();
            }
          }}
          rows={2}
          maxLength={2000}
          placeholder="What's going on?"
          className={`${field} resize-none`}
        />
        <button disabled={!text.trim() || sendMut.isPending} className={primaryButton}>
          Send
        </button>
      </form>
      <div ref={end} />
    </div>
  );
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <p className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-xl bg-raised px-4 py-3 leading-7">
      {children}
    </p>
  );
}
