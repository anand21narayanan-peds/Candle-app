"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  clearAttempts,
  endSession,
  getSettings,
  hashPasscode,
  isSetUp,
  listUsers,
  lockedOutFor,
  recordFailedAttempt,
  requireSession,
  startSession,
  verifyPasscode,
} from "./auth";
import { db } from "./db";
import { dayIn, isValidDay } from "./date";
import {
  MAX_PHOTOS_PER_NOTE,
  deletePhotoFiles,
  storePhoto,
} from "./photos";
import { questionFor } from "./questions";
import type { ActionResult } from "./types";

const now = () => new Date().toISOString();

function text(form: FormData, key: string, max = 2000): string {
  return String(form.get(key) ?? "").trim().slice(0, max);
}

function id(form: FormData, key = "id"): number {
  return Number(form.get(key));
}

async function today(): Promise<string> {
  return dayIn(getSettings()?.timezone ?? "UTC");
}

function refresh(...paths: string[]) {
  for (const p of paths) revalidatePath(p);
}

/* ------------------------------------------------------------------ */
/* Setup & auth                                                        */
/* ------------------------------------------------------------------ */

export async function setupAction(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  if (isSetUp()) return { ok: false, error: "Candle is already set up." };

  const coupleName = text(form, "coupleName", 60) || "Us";
  const timezone = text(form, "timezone", 60) || "UTC";
  const anniversary = text(form, "anniversary", 10);
  const people = [1, 2].map((n) => ({
    name: text(form, `name${n}`, 40),
    emoji: text(form, `emoji${n}`, 8) || "🕯️",
    passcode: String(form.get(`passcode${n}`) ?? ""),
  }));

  for (const person of people) {
    if (!person.name) return { ok: false, error: "Both names are required." };
    if (person.passcode.length < 4)
      return { ok: false, error: "Each passcode needs at least 4 characters." };
  }
  if (anniversary && !isValidDay(anniversary))
    return { ok: false, error: "That anniversary date doesn't look right." };

  const conn = db();
  conn.transaction(() => {
    conn
      .prepare(
        `INSERT INTO settings (id, couple_name, anniversary, timezone, secret)
         VALUES (1, ?, ?, ?, ?)`,
      )
      .run(
        coupleName,
        anniversary || null,
        timezone,
        crypto.randomBytes(32).toString("hex"),
      );

    const insert = conn.prepare(
      "INSERT INTO users (name, emoji, passcode_hash, created_at) VALUES (?, ?, ?, ?)",
    );
    for (const person of people) {
      insert.run(person.name, person.emoji, hashPasscode(person.passcode), now());
    }
  })();

  redirect("/login");
}

export async function loginAction(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const userId = id(form, "userId");
  const passcode = String(form.get("passcode") ?? "");

  const user = listUsers().find((u) => u.id === userId);
  if (!user) return { ok: false, error: "Pick who you are first." };

  const wait = lockedOutFor(user.id);
  if (wait) return { ok: false, error: `Too many tries. Try again in ${wait}s.` };

  const row = db()
    .prepare("SELECT passcode_hash FROM users WHERE id = ?")
    .get(user.id) as { passcode_hash: string };

  if (!verifyPasscode(passcode, row.passcode_hash)) {
    recordFailedAttempt(user.id);
    return { ok: false, error: "That passcode isn't right." };
  }

  clearAttempts(user.id);
  await startSession(user.id);
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await endSession();
  redirect("/login");
}

export async function changePasscodeAction(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const { me } = await requireSession();
  const current = String(form.get("current") ?? "");
  const next = String(form.get("next") ?? "");

  if (next.length < 4) return { ok: false, error: "New passcode needs 4+ characters." };

  const row = db()
    .prepare("SELECT passcode_hash FROM users WHERE id = ?")
    .get(me.id) as { passcode_hash: string };
  if (!verifyPasscode(current, row.passcode_hash))
    return { ok: false, error: "Current passcode isn't right." };

  db()
    .prepare("UPDATE users SET passcode_hash = ? WHERE id = ?")
    .run(hashPasscode(next), me.id);
  return { ok: true };
}

/* ------------------------------------------------------------------ */
/* Daily question                                                      */
/* ------------------------------------------------------------------ */

export async function saveAnswerAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const body = text(form, "body", 4000);
  if (!body) return;

  const day = await today();
  db()
    .prepare(
      `INSERT INTO answers (user_id, day, question, body, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user_id, day) DO UPDATE SET body = excluded.body`,
    )
    .run(me.id, day, questionFor(day), body, now());

  refresh("/", "/question");
}

