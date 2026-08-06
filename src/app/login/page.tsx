import { redirect } from "next/navigation";
import { currentUser, getSettings, isSetUp, listUsers } from "@/lib/auth";
import { Flame } from "@/components/Flame";
import { LoginForm } from "@/components/LoginForm";

// Reads cookies and the live database on every request.
export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (!isSetUp()) redirect("/setup");
  if (await currentUser()) redirect("/");

  const settings = getSettings();

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-5 py-16">
      <div className="mb-8 text-center">
        <Flame className="mx-auto h-14 w-14" />
        <h1 className="mt-3 font-serif text-3xl">Candle</h1>
        <p className="mt-1 text-sm text-muted">{settings?.couple_name}</p>
      </div>

      <div className="card">
        <LoginForm users={listUsers()} />
      </div>
    </main>
  );
}
