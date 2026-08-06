export type MoodOption = {
  key: string;
  emoji: string;
  label: string;
  /** Used for the 30-day grid. */
  tint: string;
};

export const MOODS: MoodOption[] = [
  { key: "great", emoji: "🤩", label: "Great", tint: "#ffb454" },
  { key: "loved", emoji: "🥰", label: "Loved", tint: "#ff8fab" },
  { key: "happy", emoji: "😊", label: "Happy", tint: "#ffd08a" },
  { key: "calm", emoji: "😌", label: "Calm", tint: "#9fd3a8" },
  { key: "meh", emoji: "😐", label: "Meh", tint: "#9c8c7e" },
  { key: "tired", emoji: "🥱", label: "Tired", tint: "#8ba3c7" },
  { key: "stressed", emoji: "😖", label: "Stressed", tint: "#e2705a" },
  { key: "sad", emoji: "😢", label: "Sad", tint: "#7a86b8" },
  { key: "sick", emoji: "🤒", label: "Sick", tint: "#b48ac7" },
];

export function moodMeta(key: string | null | undefined): MoodOption | null {
  return MOODS.find((m) => m.key === key) ?? null;
}
