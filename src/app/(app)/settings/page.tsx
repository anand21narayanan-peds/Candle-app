import { requireSession } from "@/lib/auth";
import { addCountdownAction, deleteCountdownAction, logoutAction } from "@/lib/actions";
import { dayIn, daysBetween, formatDay } from "@/lib/date";
import { countdowns } from "@/lib/queries";
import { Card, CardTitle, Empty, PageTitle } from "@/components/ui";
import { CoupleSettingsForm, PasscodeForm } from "@/components/SettingsForm";
import { SubmitButton } from "@/components/SubmitButton";

function timezoneOptions(current: string): string[] {
  const supported =
    typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
  const all = supported.length > 0 ? supported : ["UTC"];
  return all.includes(current) ? all : [current, ...all];
}

export default async function SettingsPage() {
  const { me, partner, settings } = await requireSession();
  const today = dayIn(settings.timezone);
  const all = countdowns();

  return (
    <div className="space-y-4">
      <PageTitle title="Settings" subtitle={`Signed in as ${me.emoji} ${me.name}.`} />

      <Card>
        <CardTitle emoji="💞">The two of you</CardTitle>
        <CoupleSettingsForm
          settings={settings}
          me={me}
          timezones={timezoneOptions(settings.timezone)}
        />
        <p className="mt-3 text-xs text-faint">
          {partner.name} can change their own name and passcode from their account.
        </p>
      </Card>

      <Card>
        <CardTitle emoji="⏳">Countdowns</CardTitle>
        <form action={addCountdownAction} className="mb-4 space-y-2">
          <div className="flex gap-2">
            <input
              name="emoji"
              maxLength={8}
              defaultValue="✨"
              aria-label="Emoji"
              className="field w-16 text-center"
            />
            <input
              name="title"
              required
              maxLength={120}
              placeholder="Trip to the coast"
              className="field"
            />
          </div>
          <div className="flex gap-2">
            <input
              type="date"
              name="day"
              required
              defaultValue={today}
              aria-label="Date"
              className="field sm:w-52"
            />
            <SubmitButton pendingLabel="…">Add</SubmitButton>
          </div>
        </form>

        {all.length === 0 ? (
          <Empty>Nothing to count down to yet.</Empty>
        ) : (
          <ul className="space-y-1.5 text-sm">
            {all.map((c) => {
              const away = daysBetween(today, c.day);
              return (
                <li key={c.id} className="flex items-baseline justify-between gap-2">
                  <span className="truncate">
                    <span aria-hidden="true">{c.emoji}</span> {c.title}
                    <span className="ml-1 text-xs text-faint">{formatDay(c.day)}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className={away < 0 ? "text-faint" : "text-flame"}>
                      {away < 0 ? "past" : away === 0 ? "today!" : `${away}d`}
                    </span>
                    <form action={deleteCountdownAction} className="inline">
                      <input type="hidden" name="id" value={c.id} />
                      <button
                        type="submit"
                        aria-label={`Delete ${c.title}`}
                        className="text-faint hover:text-ember"
                      >
                        ✕
                      </button>
                    </form>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <CardTitle emoji="🔐">Your passcode</CardTitle>
        <PasscodeForm />
      </Card>

      <Card>
        <CardTitle emoji="🗄️">Your data</CardTitle>
        <p className="text-sm text-muted">
          Everything lives in one folder on the machine running Candle —{" "}
          <code className="text-flame">data/</code>, holding the database and the
          photos you send each other. Nothing is sent anywhere else. Copy that folder
          and you have a full backup.
        </p>
        <form action={logoutAction} className="mt-4">
          <SubmitButton className="btn btn-ghost" pendingLabel="…">
            Sign out
          </SubmitButton>
        </form>
      </Card>
    </div>
  );
}
