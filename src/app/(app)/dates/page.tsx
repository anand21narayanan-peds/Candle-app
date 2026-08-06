import { requireSession } from "@/lib/auth";
import {
  addDateIdeaAction,
  deleteDateIdeaAction,
  toggleDateIdeaAction,
} from "@/lib/actions";
import { formatDay } from "@/lib/date";
import { dateIdeas } from "@/lib/queries";
import { Card, CardTitle, Empty, PageTitle } from "@/components/ui";
import { DateJar } from "@/components/DateJar";
import { SubmitButton } from "@/components/SubmitButton";

const CATEGORIES = [
  { value: "anytime", label: "Anytime" },
  { value: "night-in", label: "Night in" },
  { value: "night-out", label: "Night out" },
  { value: "adventure", label: "Adventure" },
  { value: "cheap", label: "Free / cheap" },
  { value: "someday", label: "Someday" },
];

export default async function DatesPage() {
  const { me, partner } = await requireSession();
  const ideas = dateIdeas();
  const open = ideas.filter((i) => !i.done_at);
  const done = ideas.filter((i) => i.done_at);
  const nameOf = (id: number) => (id === me.id ? "you" : partner.name);

  return (
    <div className="space-y-4">
      <PageTitle
        title="Date jar"
        subtitle="Every idea either of you has ever had, in one place."
      />

      <DateJar ideas={open} />

      <Card>
        <CardTitle emoji="➕">Add an idea</CardTitle>
        <form action={addDateIdeaAction} className="space-y-3">
          <input
            name="title"
            required
            maxLength={200}
            placeholder="Sunrise drive with terrible gas-station coffee"
            className="field"
          />
          <input
            name="notes"
            maxLength={1000}
            placeholder="Optional details"
            className="field"
          />
          <div className="flex gap-2">
            <select name="category" className="field" defaultValue="anytime">
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <SubmitButton pendingLabel="…">Add</SubmitButton>
          </div>
        </form>
      </Card>

      <Card>
        <CardTitle emoji="📋">In the jar ({open.length})</CardTitle>
        {open.length === 0 ? (
          <Empty>The jar is empty. Add the first one.</Empty>
        ) : (
          <ul className="space-y-2">
            {open.map((idea) => (
              <li
                key={idea.id}
                className="flex items-start gap-3 rounded-xl border border-line bg-black/20 px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{idea.title}</p>
                  {idea.notes && <p className="text-xs text-muted">{idea.notes}</p>}
                  <p className="mt-0.5 text-xs text-faint">
                    {CATEGORIES.find((c) => c.value === idea.category)?.label ??
                      idea.category}{" "}
                    · added by {nameOf(idea.created_by)}
                  </p>
                </div>
                <form action={toggleDateIdeaAction}>
                  <input type="hidden" name="id" value={idea.id} />
                  <button type="submit" className="btn btn-ghost px-3 py-1 text-xs">
                    We did it
                  </button>
                </form>
                <form action={deleteDateIdeaAction}>
                  <input type="hidden" name="id" value={idea.id} />
                  <button
                    type="submit"
                    aria-label={`Delete ${idea.title}`}
                    className="px-1 text-sm text-faint hover:text-ember"
                  >
                    ✕
                  </button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>

      {done.length > 0 && (
        <Card>
          <CardTitle emoji="🎉">Done together ({done.length})</CardTitle>
          <ul className="space-y-1.5 text-sm">
            {done.map((idea) => (
              <li key={idea.id} className="flex items-baseline justify-between gap-2">
                <span className="truncate text-muted line-through">{idea.title}</span>
                <span className="flex shrink-0 items-center gap-2 text-xs text-faint">
                  {formatDay(idea.done_at!.slice(0, 10))}
                  <form action={toggleDateIdeaAction} className="inline">
                    <input type="hidden" name="id" value={idea.id} />
                    <button type="submit" className="hover:text-ink">
                      undo
                    </button>
                  </form>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
