"use client";

import { useActionState } from "react";
import { changePasscodeAction, updateSettingsAction } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";
import type { ActionResult, Settings, User } from "@/lib/types";

function Result({ state, okText }: { state: ActionResult | null; okText: string }) {
  if (!state) return null;
  return state.ok ? (
    <p className="text-sm text-sage">{okText}</p>
  ) : (
    <p className="text-sm text-ember">{state.error}</p>
  );
}

export function CoupleSettingsForm({
  settings,
  me,
  timezones,
}: {
  settings: Settings;
  me: User;
  timezones: string[];
}) {
  const [state, action] = useActionState<ActionResult | null, FormData>(
    updateSettingsAction,
    null,
  );

  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="coupleName">
          What to call the two of you
        </label>
        <input
          id="coupleName"
          name="coupleName"
          maxLength={60}
          defaultValue={settings.couple_name}
          className="field"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="anniversary">
            Anniversary
          </label>
          <input
            id="anniversary"
            type="date"
            name="anniversary"
            defaultValue={settings.anniversary ?? ""}
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="timezone">
            Your shared timezone
          </label>
          <select
            id="timezone"
            name="timezone"
            defaultValue={settings.timezone}
            className="field"
          >
            {timezones.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-[5rem_1fr]">
        <div>
          <label className="label" htmlFor="emoji">
            You
          </label>
          <input
            id="emoji"
            name="emoji"
            maxLength={8}
            defaultValue={me.emoji}
            className="field text-center"
          />
        </div>
        <div>
          <label className="label" htmlFor="name">
            Your name
          </label>
          <input
            id="name"
            name="name"
            maxLength={40}
            defaultValue={me.name}
            className="field"
          />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <SubmitButton>Save</SubmitButton>
        <Result state={state} okText="Saved." />
      </div>
    </form>
  );
}

export function PasscodeForm() {
  const [state, action] = useActionState<ActionResult | null, FormData>(
    changePasscodeAction,
    null,
  );

  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="current">
            Current passcode
          </label>
          <input
            id="current"
            type="password"
            name="current"
            autoComplete="current-password"
            required
            className="field"
          />
        </div>
        <div>
          <label className="label" htmlFor="next">
            New passcode
          </label>
          <input
            id="next"
            type="password"
            name="next"
            autoComplete="new-password"
            minLength={4}
            required
            className="field"
          />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <SubmitButton>Change passcode</SubmitButton>
        <Result state={state} okText="Passcode changed." />
      </div>
    </form>
  );
}
