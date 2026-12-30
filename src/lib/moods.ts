// `stroke` is the mood's pen mark, drawn in a 32 by 32 box by components/MoodMark.tsx.
export const MOODS = [
  { id: "happy", label: "Happy", valence: 5, stroke: "M5 12.5C7.5 25 24 26 27 11" },
  {
    id: "motivated",
    label: "Motivated",
    valence: 5,
    stroke: "M4 26C8 24 10 15 14 16.5S19 21 27 6M20 6.5 27 6 26.5 13",
  },
  { id: "calm", label: "Calm", valence: 4, stroke: "M4 17C10 14.5 14 18.5 19 17S25 15 28 16" },
  {
    id: "tired",
    label: "Tired",
    valence: 3,
    stroke: "M4 10C13 8.5 11 22 19 23.5 23 24.2 26 23.5 28 24",
  },
  {
    id: "anxious",
    label: "Anxious",
    valence: 2,
    stroke:
      "M3 17C4 11 5.5 11 6.5 17S9 22 10 16 12.5 10 13.5 16 16 23 17 16 19.5 9 20.5 16 23 22 24 16 27 12 29 16",
  },
  {
    id: "stressed",
    label: "Stressed",
    valence: 2,
    stroke:
      "M5 19C4 8 22 3 26 12S16 29 9 23 9 9 18 9 26 21 18 23 8 17 14 13 23 16 19 19 13 18 16 16",
  },
  { id: "sad", label: "Sad", valence: 1, stroke: "M5 23C7 9 25 8 27 24" },
  { id: "angry", label: "Angry", valence: 1, stroke: "M4 21 8 8 11.5 25 16 5 19.5 26 24 8 28 20" },
] as const;

export type MoodId = (typeof MOODS)[number]["id"];
export const MOOD_IDS = MOODS.map((m) => m.id) as [MoodId, ...MoodId[]];

export function moodOf(id: string | null | undefined) {
  return MOODS.find((m) => m.id === id);
}
