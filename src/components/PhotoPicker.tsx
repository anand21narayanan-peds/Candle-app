"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A styled file input that says how many photos are attached. React resets the
 * form after the action runs, so we follow the form's reset event to clear the
 * count with it.
 */
export function PhotoPicker({ max }: { max: number }) {
  const input = useRef<HTMLInputElement>(null);
  const [count, setCount] = useState(0);

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;

    const clear = () => setCount(0);
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  }, []);

  return (
    <label className="btn btn-ghost cursor-pointer">
      <input
        ref={input}
        type="file"
        name="photos"
        multiple
        accept="image/*"
        className="sr-only"
        onChange={(event) => setCount(event.target.files?.length ?? 0)}
      />
      <span aria-hidden="true">📷</span>
      {count === 0 ? "Add photos" : `${count} photo${count === 1 ? "" : "s"}`}
      {count > max && (
        <span className="text-ember">— only the first {max} will send</span>
      )}
    </label>
  );
}
