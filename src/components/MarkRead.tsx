"use client";

import { useEffect } from "react";
import { markNotesReadAction } from "@/lib/actions";

/** Clears the unread badge once the notes page has actually been opened. */
export function MarkRead({ unread }: { unread: number }) {
  useEffect(() => {
    if (unread > 0) void markNotesReadAction();
  }, [unread]);

  return null;
}
