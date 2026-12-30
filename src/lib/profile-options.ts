export const AGE_RANGES = ["18-24", "25-34", "35-44", "45-54", "55+"];
export const STYLES = [
  { id: "supportive", label: "Warm & supportive", body: "Gentle tone, validating language." },
  { id: "direct", label: "Direct & practical", body: "Brief, focused on actions." },
  { id: "playful", label: "Playful & light", body: "Encouraging with a sense of humor." },
  { id: "adaptive", label: "Adaptive", body: "Matches its tone to what you write each time." },
] as const;
export type StyleId = (typeof STYLES)[number]["id"];
export const STYLE_IDS = STYLES.map((s) => s.id) as [StyleId, ...StyleId[]];
export const GOALS = [
  "Reduce stress",
  "Improve focus",
  "Build confidence",
  "Better emotional regulation",
  "Sleep better",
  "Stay motivated",
];
