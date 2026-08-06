export type User = {
  id: number;
  name: string;
  emoji: string;
  created_at: string;
};

export type Settings = {
  id: 1;
  couple_name: string;
  anniversary: string | null;
  timezone: string;
};

export type Answer = {
  id: number;
  user_id: number;
  day: string;
  question: string;
  body: string;
  created_at: string;
};

export type Note = {
  id: number;
  author_id: number;
  body: string;
  created_at: string;
  read_at: string | null;
};

export type Mood = {
  id: number;
  user_id: number;
  day: string;
  mood: string;
  note: string | null;
  created_at: string;
};

export type Todo = {
  id: number;
  list: "home" | "grocery";
  title: string;
  done_at: string | null;
  created_by: number;
  done_by: number | null;
  created_at: string;
};

export type DateIdea = {
  id: number;
  title: string;
  notes: string | null;
  category: string;
  created_by: number;
  done_at: string | null;
  created_at: string;
};

export type Memory = {
  id: number;
  title: string;
  day: string;
  body: string | null;
  emoji: string;
  created_by: number;
  created_at: string;
};

export type Countdown = {
  id: number;
  title: string;
  day: string;
  emoji: string;
  created_at: string;
};

export type ActionResult = { ok: true } | { ok: false; error: string };
