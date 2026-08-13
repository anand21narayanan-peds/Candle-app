import { daysBetween } from "./date";
import type { Habit, HabitRate } from "./types";

/**
 * What share of the eligible days in a period a habit was ticked.
 *
 * Two deliberate choices, both so the number is honest rather than
 * discouraging:
 *
 *   - Days that haven't happened yet never count against you. On a Wednesday,
 *     "this week" is measured over three days, not seven.
 *   - Days before the habit existed don't count either, so a habit started
 *     yesterday doesn't open on 3%.
 */
export function rateFor(
  habit: Habit,
  from: string,
  today: string,
  tickedDays: Set<string>,
): HabitRate {
  const start = from > habit.start_day ? from : habit.start_day;
  const possible = daysBetween(start, today) + 1;

  if (possible <= 0) return { done: 0, possible: 0, percent: null };

  let done = 0;
  for (const day of tickedDays) {
    if (day >= start && day <= today) done += 1;
  }

  return { done, possible, percent: Math.round((done / possible) * 100) };
}

/** Consecutive ticked days ending today (or yesterday, if today is still open). */
export function currentStreak(today: string, tickedDays: Set<string>): number {
  const yesterday = new Date(`${today}T00:00:00Z`);
  yesterday.setUTCDate(yesterday.getUTCDate() - 1);

  let cursor = tickedDays.has(today) ? today : yesterday.toISOString().slice(0, 10);
  let streak = 0;

  while (tickedDays.has(cursor)) {
    streak += 1;
    const previous = new Date(`${cursor}T00:00:00Z`);
    previous.setUTCDate(previous.getUTCDate() - 1);
    cursor = previous.toISOString().slice(0, 10);
  }

  return streak;
}
