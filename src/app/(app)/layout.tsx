import { logoutAction } from "@/lib/actions";
import { requireSession } from "@/lib/auth";
import { unreadNotesFor } from "@/lib/queries";
import { dayIn, daysBetween } from "@/lib/date";
import { Flame } from "@/components/Flame";
import { NavBar } from "@/components/NavBar";

// Reads cookies and the live database on every request.
export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { me, partner, settings } = await requireSession();
  const today = dayIn(settings.timezone);
  const daysTogether = settings.anniversary
    ? daysBetween(settings.anniversary, today) + 1
    : null;

  return (
    <>
      <header className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 pt-5 pb-3">
        <Flame className="h-8 w-8 shrink-0" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg leading-tight font-semibold">
            {settings.couple_name}
          </h1>
          <p className="truncate text-xs text-faint">
            {daysTogether !== null && daysTogether > 0
              ? `Day ${daysTogether.toLocaleString()} together`
              : `${me.name} & ${partner.name}`}
          </p>
        </div>
        <form action={logoutAction}>
          <button
            type="submit"
            title={`Signed in as ${me.name} — sign out`}
            className="btn btn-ghost px-3 py-1.5 text-sm"
          >
            <span aria-hidden="true">{me.emoji}</span>
            <span className="sr-only">Sign out</span>
            <span aria-hidden="true" className="text-xs">
              ⏻
            </span>
          </button>
        </form>
      </header>

      <NavBar unread={unreadNotesFor(me.id)} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-16">{children}</main>

      <footer className="mx-auto w-full max-w-3xl px-4 pb-6 text-center text-xs text-faint">
        Just for {me.name} and {partner.name}. 🕯️
      </footer>
    </>
  );
}
