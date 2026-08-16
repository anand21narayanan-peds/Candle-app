import "server-only";
import { db } from "./db";
import { addDays } from "./date";
import type {
  Answer,
  Countdown,
  DateIdea,
  Habit,
  Memory,
  Mood,
  Note,
  Photo,
  Todo,
} from "./types";

/* ---------------------------- daily question ---------------------------- */

export function answersOn(day: string): Answer[] {
  return db().prepare("SELECT * FROM answers WHERE day = ?").all(day) as Answer[];
}

export function answerArchive(limit = 60): Answer[] {
  return db()
    .prepare("SELECT * FROM answers ORDER BY day DESC, user_id LIMIT ?")
    .all(limit * 2) as Answer[];
}

/**
 * Consecutive days, counting back from today, on which both of you answered.
 * Today still being open doesn't break the streak — yesterday is the anchor.
 */
export function sharedStreak(today: string): number {
  const rows = db()
    .prepare(
      `SELECT day FROM answers
       GROUP BY day HAVING COUNT(DISTINCT user_id) = 2
       ORDER BY day DESC LIMIT 400`,
    )
    .all() as { day: string }[];

  const complete = new Set(rows.map((r) => r.day));
  let cursor = complete.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (complete.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

/* -------------------------------- notes --------------------------------- */

export function recentNotes(limit = 100): Note[] {
  return db()
    .prepare("SELECT * FROM notes ORDER BY created_at DESC LIMIT ?")
    .all(limit) as Note[];
}

export function unreadNotesFor(userId: number): number {
  const row = db()
    .prepare("SELECT COUNT(*) AS n FROM notes WHERE author_id != ? AND read_at IS NULL")
    .get(userId) as { n: number };
  return row.n;
}

/** Photos for a set of notes, keyed by note id. */
export function photosFor(noteIds: number[]): Map<number, Photo[]> {
  if (noteIds.length === 0) return new Map();

  const rows = db()
    .prepare(
      `SELECT * FROM photos
       WHERE note_id IN (${noteIds.map(() => "?").join(",")})
       ORDER BY id`,
    )
    .all(...noteIds) as Photo[];

  const byNote = new Map<number, Photo[]>();
  for (const photo of rows) {
    byNote.set(photo.note_id, [...(byNote.get(photo.note_id) ?? []), photo]);
  }
  return byNote;
}

/* -------------------------------- moods --------------------------------- */

export function moodOn(userId: number, day: string): Mood | null {
  return (db()
    .prepare("SELECT * FROM moods WHERE user_id = ? AND day = ?")
    .get(userId, day) ?? null) as Mood | null;
}

export function moodsSince(day: string): Mood[] {
  return db()
    .prepare("SELECT * FROM moods WHERE day >= ? ORDER BY day DESC")
    .all(day) as Mood[];
}

/* -------------------------------- lists --------------------------------- */

export function todosIn(list: string): Todo[] {
  return db()
    .prepare(
      `SELECT * FROM todos WHERE list = ?
       ORDER BY done_at IS NOT NULL, COALESCE(done_at, created_at) DESC`,
    )
    .all(list) as Todo[];
}

/* ------------------------------ date ideas ------------------------------ */

export function dateIdeas(): DateIdea[] {
  return db()
    .prepare("SELECT * FROM date_ideas ORDER BY done_at IS NOT NULL, created_at DESC")
    .all() as DateIdea[];
}

/* ------------------------------- memories ------------------------------- */

export function memories(): Memory[] {
  return db().prepare("SELECT * FROM memories ORDER BY day DESC").all() as Memory[];
}

/* -------------------------------- habits -------------------------------- */

export function habitsOf(userId: number): Habit[] {
  return db()
    .prepare("SELECT * FROM habits WHERE user_id = ? ORDER BY created_at")
    .all(userId) as Habit[];
}

/**
 * Every tick since `from`, keyed by habit. One query covers both people and
 * all three periods — the year window is the widest anything needs.
 */
export function ticksSince(from: string): Map<number, Set<string>> {
  const rows = db()
    .prepare("SELECT habit_id, day FROM habit_ticks WHERE day >= ?")
    .all(from) as { habit_id: number; day: string }[];

  const byHabit = new Map<number, Set<string>>();
  for (const row of rows) {
    const days = byHabit.get(row.habit_id) ?? new Set<string>();
    days.add(row.day);
    byHabit.set(row.habit_id, days);
  }
  return byHabit;
}

/* ------------------------------ countdowns ------------------------------ */

export function countdowns(): Countdown[] {
  return db().prepare("SELECT * FROM countdowns ORDER BY day").all() as Countdown[];
}

export function upcomingCountdowns(today: string): Countdown[] {
  return db()
    .prepare("SELECT * FROM countdowns WHERE day >= ? ORDER BY day")
    .all(today) as Countdown[];
}
