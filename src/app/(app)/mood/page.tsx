import { requireSession } from "@/lib/auth";
import { saveMoodAction } from "@/lib/actions";
import { addDays, dayIn, formatDay } from "@/lib/date";
import { MOODS, moodMeta } from "@/lib/moods";
import { moodOn, moodsSince } from "@/lib/queries";
import { Card, CardTitle, Empty, PageTitle } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

const WINDOW = 30;

export default async function MoodPage() {
  const { me, partner, settings } = await requireSession();
  const today = dayIn(settings.timezone);
  const start = addDays(today, -(WINDOW - 1));

  const mine = moodOn(me.id, today);
  const theirs = moodOn(partner.id, today);
  const history = moodsSince(start);

  const days = Array.from({ length: WINDOW }, (_, i) => addDays(start, i));
  const byKey = new Map(history.map((m) => [`${m.user_id}:${m.day}`, m]));

  return (
    <div className="space-y-4">
      <PageTitle
        title="How are you today?"
        subtitle="A one-tap check-in, so neither of you has to guess."
      />

      <Card>
        <form action={saveMoodAction} className="space-y-4">
          <div>
            <span className="label">Pick one</span>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {MOODS.map((mood) => (
                <label key={mood.key} className="cursor-pointer">
                  <input
                    type="radio"
                    name="mood"
                    value={mood.key}
                    required
                    defaultChecked={mine?.mood === mood.key}
                    className="peer sr-only"
                  />
                  <span className="flex flex-col items-center gap-1 rounded-xl border border-line bg-black/20 px-2 py-3 text-center transition-colors peer-checked:border-flame peer-checked:bg-flame/15 peer-focus-visible:ring-2 peer-focus-visible:ring-flame">
                    <span className="text-2xl" aria-hidden="true">
                      {mood.emoji}
                    </span>
                    <span className="text-xs text-muted">{mood.label}</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="label" htmlFor="mood-note">
              Anything you want to add?
            </label>
            <input
              id="mood-note"
              name="note"
              maxLength={500}
              defaultValue={mine?.note ?? ""}
              placeholder="Optional — one line is plenty"
              className="field"
            />
          </div>

          <SubmitButton pendingLabel="Saving…">
            {mine ? "Update check-in" : "Check in"}
          </SubmitButton>
        </form>
      </Card>

      <Card>
        <CardTitle emoji={partner.emoji}>{partner.name} today</CardTitle>
        {!theirs ? (
          <Empty>No check-in from {partner.name} yet today.</Empty>
        ) : (
          <div className="flex items-center gap-3">
            <span className="text-3xl" aria-hidden="true">
              {moodMeta(theirs.mood)?.emoji}
            </span>
            <div>
              <p className="font-medium">{moodMeta(theirs.mood)?.label}</p>
              {theirs.note && <p className="text-sm text-muted italic">“{theirs.note}”</p>}
            </div>
          </div>
        )}
      </Card>

      <Card>
        <CardTitle emoji="📅">Last 30 days</CardTitle>
        <div className="space-y-2 overflow-x-auto">
          {[me, partner].map((person) => (
            <div key={person.id} className="flex items-center gap-2">
              <span className="w-20 shrink-0 truncate text-xs text-muted">
                {person.emoji} {person.name}
              </span>
              <div className="flex gap-[3px]">
                {days.map((day) => {
                  const entry = byKey.get(`${person.id}:${day}`);
                  const meta = moodMeta(entry?.mood);
                  return (
                    <span
                      key={day}
                      title={`${formatDay(day)}${meta ? ` — ${meta.label}` : " — no check-in"}`}
                      className="h-5 w-2.5 rounded-[3px] border border-line"
                      style={meta ? { backgroundColor: meta.tint, borderColor: meta.tint } : undefined}
                    />
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-faint">
          {formatDay(start)} → {formatDay(today)}
        </p>
      </Card>
    </div>
  );
}
