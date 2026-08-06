import { requireSession } from "@/lib/auth";
import { saveAnswerAction } from "@/lib/actions";
import { dayIn, formatDay, timeAgo } from "@/lib/date";
import { questionFor } from "@/lib/questions";
import { answerArchive, answersOn, sharedStreak } from "@/lib/queries";
import { Card, CardTitle, Empty, PageTitle } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import type { Answer } from "@/lib/types";

export default async function QuestionPage() {
  const { me, partner, settings } = await requireSession();
  const today = dayIn(settings.timezone);
  const streak = sharedStreak(today);

  const todays = answersOn(today);
  const mine = todays.find((a) => a.user_id === me.id);
  const theirs = todays.find((a) => a.user_id === partner.id);

  const archive = new Map<string, Answer[]>();
  for (const answer of answerArchive(60)) {
    if (answer.day === today) continue;
    const bucket = archive.get(answer.day) ?? [];
    bucket.push(answer);
    archive.set(answer.day, bucket);
  }

  return (
    <div className="space-y-4">
      <PageTitle
        title="Today's question"
        subtitle={
          streak > 0
            ? `You've both answered ${streak} day${streak === 1 ? "" : "s"} in a row.`
            : "One question a day. You see their answer once you've written yours."
        }
      />

      <Card>
        <p className="font-serif text-xl leading-snug">{questionFor(today)}</p>
        <p className="mt-1 text-xs text-faint">{formatDay(today, { weekday: "long" })}</p>

        <form action={saveAnswerAction} className="mt-4 space-y-3">
          <label className="label" htmlFor="answer">
            {mine ? "Your answer (edit any time today)" : "Your answer"}
          </label>
          <textarea
            id="answer"
            name="body"
            rows={5}
            required
            maxLength={4000}
            defaultValue={mine?.body ?? ""}
            placeholder="No wrong answers. Ramble a little."
            className="field resize-y"
          />
          <SubmitButton pendingLabel="Saving…">{mine ? "Update" : "Save answer"}</SubmitButton>
        </form>
      </Card>

      <Card>
        <CardTitle emoji={partner.emoji}>{partner.name}&apos;s answer</CardTitle>
        {!theirs ? (
          <Empty>
            {partner.name} hasn&apos;t answered yet today. You&apos;ll see it here the
            moment they do.
          </Empty>
        ) : !mine ? (
          <div className="relative overflow-hidden rounded-xl border border-line bg-black/20 px-4 py-6">
            <p
              aria-hidden="true"
              className="line-clamp-3 text-sm text-muted blur-[6px] select-none"
            >
              {theirs.body}
            </p>
            <p className="mt-4 text-center text-sm text-flame">
              🔒 Answer first to unlock {partner.name}&apos;s reply.
            </p>
          </div>
        ) : (
          <>
            <p className="leading-relaxed whitespace-pre-wrap">{theirs.body}</p>
            <p className="mt-2 text-xs text-faint">{timeAgo(theirs.created_at)}</p>
          </>
        )}
      </Card>

      <div>
        <h2 className="mt-8 mb-3 text-sm font-semibold tracking-wide text-muted uppercase">
          Past questions
        </h2>
        {archive.size === 0 ? (
          <Empty>Your archive fills up as the days go by.</Empty>
        ) : (
          <div className="space-y-3">
            {[...archive.entries()].map(([day, entries]) => (
              <Card key={day}>
                <p className="text-xs text-faint">{formatDay(day, { weekday: "short" })}</p>
                <p className="mt-1 font-serif text-base">{entries[0].question}</p>
                <ul className="mt-3 space-y-3">
                  {entries.map((entry) => {
                    const author = entry.user_id === me.id ? me : partner;
                    return (
                      <li key={entry.id} className="text-sm">
                        <span className="text-flame">
                          {author.emoji} {author.name}
                        </span>
                        <p className="mt-0.5 whitespace-pre-wrap text-ink/90">
                          {entry.body}
                        </p>
                      </li>
                    );
                  })}
                </ul>
                {entries.length === 1 && (
                  <p className="mt-2 text-xs text-faint">
                    Only one of you answered that day.
                  </p>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
