"use client";

import { useActionState, useSyncExternalStore } from "react";
import { setupAction } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import type { ActionResult } from "@/lib/types";

function Partner({ n, defaultEmoji }: { n: 1 | 2; defaultEmoji: string }) {
  return (
    <div className="rounded-xl border border-line bg-black/20 p-3">
      <p className="label">Partner {n}</p>
      <div className="flex gap-2">
        <input
          name={`emoji${n}`}
          maxLength={8}
          defaultValue={defaultEmoji}
          aria-label={`Partner ${n} emoji`}
          className="field w-16 text-center"
        />
        <input
          name={`name${n}`}
          required
          maxLength={40}
          placeholder="Name"
          aria-label={`Partner ${n} name`}
          className="field"
        />
      </div>
      <input
        type="password"
        name={`passcode${n}`}
        required
        minLength={4}
        placeholder="Passcode (4+ characters)"
        aria-label={`Partner ${n} passcode`}
        autoComplete="new-password"
        className="field mt-2"
      />
    </div>
  );
}

/** The browser's timezone, filled in after hydration without a mismatch. */
function useDetectedTimezone(): string {
  return useSyncExternalStore(
    () => () => {},
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    () => "UTC",
  );
}

export function SetupForm() {
  const [state, action] = useActionState<ActionResult | null, FormData>(setupAction, null);
  const timezone = useDetectedTimezone();

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="timezone" value={timezone} />

      <div>
        <label className="label" htmlFor="coupleName">
          What should we call the two of you?
        </label>
        <input
          id="coupleName"
          name="coupleName"
          maxLength={60}
          placeholder="Us"
          className="field"
        />
      </div>

      <Partner n={1} defaultEmoji="🕯️" />
      <Partner n={2} defaultEmoji="🌙" />

      <div>
        <label className="label" htmlFor="anniversary">
          Anniversary (optional)
        </label>
        <input id="anniversary" type="date" name="anniversary" className="field" />
        <p className="mt-1 text-xs text-faint">
          Used for your days-together count. Timezone detected: {timezone}
        </p>
      </div>

      {state && !state.ok && <p className="text-sm text-ember">{state.error}</p>}

      <SubmitButton className="btn btn-primary w-full" pendingLabel="Lighting the candle…">
        Light the candle
      </SubmitButton>
    </form>
  );
}
