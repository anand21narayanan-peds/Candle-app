#!/usr/bin/env bash
#
# Stops Candle and removes the launchd agent. Your data is untouched —
# data/candle.db stays exactly where it is.

set -euo pipefail

LABEL="com.candle.app"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"

launchctl bootout "gui/$UID/$LABEL" 2>/dev/null || true
rm -f "$PLIST"

echo "Candle service removed. Your database is still at data/candle.db."
echo "To run it by hand again: npm run dev"
