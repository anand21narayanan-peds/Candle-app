"use client";

import { useState } from "react";
import type { DateIdea } from "@/lib/types";

/**
 * Pulls a random open idea out of the jar, with a short shuffle so it feels
 * like reaching in rather than reading a database row.
 */
export function DateJar({ ideas }: { ideas: DateIdea[] }) {
  const [picked, setPicked] = useState<DateIdea | null>(null);
  const [shuffling, setShuffling] = useState(false);

  function pull() {
    if (ideas.length === 0 || shuffling) return;
    setShuffling(true);

    let ticks = 0;
    const timer = setInterval(() => {
      setPicked(ideas[Math.floor(Math.random() * ideas.length)]);
      if (++ticks >= 8) {
        clearInterval(timer);
        setShuffling(false);
      }
    }, 90);
  }

  return (
    <div className="card text-center">
      <p className="text-5xl" aria-hidden="true">
        🫙
      </p>
      {picked ? (
        <div className="mt-3">
          <p
            className={`font-serif text-xl transition-opacity ${
              shuffling ? "opacity-50" : "opacity-100"
            }`}
          >
            {picked.title}
          </p>
          {!shuffling && picked.notes && (
            <p className="mt-1 text-sm text-muted">{picked.notes}</p>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted">
          {ideas.length === 0
            ? "Add a few ideas below, then come back and pull one."
            : `${ideas.length} idea${ideas.length === 1 ? "" : "s"} waiting in the jar.`}
        </p>
      )}

      <button
        type="button"
        onClick={pull}
        disabled={ideas.length === 0 || shuffling}
        className="btn btn-primary mt-4"
      >
        {shuffling ? "Reaching in…" : picked ? "Pull another" : "Pull an idea"}
      </button>
    </div>
  );
}
