import Link from "next/link";
import { requireSession } from "@/lib/auth";
import { sendNoteAction } from "@/lib/actions";
import { dayIn, daysBetween, formatDay, nextAnniversary, timeAgo } from "@/lib/date";
import { moodMeta } from "@/lib/moods";
import { questionFor } from "@/lib/questions";
import {
  answersOn,
  moodOn,
  openTodoCount,
  recentNotes,
  sharedStreak,
  unreadNotesFor,
  upcomingCountdowns,
} from "@/lib/queries";
import { Card, CardTitle, Empty, Stat } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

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
  const latestNote = recentNotes(1)[0] ?? null;
  const streak = sharedStreak(today);
  const openTodos = openTodoCount();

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

      {/* Today's question */}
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
        {/* Moods */}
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

        {/* Lists + countdowns */}
        <Card>
          <CardTitle emoji="✅" href="/lists" action="Open lists">
            Together to-do
          </CardTitle>
          <p className="text-sm text-muted">
            {openTodos === 0
              ? "Nothing on the list. Enjoy it."
              : `${openTodos} thing${openTodos === 1 ? "" : "s"} still open.`}
          </p>

          <div className="mt-4">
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
          </div>
        </Card>
      </div>

      {/* Quick note */}
      <Card>
        <CardTitle emoji="💌" href="/notes" action={unread > 0 ? `${unread} new` : "Open"}>
          Leave {partner.name} a note
        </CardTitle>
        {latestNote && (
          <div className="mb-3 rounded-xl border border-line bg-black/20 px-3 py-2 text-sm">
            <span className="text-faint">
              {latestNote.author_id === me.id ? "You" : partner.name} ·{" "}
              {timeAgo(latestNote.created_at)}
            </span>
            <p className="mt-1 line-clamp-2">{latestNote.body}</p>
          </div>
        )}
        <form action={sendNoteAction} className="flex flex-col gap-2 sm:flex-row">
          <input
            name="body"
            className="field"
            placeholder="Thinking of you…"
            maxLength={4000}
            required
          />
          <SubmitButton pendingLabel="Sending…">Send</SubmitButton>
        </form>
      </Card>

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
