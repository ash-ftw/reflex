// Crisis screening and AI output guardrails. Pure functions, tested in tests/safety.test.ts.

// Tuned for high recall: showing helplines unnecessarily costs far less than
// missing someone at risk, so ambiguous phrases ("jump off") count as a match.
const CRISIS_PATTERNS: RegExp[] = [
  /\bsuicid(e|al)\b/,
  /\bkill(ing)?\s+(myself|me)\b/,
  /\b(end|ending|take|taking)\s+my\s+(own\s+)?life\b/,
  /\b(end|ending)\s+it(\s+all)?\b/,
  /\b(want|wanna|going|ready|wish\s+i\s+(was|were|could))\s+(to\s+)?(die|dead|be\s+dead)\b/,
  /\bwanna\s+die\b/,
  /\bself[\s-]?harm(ing|ed)?\b/,
  /\b(cut|cutting|hurt|hurting|harm|harming|hang|hanging)\s+myself\b/,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living|go(ing)?\s+on)\b/,
  /\b(don't|do\s+not|dont)\s+want\s+to\s+(live|be\s+alive|exist|wake\s+up|be\s+here\s+anymore)\b/,
  /\b(better\s+off|everyone.+better)\s+(without\s+me|dead)\b/,
  /\bcan(')?t\s+(go\s+on|do\s+this\s+anymore|take\s+it\s+anymore)\b/,
  /\b(overdos(e|ing)|jump\s+off)\b/,
];

export function detectCrisis(text: string): boolean {
  // Phones type curly apostrophes, which would otherwise dodge the patterns.
  const normalized = text.toLowerCase().replace(/[\u2018\u2019\u02bc`]/g, "'");
  return CRISIS_PATTERNS.some((re) => re.test(normalized));
}

export const CRISIS_SUMMARY =
  "What you shared sounds really heavy, and we don't want you to face it alone.";
export const CRISIS_INSIGHT =
  "A trained human is better equipped than Reflex for this moment. The resources here are free and confidential.";

const CONDITIONS =
  "(depression|depressive|bipolar|anxiety disorder|ptsd|adhd|ocd|schizophreni\\w*|personality disorder|eating disorder|psychosis)";
const GUARDRAIL_PATTERNS: RegExp[] = [
  // Diagnosis
  new RegExp(
    `\\byou\\s+(probably\\s+|likely\\s+|clearly\\s+|may\\s+|might\\s+)?(have|are\\s+suffering\\s+from|suffer\\s+from)\\s+(\\w+\\s+){0,3}${CONDITIONS}`,
    "i",
  ),
  /\b(i|we)\s+(can\s+)?diagnos(e|ed)\b/i,
  // Medication advice
  /\b(start|stop|try|increase|decrease|reduce|skip)\s+(taking\s+)?(your\s+|an?\s+|the\s+)?(\w+\s+)?(medications?|meds|antidepressants?|ssris?|dos(e|age)|sertraline|fluoxetine|prozac|zoloft|xanax|lithium)\b/i,
  /\b\d+\s?mg\b/i,
];

/** True when model output strays into diagnosis or medication advice. */
export function violatesGuardrails(text: string): boolean {
  return GUARDRAIL_PATTERNS.some((re) => re.test(text));
}
