import { requireSession } from "@/lib/auth";
import { addHabitAction, deleteHabitAction, toggleHabitAction } from "@/lib/actions";
import {
  addDays,
  dayIn,
  formatDay,
  startOfMonth,
  startOfWeek,
  startOfYear,
} from "@/lib/date";
import { currentStreak, rateFor } from "@/lib/habits";
import { habitsOf, ticksSince } from "@/lib/queries";
import { Card, CardTitle, Empty, PageTitle } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import type { Habit, HabitRate } from "@/lib/types";

/** Days of history shown as tappable dots under each habit. */
const STRIP = 14;

function Percent({ label, rate }: { label: string; rate: HabitRate }) {
  return (
    <div className="rounded-xl border border-line bg-black/20 px-2 py-2 text-center">
      <div className="text-xl leading-tight font-semibold text-flame">
        {rate.percent === null ? "—" : `${rate.percent}%`}
      </div>
      <div className="text-[0.7rem] text-muted">{label}</div>
      <div className="text-[0.65rem] text-faint">
        {rate.done}/{rate.possible} days
      </div>
    </div>
  );
}

function HabitBlock({
  habit,
  today,
  ticks,
}: {
  habit: Habit;
  today: string;
  ticks: Set<string>;
}) {
  const doneToday = ticks.has(today);
  const streak = currentStreak(today, ticks);
  const strip = Array.from({ length: STRIP }, (_, i) => addDays(today, i - (STRIP - 1)));

  return (
    <Card>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-medium">
            <span aria-hidden="true">{habit.emoji}</span> {habit.name}
          </h2>
          <p className="text-xs text-faint">
            since {formatDay(habit.start_day)}
            {streak > 0 && ` · ${streak} day streak 🔥`}
          </p>
        </div>
        <form action={deleteHabitAction}>
          <input type="hidden" name="id" value={habit.id} />
          <button
            type="submit"
            aria-label={`Delete ${habit.name}`}
            className="text-sm text-faint hover:text-ember"
          >
            ✕
          </button>
        </form>
      </div>

      <form action={toggleHabitAction} className="mb-4">
        <input type="hidden" name="habitId" value={habit.id} />
        <input type="hidden" name="day" value={today} />
        <button
          type="submit"
          className={`btn w-full ${doneToday ? "btn-ghost" : "btn-primary"}`}
        >
          {doneToday ? "✓ Done today — undo" : "Tick today"}
        </button>
      </form>

      <div className="mb-4 grid grid-cols-3 gap-2">
        <Percent label="this week" rate={rateFor(habit, startOfWeek(today), today, ticks)} />
        <Percent label="this month" rate={rateFor(habit, startOfMonth(today), today, ticks)} />
        <Percent label="this year" rate={rateFor(habit, startOfYear(today), today, ticks)} />
      </div>

      <div>
        <p className="label">Last {STRIP} days — tap to fix a missed one</p>
        <div className="flex gap-1">
          {strip.map((day) => {
            const ticked = ticks.has(day);
            const before = day < habit.start_day;
            return (
              <form key={day} action={toggleHabitAction} className="flex-1">
                <input type="hidden" name="habitId" value={habit.id} />
                <input type="hidden" name="day" value={day} />
                <button
                  type="submit"
                  disabled={before}
                  title={`${formatDay(day, { weekday: "short" })}${
                    before ? " — before you started" : ticked ? " — done" : " — missed"
                  }`}
                  className={`h-7 w-full rounded-md border text-xs ${
                    before
                      ? "border-line/50 opacity-30"
                      : ticked
                        ? "border-flame bg-flame/70"
                        : "border-line bg-black/20 hover:border-flame"
                  }`}
                >
                  <span className="sr-only">{day}</span>
                </button>
              </form>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

export default async function HabitsPage() {
  const { me, partner, settings } = await requireSession();
  const today = dayIn(settings.timezone);

  const mine = habitsOf(me.id);
  const theirs = habitsOf(partner.id);
  const ticks = ticksSince(startOfYear(today));
  const daysFor = (habit: Habit) => ticks.get(habit.id) ?? new Set<string>();

  return (
    <div className="space-y-4">
      <PageTitle
        title="Habits"
        subtitle="Tick the day, watch the percentage. Days before you started don't count against you, and neither do days that haven't happened yet."
      />

      <Card>
        <CardTitle emoji="➕">Add a habit</CardTitle>
        <form action={addHabitAction} className="flex gap-2">
          <input
            name="emoji"
            maxLength={8}
            defaultValue="🎯"
            aria-label="Emoji"
            className="field w-16 text-center"
          />
          <input
            name="name"
            required
            maxLength={80}
            placeholder="Read before bed"
            className="field"
          />
          <SubmitButton pendingLabel="…">Add</SubmitButton>
        </form>
      </Card>

      {mine.length === 0 ? (
        <Empty>No habits yet. Add the one you keep meaning to start.</Empty>
      ) : (
        mine.map((habit) => (
          <HabitBlock key={habit.id} habit={habit} today={today} ticks={daysFor(habit)} />
        ))
      )}

      {theirs.length > 0 && (
        <Card>
          <CardTitle emoji={partner.emoji}>{partner.name}&apos;s habits</CardTitle>
          <ul className="space-y-2 text-sm">
            {theirs.map((habit) => {
              const days = daysFor(habit);
              const week = rateFor(habit, startOfWeek(today), today, days);
              return (
                <li key={habit.id} className="flex items-baseline justify-between gap-2">
                  <span className="truncate">
                    <span aria-hidden="true">{habit.emoji}</span> {habit.name}
                    <span className="ml-1.5 text-xs text-faint">
                      {days.has(today) ? "done today" : "not yet today"}
                    </span>
                  </span>
                  <span className="shrink-0 text-flame">
                    {week.percent === null ? "—" : `${week.percent}%`}
                    <span className="ml-1 text-xs text-faint">this week</span>
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
