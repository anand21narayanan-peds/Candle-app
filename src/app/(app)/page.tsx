import Link from "next/link";
import { requireSession } from "@/lib/auth";
import {
  addTodoAction,
  sendNoteAction,
  toggleHabitAction,
  toggleTodoAction,
} from "@/lib/actions";
import {
  dayIn,
  daysBetween,
  formatDay,
  nextAnniversary,
  startOfYear,
  timeAgo,
} from "@/lib/date";
import { moodMeta } from "@/lib/moods";
import { questionFor } from "@/lib/questions";
import {
  answersOn,
  habitsOf,
  moodOn,
  photosFor,
  recentNotes,
  sharedStreak,
  ticksSince,
  todosIn,
  unreadNotesFor,
  upcomingCountdowns,
} from "@/lib/queries";
import { Card, CardTitle, Empty, Stat } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import { PhotoGrid } from "@/components/PhotoGrid";
import { PhotoPicker } from "@/components/PhotoPicker";
import { MAX_PHOTOS_PER_NOTE } from "@/lib/photos";

/** How much of each list the home page shows before sending you to its page. */
const NOTES_SHOWN = 3;
const TODOS_SHOWN = 5;

function greeting(timezone: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      hour12: false,
    }).format(new Date()),
  );
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function HomePage() {
  const { me, partner, settings } = await requireSession();
  const today = dayIn(settings.timezone);

  const answers = answersOn(today);
  const myAnswer = answers.find((a) => a.user_id === me.id);
  const theirAnswer = answers.find((a) => a.user_id === partner.id);

  const myMood = moodMeta(moodOn(me.id, today)?.mood);
  const theirMoodRow = moodOn(partner.id, today);
  const theirMood = moodMeta(theirMoodRow?.mood);

  const unread = unreadNotesFor(me.id);
  const notes = recentNotes(NOTES_SHOWN);
  const notePhotos = photosFor(notes.map((note) => note.id));
  const streak = sharedStreak(today);

  const openTodos = todosIn("home").filter((t) => !t.done_at);

  const myHabits = habitsOf(me.id);
  const habitTicks = myHabits.length > 0 ? ticksSince(startOfYear(today)) : new Map();

  const upcoming = upcomingCountdowns(today).slice(0, 3);
  const anniversaryIn = settings.anniversary
    ? daysBetween(today, nextAnniversary(settings.anniversary, today))
    : null;
  const daysTogether = settings.anniversary
    ? daysBetween(settings.anniversary, today) + 1
    : null;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-serif text-2xl">
          {greeting(settings.timezone)}, {me.name}.
        </h1>
        <p className="mt-1 text-sm text-muted">
          {formatDay(today, { weekday: "long" })}
        </p>
      </div>

      {/* The reason the app exists — first thing on the page, always. */}
      <Card className="border-rose/30">
        <CardTitle emoji="💌" href="/notes" action={unread > 0 ? `${unread} new` : "All notes"}>
          Leave {partner.name} a note
        </CardTitle>

        <form action={sendNoteAction} className="space-y-2">
          <input
            name="body"
            className="field"
            placeholder="Thinking of you…"
            maxLength={4000}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PhotoPicker max={MAX_PHOTOS_PER_NOTE} />
            <SubmitButton pendingLabel="Sending…">Send</SubmitButton>
          </div>
        </form>

        {notes.length > 0 && (
          <ul className="mt-3 space-y-2">
            {notes.map((note) => {
              const mine = note.author_id === me.id;
              return (
                <li
                  key={note.id}
                  className="rounded-xl border border-line bg-black/20 px-3 py-2 text-sm"
                >
                  <span className="text-xs text-faint">
                    {mine ? "You" : partner.name} · {timeAgo(note.created_at)}
                  </span>
                  {!mine && !note.read_at && (
                    <span className="ml-1.5 rounded-full bg-rose px-1.5 text-[0.65rem] font-bold text-bg">
                      new
                    </span>
                  )}
                  {note.body && <p className="mt-0.5 line-clamp-2">{note.body}</p>}
                  <PhotoGrid
                    photos={notePhotos.get(note.id) ?? []}
                    alt={mine ? "Photo you sent" : `Photo from ${partner.name}`}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Second: the list you both actually run the house from. */}
      <Card>
        <CardTitle emoji="✅" href="/lists" action="All lists">
          Together to-do
        </CardTitle>

        {openTodos.length === 0 ? (
          <Empty>Nothing on the list. Enjoy it.</Empty>
        ) : (
          <ul className="mb-3 space-y-1">
            {openTodos.slice(0, TODOS_SHOWN).map((todo) => (
              <li key={todo.id}>
                <form
                  action={toggleTodoAction}
                  className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-white/[0.03]"
                >
                  <input type="hidden" name="id" value={todo.id} />
                  <button
                    type="submit"
                    aria-label={`Complete ${todo.title}`}
                    className="h-5 w-5 shrink-0 rounded-md border border-line hover:border-flame"
                  />
                  <span className="text-sm">{todo.title}</span>
                </form>
              </li>
            ))}
            {openTodos.length > TODOS_SHOWN && (
              <li className="px-1 pt-1 text-xs text-faint">
                and {openTodos.length - TODOS_SHOWN} more…
              </li>
            )}
          </ul>
        )}

        <form action={addTodoAction} className="flex gap-2">
          <input type="hidden" name="list" value="home" />
          <input
            name="title"
            className="field"
            placeholder="Add something…"
            maxLength={200}
            required
          />
          <SubmitButton pendingLabel="…">Add</SubmitButton>
        </form>
      </Card>

      {/* Third: the other thing that only works if you're asked daily. */}
      {myHabits.length > 0 && (
        <Card>
          <CardTitle emoji="🎯" href="/habits" action="All habits">
            Today&apos;s habits
          </CardTitle>
          <ul className="space-y-1">
            {myHabits.map((habit) => {
              const done = (habitTicks.get(habit.id) ?? new Set()).has(today);
              return (
                <li key={habit.id}>
                  <form
                    action={toggleHabitAction}
                    className="flex items-center gap-2 rounded-lg px-1 py-1 hover:bg-white/[0.03]"
                  >
                    <input type="hidden" name="habitId" value={habit.id} />
                    <input type="hidden" name="day" value={today} />
                    <button
                      type="submit"
                      aria-label={
                        done ? `Undo ${habit.name}` : `Tick ${habit.name} for today`
                      }
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs ${
                        done
                          ? "border-flame bg-flame/25 text-flame"
                          : "border-line hover:border-flame"
                      }`}
                    >
                      {done ? "✓" : ""}
                    </button>
                    <span className={`text-sm ${done ? "text-faint" : ""}`}>
                      <span aria-hidden="true">{habit.emoji}</span> {habit.name}
                    </span>
                  </form>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      {/* Everything else. */}
      <Card>
        <CardTitle emoji="💬" href="/question" action={myAnswer ? "See both" : "Answer"}>
          Today&apos;s question
        </CardTitle>
        <p className="font-serif text-lg leading-snug">{questionFor(today)}</p>
        <p className="mt-3 text-sm text-muted">
          {myAnswer && theirAnswer ? (
            <>You both answered today. 🕯️</>
          ) : myAnswer ? (
            <>You answered — waiting on {partner.name}.</>
          ) : theirAnswer ? (
            <>
              <span className="text-flame">{partner.name} answered.</span> Write yours to
              unlock it.
            </>
          ) : (
            <>Neither of you has answered yet.</>
          )}
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardTitle emoji="🌤️" href="/mood" action={myMood ? "Change" : "Check in"}>
            How you two are
          </CardTitle>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <span className="text-xl" aria-hidden="true">
                {myMood?.emoji ?? "➕"}
              </span>
              <span className="text-muted">
                You: {myMood ? myMood.label.toLowerCase() : "not checked in"}
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="text-xl" aria-hidden="true">
                {theirMood?.emoji ?? "…"}
              </span>
              <span className="text-muted">
                {partner.name}:{" "}
                {theirMood ? theirMood.label.toLowerCase() : "not checked in"}
              </span>
            </li>
          </ul>
          {theirMoodRow?.note && (
            <p className="mt-3 text-sm text-ink/90 italic">“{theirMoodRow.note}”</p>
          )}
        </Card>

        <Card>
          <CardTitle emoji="⏳" href="/settings" action="Edit">
            Counting down
          </CardTitle>
          {upcoming.length === 0 ? (
            <p className="text-sm text-faint">Nothing on the horizon yet.</p>
          ) : (
            <ul className="space-y-1.5 text-sm">
              {upcoming.map((c) => {
                const away = daysBetween(today, c.day);
                return (
                  <li key={c.id} className="flex items-baseline justify-between gap-2">
                    <span className="truncate">
                      <span aria-hidden="true">{c.emoji}</span> {c.title}
                    </span>
                    <span className="shrink-0 text-flame">
                      {away === 0 ? "today!" : `${away}d`}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat
          value={daysTogether !== null ? daysTogether.toLocaleString() : "—"}
          label="days together"
        />
        <Stat value={streak} label="day streak" hint="both answered" />
        <Stat
          value={anniversaryIn !== null ? anniversaryIn : "—"}
          label="days to"
          hint="anniversary"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardTitle emoji="🌙" href="/dates">
            Date jar
          </CardTitle>
          <p className="text-sm text-muted">
            Out of ideas? Pull one at random and just go.
          </p>
        </Card>
        <Card>
          <CardTitle emoji="📸" href="/memories">
            Memories
          </CardTitle>
          <p className="text-sm text-muted">
            The running list of days worth keeping.
          </p>
        </Card>
      </div>

      {!settings.anniversary && (
        <Empty>
          Add your anniversary in{" "}
          <Link href="/settings" className="text-flame hover:underline">
            settings
          </Link>{" "}
          to start counting days.
        </Empty>
      )}
    </div>
  );
}
