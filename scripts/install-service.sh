#!/usr/bin/env bash
#
# Installs Candle as a macOS launchd agent: it starts when you log in,
# restarts itself if it ever crashes, and needs no Terminal window left open.
#
#   ./scripts/install-service.sh              # runs on port 3000
#   PORT=3001 ./scripts/install-service.sh    # or pick another port
#
# Safe to re-run — it replaces the existing service in place.

set -euo pipefail

LABEL="com.candle.app"
PORT="${PORT:-3000}"
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG="$HOME/Library/Logs/candle.log"

if [[ "$(uname)" != "Darwin" ]]; then
  echo "This installer is for macOS. On Linux or a server, use the Docker setup in the README." >&2
  exit 1
fi

NODE="$(command -v node || true)"
if [[ -z "$NODE" ]]; then
  echo "Node isn't installed, or isn't on this shell's PATH." >&2
  echo "Install the LTS build from https://nodejs.org, open a new Terminal, and run this again." >&2
  exit 1
fi

echo "→ Installing dependencies"
(cd "$REPO" && npm install --no-fund --no-audit)

echo "→ Building Candle for production"
(cd "$REPO" && npm run build)

mkdir -p "$HOME/Library/LaunchAgents" "$(dirname "$LOG")"

echo "→ Writing $PLIST"
cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$LABEL</string>

  <key>WorkingDirectory</key>
  <string>$REPO</string>

  <key>ProgramArguments</key>
  <array>
    <string>$NODE</string>
    <string>$REPO/node_modules/.bin/next</string>
    <string>start</string>
    <string>-p</string>
    <string>$PORT</string>
  </array>

  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>$(dirname "$NODE"):/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin</string>
    <key>NODE_ENV</key>
    <string>production</string>
  </dict>

  <!-- Start at login, and bring it back if it ever exits. -->
  <key>RunAtLoad</key>
  <true/>
  <key>KeepAlive</key>
  <true/>

  <key>StandardOutPath</key>
  <string>$LOG</string>
  <key>StandardErrorPath</key>
  <string>$LOG</string>
</dict>
</plist>
PLIST

echo "→ Starting the service"

# `bootout` returns before the old instance is actually gone, so bootstrapping
# straight after it races the teardown and fails with "Input/output error".
# Wait for the label to disappear before claiming it again.
if launchctl print "gui/$UID/$LABEL" >/dev/null 2>&1; then
  launchctl bootout "gui/$UID/$LABEL" 2>/dev/null || true
  for _ in $(seq 1 20); do
    launchctl print "gui/$UID/$LABEL" >/dev/null 2>&1 || break
    sleep 0.5
  done
fi

for attempt in 1 2 3; do
  if launchctl bootstrap "gui/$UID" "$PLIST" 2>/dev/null; then break; fi
  [[ $attempt -lt 3 ]] && sleep 2
done

# Whether we just bootstrapped it or it was still loaded from last time, this
# is what actually restarts it on the new build.
launchctl enable "gui/$UID/$LABEL" 2>/dev/null || true
launchctl kickstart -k "gui/$UID/$LABEL" 2>/dev/null || true

# Give Next a moment to bind the port before we check on it. Failures here are
# expected while it starts, so they stay quiet — only the verdict below prints.
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if curl -fs -o /dev/null "http://127.0.0.1:$PORT/" 2>/dev/null; then
    break
  fi
  sleep 1
done

echo
if curl -fs -o /dev/null "http://127.0.0.1:$PORT/" 2>/dev/null; then
  echo "🕯️  Candle is live and will come back on its own from now on."
  echo
  echo "   On this Mac:   http://localhost:$PORT"
  echo "   Over Tailscale: http://$(scutil --get LocalHostName 2>/dev/null || hostname -s):$PORT"
else
  echo "The service was installed but isn't answering yet. Check the log:"
  echo "   tail -f $LOG"
fi

echo
echo "Your data:  $REPO/data/candle.db"
echo "Logs:       $LOG"
echo "Stop it:    ./scripts/uninstall-service.sh"
echo "After a git pull, re-run this script to rebuild and restart."
