import { requireSession } from "@/lib/auth";
import {
  addTodoAction,
  clearDoneTodosAction,
  deleteTodoAction,
  toggleTodoAction,
} from "@/lib/actions";
import { todosIn } from "@/lib/queries";
import { Card, CardTitle, Empty, PageTitle } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";
import type { Todo, User } from "@/lib/types";

function TodoList({
  list,
  title,
  emoji,
  placeholder,
  items,
  people,
}: {
  list: "home" | "grocery";
  title: string;
  emoji: string;
  placeholder: string;
  items: Todo[];
  people: User[];
}) {
  const open = items.filter((t) => !t.done_at);
  const done = items.filter((t) => t.done_at);
  const nameOf = (id: number | null) => people.find((p) => p.id === id)?.name ?? "someone";

  return (
    <Card>
      <CardTitle emoji={emoji}>{title}</CardTitle>

      <form action={addTodoAction} className="mb-4 flex gap-2">
        <input type="hidden" name="list" value={list} />
        <input
          name="title"
          required
          maxLength={200}
          placeholder={placeholder}
          className="field"
        />
        <SubmitButton pendingLabel="…">Add</SubmitButton>
      </form>

      {items.length === 0 ? (
        <Empty>Nothing here yet.</Empty>
      ) : (
        <ul className="space-y-1">
          {[...open, ...done].map((todo) => (
            <li key={todo.id} className="flex items-center gap-2 rounded-lg px-1 py-1.5 hover:bg-white/[0.03]">
              <form action={toggleTodoAction} className="flex flex-1 items-center gap-2">
                <input type="hidden" name="id" value={todo.id} />
                <button
                  type="submit"
                  aria-label={todo.done_at ? `Reopen ${todo.title}` : `Complete ${todo.title}`}
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-xs ${
                    todo.done_at
                      ? "border-sage bg-sage/20 text-sage"
                      : "border-line hover:border-flame"
                  }`}
                >
                  {todo.done_at ? "✓" : ""}
                </button>
                <span
                  className={`flex-1 text-left text-sm ${
                    todo.done_at ? "text-faint line-through" : ""
                  }`}
                >
                  {todo.title}
                  {todo.done_at && (
                    <span className="ml-1 text-xs text-faint">
                      · {nameOf(todo.done_by)}
                    </span>
                  )}
                </span>
              </form>
              <form action={deleteTodoAction}>
                <input type="hidden" name="id" value={todo.id} />
                <button
                  type="submit"
                  aria-label={`Delete ${todo.title}`}
                  className="px-1 text-sm text-faint hover:text-ember"
                >
                  ✕
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 && (
        <form action={clearDoneTodosAction} className="mt-3 text-right">
          <input type="hidden" name="list" value={list} />
          <button type="submit" className="text-xs text-faint hover:text-ink">
            Clear {done.length} done
          </button>
        </form>
      )}
    </Card>
  );
}

export default async function ListsPage() {
  const { me, partner } = await requireSession();
  const people = [me, partner];

  return (
    <div className="space-y-4">
      <PageTitle
        title="Our lists"
        subtitle="Both of you see the same list, instantly. No more “did you get milk?”"
      />
      <TodoList
        list="home"
        title="To do"
        emoji="🏡"
        placeholder="Book the dentist…"
        items={todosIn("home")}
        people={people}
      />
      <TodoList
        list="grocery"
        title="Groceries"
        emoji="🛒"
        placeholder="Oat milk…"
        items={todosIn("grocery")}
        people={people}
      />
    </div>
  );
}
