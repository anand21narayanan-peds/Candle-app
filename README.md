# 🕯️ Candle

A small, private app for two people. Self-hosted, no accounts, no cloud, no
one else in the room — everything lives in a single SQLite file on a machine
you control.

Built as a personal clone of the couples-app idea: a daily question you both
answer, love notes, mood check-ins, shared lists, a date jar, and a running
timeline of the days worth keeping.

## What's inside

| | |
|---|---|
| **Daily question** | One question a day, the same for both of you. You only get to read their answer once you've written yours — no peeking, no copying. Past days stay in an archive, and answering on consecutive days builds a shared streak. |
| **Love notes** | A little thread for the things you'd otherwise forget to say, with photos if you want them. Unread notes show a badge until the other person opens them. |
| **Habits** | Add a routine, tick it daily, and see what share of days you actually managed — this week, this month, this year. Days before you started and days that haven't happened yet are excluded, and you can backfill a day you forgot. |
| **Mood check-in** | One tap plus an optional line. Each of you sees the other's day at a glance, with a 30-day colour grid so patterns are visible. |
| **Shared lists** | A to-do list and a grocery list, both live for both of you. It records who ticked what off. |
| **Date jar** | Every idea either of you ever had, in one place. Out of inspiration? Pull one at random. |
| **Memories** | A dated timeline of the good ones, grouped by year. |
| **Counters** | Days together, days until your anniversary, and any countdowns you add (trips, birthdays, visits). |

Everything is styled as one warm candlelit theme and works as a
home-screen app on a phone (it ships a web manifest and icon).

## Running it

You need Node 20+ (or Docker). First run walks you through a one-time setup
screen where you both pick a name, an emoji, and a passcode.

### Locally

```bash
npm install
npm run dev          # http://localhost:3000
```

For a real, long-running instance:

```bash
npm install
npm run build
npm start            # http://localhost:3000
```

### With Docker

```bash
docker compose up -d --build     # http://localhost:3000
```

The database is mounted at `./data` on the host, so `docker compose down` and
image rebuilds never touch your data.

### Always on, on a Mac

`npm run dev` only lasts as long as the Terminal window. To have Candle simply
be there — starting with the Mac, restarting itself if it crashes, no window to
leave open — install it as a launchd agent:

```bash
./scripts/install-service.sh          # or: PORT=3001 ./scripts/install-service.sh
```

That builds the production version, writes
`~/Library/LaunchAgents/com.candle.app.plist`, and starts it. Re-run the same
script after a `git pull` to rebuild and restart; run
`./scripts/uninstall-service.sh` to stop and remove it (your database is never
touched).

```bash
tail -f ~/Library/Logs/candle.log     # what it's doing
launchctl kickstart -k gui/$UID/com.candle.app   # force a restart
```

Two things the Mac itself needs:

- **Don't let it sleep.** System Settings → Energy Saver → turn on *Prevent
  automatic sleeping when the display is off*.
- **Log in automatically.** A launchd *agent* starts when you log in, so after a
  reboot that stops at the login screen, Candle waits too. System Settings →
  Users & Groups → Automatic login.

## Getting to it from both phones

Candle is a normal web app, so anything that puts it on your network works.
Two options that need no port-forwarding and no domain:

- **[Tailscale](https://tailscale.com/)** — install it on the machine running
  Candle and on both phones, then visit `http://<machine-name>:3000`. This is
  the simplest private option.
- **[Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/)**
  — gives you an HTTPS URL from anywhere.

Then open it in the phone browser and use "Add to Home Screen" — it launches
full-screen like a native app.

> **A note on HTTPS:** the session cookie is only marked `Secure` when the
> request actually arrives over TLS (via `x-forwarded-proto`), so plain-HTTP
> access on your own network works. If you expose Candle to the open internet,
> put it behind HTTPS.

## Configuration

Both variables are optional — see `.env.example`.

| Variable | Default | Notes |
|---|---|---|
| `CANDLE_DB_PATH` | `./data/candle.db` | Where the SQLite file lives. |
| `SESSION_SECRET` | generated on setup | Cookie signing key. Changing it signs you both out. |

## Backups

There's exactly one folder to back up:

```bash
cp -R data ~/backups/candle-$(date +%F)
```

`data/candle.db` holds every answer, note, mood, list, habit and memory;
`data/photos/` holds the pictures attached to notes. Photos live beside the
database rather than inside it so the database stays small and fast.

## Making it yours

- **Add your own questions** — append to the list in
  `src/lib/questions.ts`. The daily rotation picks them up automatically.
- **Change the moods** — edit `src/lib/moods.ts`.
- **Change the colours** — the whole palette is the `@theme` block at the top
  of `src/app/globals.css`.

## How it's built

Next.js (App Router) with React Server Components and server actions — no
client-side API layer, no state management library. Data goes through
`better-sqlite3` straight into one file. Auth is a signed, HTTP-only cookie
and a scrypt-hashed passcode per person, with a short lockout after five bad
guesses.

Photos are the one thing that isn't in the database: they're written to
`data/photos/` under random names, which is also why there's a single route
handler — an `<img>` needs a URL, and that URL checks the session before it
hands anything back. The folder is never served as static files.

```
src/
  app/
    (app)/          the signed-in pages — home, question, notes, mood,
                    lists, habits, dates, memories, settings
    api/photo/      the one route handler — serves a note's photo, behind
                    the session
    login/  setup/  the two pages outside the session
  components/       shared UI
  lib/
    db.ts           schema + migrations (runs on first boot)
    auth.ts         passcodes, sessions, requireSession()
    actions.ts      every mutation, as a server action
    queries.ts      every read
    photos.ts       writing and reading the files in data/photos
    habits.ts       hit rates and streaks
    date.ts         "today" in your timezone, and day arithmetic
    questions.ts    the question bank
    moods.ts        the mood list
scripts/            install Candle as a launchd agent, and remove it again
```

It expects exactly two people. That's the whole point.
