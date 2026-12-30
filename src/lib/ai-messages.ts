import type { AiFailure } from "./ai.server";

export const AI_FAILURE_MESSAGE: Record<AiFailure, string> = {
  no_consent: "AI features are off. You can turn them on in Settings.",
  limit: "You've reached today's AI limit. It resets at midnight UTC.",
  unavailable: "Reflex can't reach its AI right now. What you wrote is saved. Try again shortly.",
};
