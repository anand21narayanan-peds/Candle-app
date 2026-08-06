"use client";

import { useActionState, useState } from "react";
import { loginAction } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import type { ActionResult, User } from "@/lib/types";

export function LoginForm({ users }: { users: User[] }) {
  const [selected, setSelected] = useState<number>(users[0]?.id ?? 0);
  const [state, action] = useActionState<ActionResult | null, FormData>(loginAction, null);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="userId" value={selected} />

      <div>
        <span className="label">Who&apos;s this?</span>
        <div className="grid grid-cols-2 gap-3">
          {users.map((user) => (
            <button
              key={user.id}
              type="button"
              onClick={() => setSelected(user.id)}
              aria-pressed={selected === user.id}
              className={`flex flex-col items-center gap-1 rounded-2xl border px-3 py-4 transition-colors ${
                selected === user.id
                  ? "border-flame bg-flame/15"
                  : "border-line bg-black/20 hover:border-muted"
              }`}
            >
              <span className="text-3xl" aria-hidden="true">
                {user.emoji}
              </span>
              <span className="text-sm font-medium">{user.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="label" htmlFor="passcode">
          Passcode
        </label>
        <input
          id="passcode"
          type="password"
          name="passcode"
          inputMode="text"
          autoComplete="current-password"
          required
          autoFocus
          className="field text-center tracking-[0.3em]"
        />
      </div>

      {state && !state.ok && <p className="text-sm text-ember">{state.error}</p>}

      <SubmitButton className="btn btn-primary w-full" pendingLabel="Lighting…">
        Come in
      </SubmitButton>
    </form>
  );
}
