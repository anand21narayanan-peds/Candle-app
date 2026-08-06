import "server-only";
import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { appSecret, db } from "./db";
import type { Settings, User } from "./types";

const COOKIE = "candle_session";
const SESSION_DAYS = 400;

/* ------------------------------------------------------------------ */
/* Passcodes                                                           */
/* ------------------------------------------------------------------ */

export function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(passcode.normalize("NFKC"), salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

export function verifyPasscode(passcode: string, stored: string): boolean {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;

  const candidate = crypto.scryptSync(passcode.normalize("NFKC"), salt, 64);
  const expected = Buffer.from(hash, "hex");
  return (
    candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected)
  );
}

/**
 * A handful of wrong guesses in a row locks that partner out for a minute.
 * In-memory is enough: this app runs as a single process for two people.
 */
const attempts = new Map<number, { count: number; until: number }>();
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 60_000;

export function lockedOutFor(userId: number): number {
  const entry = attempts.get(userId);
  if (!entry || entry.until < Date.now()) return 0;
  return Math.ceil((entry.until - Date.now()) / 1000);
}

export function recordFailedAttempt(userId: number): void {
  const entry = attempts.get(userId);
  const count = entry && entry.until > Date.now() - LOCKOUT_MS ? entry.count + 1 : 1;
  attempts.set(userId, {
    count,
    until: count >= MAX_ATTEMPTS ? Date.now() + LOCKOUT_MS : 0,
  });
}

export function clearAttempts(userId: number): void {
  attempts.delete(userId);
}

/* ------------------------------------------------------------------ */
/* Sessions                                                            */
/* ------------------------------------------------------------------ */

function sign(payload: string): string {
  return crypto.createHmac("sha256", appSecret()).update(payload).digest("hex");
}

function verifyToken(token: string): number | null {
  const [id, expiry, signature] = token.split(".");
  if (!id || !expiry || !signature) return null;

  const expected = sign(`${id}.${expiry}`);
  const a = Buffer.from(signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(expiry) < Date.now()) return null;

  return Number(id);
}

export async function startSession(userId: number): Promise<void> {
  const expiry = Date.now() + SESSION_DAYS * 86_400_000;
  const payload = `${userId}.${expiry}`;
  // Only mark the cookie Secure when the request actually arrived over TLS —
  // otherwise a browser would drop it on a plain-HTTP home-network setup.
  const proto = (await headers()).get("x-forwarded-proto")?.split(",")[0].trim();

  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: proto === "https",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
}

export async function endSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}

/* ------------------------------------------------------------------ */
/* Lookups                                                             */
/* ------------------------------------------------------------------ */

export function listUsers(): User[] {
  return db()
    .prepare("SELECT id, name, emoji, created_at FROM users ORDER BY id")
    .all() as User[];
}

export function getSettings(): Settings | null {
  return (db()
    .prepare("SELECT id, couple_name, anniversary, timezone FROM settings WHERE id = 1")
    .get() ?? null) as Settings | null;
}

export function isSetUp(): boolean {
  return getSettings() !== null && listUsers().length === 2;
}

export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;

  const id = verifyToken(token);
  if (id === null) return null;

  return (db()
    .prepare("SELECT id, name, emoji, created_at FROM users WHERE id = ?")
    .get(id) ?? null) as User | null;
}

export function partnerOf(userId: number): User | null {
  return (db()
    .prepare("SELECT id, name, emoji, created_at FROM users WHERE id != ? LIMIT 1")
    .get(userId) ?? null) as User | null;
}

export type Session = { me: User; partner: User; settings: Settings };

/** Every page and action behind the login uses this. */
export async function requireSession(): Promise<Session> {
  if (!isSetUp()) redirect("/setup");

  const me = await currentUser();
  if (!me) redirect("/login");

  const partner = partnerOf(me.id);
  const settings = getSettings();
  if (!partner || !settings) redirect("/setup");

  return { me, partner, settings };
}
