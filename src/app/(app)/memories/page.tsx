import { requireSession } from "@/lib/auth";
import { addMemoryAction, deleteMemoryAction } from "@/lib/actions";
import { dayIn, formatDay } from "@/lib/date";
import { memories } from "@/lib/queries";
import { Card, CardTitle, Empty, PageTitle } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import type { Memory } from "@/lib/types";

export default async function MemoriesPage() {
  const { me, partner, settings } = await requireSession();
  const today = dayIn(settings.timezone);
  const all = memories();

  const byYear = new Map<string, Memory[]>();
  for (const memory of all) {
    const year = memory.day.slice(0, 4);
    byYear.set(year, [...(byYear.get(year) ?? []), memory]);
  }

  return (
    <div className="space-y-4">
      <PageTitle
        title="Memories"
        subtitle="The days you'll want to be able to point at years from now."
      />

      <Card>
        <CardTitle emoji="➕">Add a memory</CardTitle>
        <form action={addMemoryAction} className="space-y-3">
          <div className="flex gap-2">
            <input
              name="emoji"
              maxLength={8}
              defaultValue="💫"
              aria-label="Emoji"
              className="field w-16 text-center"
            />
            <input
              name="title"
              required
              maxLength={200}
              placeholder="The night the power went out"
              className="field"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="date"
              name="day"
              required
              defaultValue={today}
              aria-label="Date"
              className="field sm:w-52"
            />
            <input
              name="body"
              maxLength={2000}
              placeholder="What made it worth keeping?"
              className="field"
            />
          </div>
          <SubmitButton pendingLabel="Saving…">Save memory</SubmitButton>
        </form>
      </Card>

      {all.length === 0 ? (
        <Empty>Nothing saved yet. Start with the day you met.</Empty>
      ) : (
        [...byYear.entries()].map(([year, items]) => (
          <div key={year}>
            <h2 className="mt-6 mb-2 text-sm font-semibold tracking-wide text-muted uppercase">
              {year}
            </h2>
            <ul className="space-y-3 border-l border-line pl-4">
              {items.map((memory) => (
                <li key={memory.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute top-1 -left-[1.42rem] text-sm"
                  >
                    {memory.emoji}
                  </span>
                  <div className="card py-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="font-medium">{memory.title}</p>
                      <form action={deleteMemoryAction}>
                        <input type="hidden" name="id" value={memory.id} />
                        <button
                          type="submit"
                          aria-label={`Delete ${memory.title}`}
                          className="text-sm text-faint hover:text-ember"
                        >
                          ✕
                        </button>
                      </form>
                    </div>
                    <p className="text-xs text-faint">
                      {formatDay(memory.day, { weekday: "short" })} · added by{" "}
                      {memory.created_by === me.id ? "you" : partner.name}
                    </p>
                    {memory.body && (
                      <p className="mt-2 text-sm whitespace-pre-wrap text-ink/90">
                        {memory.body}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}
