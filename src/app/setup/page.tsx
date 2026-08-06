import { redirect } from "next/navigation";
import { isSetUp } from "@/lib/auth";
import { Flame } from "@/components/Flame";
import { SetupForm } from "@/components/SetupForm";

// Reads cookies and the live database on every request.
export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if (isSetUp()) redirect("/login");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-14">
      <div className="mb-7 text-center">
        <Flame className="mx-auto h-14 w-14" />
        <h1 className="mt-3 font-serif text-3xl">Welcome to Candle</h1>
        <p className="mt-2 text-sm text-muted">
          Set this up once, together. It only ever holds the two of you.
        </p>
      </div>

      <div className="card">
        <SetupForm />
      </div>

      <p className="mt-4 text-center text-xs text-faint">
        Everything stays in a single file on this machine.
      </p>
    </main>
  );
}