/* ------------------------------------------------------------------ */
/* Love notes                                                          */
/* ------------------------------------------------------------------ */

export async function sendNoteAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const body = text(form, "body", 4000);

  const uploads = form
    .getAll("photos")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)
    .slice(0, MAX_PHOTOS_PER_NOTE);

  // A note needs words or pictures — an empty one is just a mis-click.
  if (!body && uploads.length === 0) return;

  const stored = (await Promise.all(uploads.map(storePhoto))).filter(
    (photo) => photo !== null,
  );

  const conn = db();
  conn.transaction(() => {
    const noteId = conn
      .prepare("INSERT INTO notes (author_id, body, created_at) VALUES (?, ?, ?)")
      .run(me.id, body, now()).lastInsertRowid;

    const insert = conn.prepare(
      `INSERT INTO photos (note_id, file, mime, bytes, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    );
    for (const photo of stored) {
      insert.run(noteId, photo.file, photo.mime, photo.bytes, now());
    }
  })();

  refresh("/", "/notes");
}

export async function markNotesReadAction(): Promise<void> {
  const { me } = await requireSession();
  db()
    .prepare("UPDATE notes SET read_at = ? WHERE author_id != ? AND read_at IS NULL")
    .run(now(), me.id);
  refresh("/", "/notes");
}

export async function deleteNoteAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const noteId = id(form);

  const conn = db();
  const note = conn
    .prepare("SELECT id FROM notes WHERE id = ? AND author_id = ?")
    .get(noteId, me.id);
  if (!note) return;

  // Read the filenames before the cascade removes the rows.
  const files = (
    conn.prepare("SELECT file FROM photos WHERE note_id = ?").all(noteId) as {
      file: string;
    }[]
  ).map((row) => row.file);

  conn.prepare("DELETE FROM notes WHERE id = ?").run(noteId);
  await deletePhotoFiles(files);

  refresh("/", "/notes");
}

/* ------------------------------------------------------------------ */
/* Moods                                                               */
/* ------------------------------------------------------------------ */

export async function saveMoodAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const mood = text(form, "mood", 20);
  if (!mood) return;

  db()
    .prepare(
      `INSERT INTO moods (user_id, day, mood, note, created_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (user_id, day) DO UPDATE SET mood = excluded.mood, note = excluded.note`,
    )
    .run(me.id, await today(), mood, text(form, "note", 500) || null, now());
  refresh("/", "/mood");
}

/* ------------------------------------------------------------------ */
/* Shared lists                                                        */
/* ------------------------------------------------------------------ */

export async function addTodoAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const title = text(form, "title", 200);
  const list = text(form, "list", 20) === "grocery" ? "grocery" : "home";
  if (!title) return;

  db()
    .prepare("INSERT INTO todos (list, title, created_by, created_at) VALUES (?, ?, ?, ?)")
    .run(list, title, me.id, now());
  refresh("/", "/lists");
}

export async function toggleTodoAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const todo = db().prepare("SELECT done_at FROM todos WHERE id = ?").get(id(form)) as
    | { done_at: string | null }
    | undefined;
  if (!todo) return;

  db()
    .prepare("UPDATE todos SET done_at = ?, done_by = ? WHERE id = ?")
    .run(todo.done_at ? null : now(), todo.done_at ? null : me.id, id(form));
  refresh("/", "/lists");
}

export async function deleteTodoAction(form: FormData): Promise<void> {
  await requireSession();
  db().prepare("DELETE FROM todos WHERE id = ?").run(id(form));
  refresh("/", "/lists");
}

export async function clearDoneTodosAction(form: FormData): Promise<void> {
  await requireSession();
  db()
    .prepare("DELETE FROM todos WHERE list = ? AND done_at IS NOT NULL")
    .run(text(form, "list", 20) === "grocery" ? "grocery" : "home");
  refresh("/", "/lists");
}

/* ------------------------------------------------------------------ */
/* Date jar                                                            */
/* ------------------------------------------------------------------ */

export async function addDateIdeaAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const title = text(form, "title", 200);
  if (!title) return;

  db()
    .prepare(
      `INSERT INTO date_ideas (title, notes, category, created_by, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      title,
      text(form, "notes", 1000) || null,
      text(form, "category", 20) || "anytime",
      me.id,
      now(),
    );
  refresh("/dates");
}

export async function toggleDateIdeaAction(form: FormData): Promise<void> {
  await requireSession();
  const idea = db()
    .prepare("SELECT done_at FROM date_ideas WHERE id = ?")
    .get(id(form)) as { done_at: string | null } | undefined;
  if (!idea) return;

  db()
    .prepare("UPDATE date_ideas SET done_at = ? WHERE id = ?")
    .run(idea.done_at ? null : now(), id(form));
  refresh("/dates");
}

export async function deleteDateIdeaAction(form: FormData): Promise<void> {
  await requireSession();
  db().prepare("DELETE FROM date_ideas WHERE id = ?").run(id(form));
  refresh("/dates");
}

/* ------------------------------------------------------------------ */
/* Memories                                                            */
/* ------------------------------------------------------------------ */

export async function addMemoryAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const title = text(form, "title", 200);
  const day = text(form, "day", 10);
  if (!title || !isValidDay(day)) return;

  db()
    .prepare(
      `INSERT INTO memories (title, day, body, emoji, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(title, day, text(form, "body", 2000) || null, text(form, "emoji", 8) || "💫", me.id, now());
  refresh("/memories");
}

export async function deleteMemoryAction(form: FormData): Promise<void> {
  await requireSession();
  db().prepare("DELETE FROM memories WHERE id = ?").run(id(form));
  refresh("/memories");
}

/* ------------------------------------------------------------------ */
/* Habits                                                              */
/* ------------------------------------------------------------------ */

export async function addHabitAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const name = text(form, "name", 80);
  if (!name) return;

  db()
    .prepare(
      `INSERT INTO habits (user_id, name, emoji, start_day, created_at)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(me.id, name, text(form, "emoji", 8) || "🎯", await today(), now());
  refresh("/", "/habits");
}

/** Ticks or un-ticks one day. Defaults to today, but past days can be fixed up. */
export async function toggleHabitAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  const habitId = id(form, "habitId");

  // You can only tick your own habits.
  const owned = db()
    .prepare("SELECT id FROM habits WHERE id = ? AND user_id = ?")
    .get(habitId, me.id);
  if (!owned) return;

  const day = text(form, "day", 10);
  const target = isValidDay(day) ? day : await today();
  if (target > (await today())) return; // no ticking the future

  const existing = db()
    .prepare("SELECT id FROM habit_ticks WHERE habit_id = ? AND day = ?")
    .get(habitId, target) as { id: number } | undefined;

  if (existing) {
    db().prepare("DELETE FROM habit_ticks WHERE id = ?").run(existing.id);
  } else {
    db()
      .prepare("INSERT INTO habit_ticks (habit_id, day, created_at) VALUES (?, ?, ?)")
      .run(habitId, target, now());
  }

  refresh("/", "/habits");
}

export async function deleteHabitAction(form: FormData): Promise<void> {
  const { me } = await requireSession();
  db().prepare("DELETE FROM habits WHERE id = ? AND user_id = ?").run(id(form), me.id);
  refresh("/", "/habits");
}

/* ------------------------------------------------------------------ */
/* Countdowns & settings                                               */
/* ------------------------------------------------------------------ */

export async function addCountdownAction(form: FormData): Promise<void> {
  await requireSession();
  const title = text(form, "title", 120);
  const day = text(form, "day", 10);
  if (!title || !isValidDay(day)) return;

  db()
    .prepare("INSERT INTO countdowns (title, day, emoji, created_at) VALUES (?, ?, ?, ?)")
    .run(title, day, text(form, "emoji", 8) || "✨", now());
  refresh("/", "/settings");
}

export async function deleteCountdownAction(form: FormData): Promise<void> {
  await requireSession();
  db().prepare("DELETE FROM countdowns WHERE id = ?").run(id(form));
  refresh("/", "/settings");
}

export async function updateSettingsAction(
  _prev: ActionResult | null,
  form: FormData,
): Promise<ActionResult> {
  const { me } = await requireSession();
  const anniversary = text(form, "anniversary", 10);
  if (anniversary && !isValidDay(anniversary))
    return { ok: false, error: "That anniversary date doesn't look right." };

  const conn = db();
  conn
    .prepare("UPDATE settings SET couple_name = ?, anniversary = ?, timezone = ? WHERE id = 1")
    .run(
      text(form, "coupleName", 60) || "Us",
      anniversary || null,
      text(form, "timezone", 60) || "UTC",
    );

  const name = text(form, "name", 40);
  const emoji = text(form, "emoji", 8);
  if (name) conn.prepare("UPDATE users SET name = ?, emoji = ? WHERE id = ?").run(name, emoji || "🕯️", me.id);

  refresh("/", "/settings");
  return { ok: true };
}
