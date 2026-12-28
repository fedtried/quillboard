#!/bin/bash
# Quillboard.app: start the local server if needed, then open the app in its own Chrome window.
DATA="$HOME/Library/Application Support/Quillboard"
URL="http://localhost:5178/"
CHROME="/Applications/Google Chrome.app"
alert() { /usr/bin/osascript -e "display alert \"Quillboard\" message \"$1\"" >/dev/null; }
ready() { /usr/bin/curl -s --max-time 2 "$URL" | /usr/bin/grep -qi "<title>quillboard</title>"; }

if [ ! -d "$CHROME" ]; then
  alert "Google Chrome is needed, because that is where your books are stored."; exit 1
fi
if ! ready; then
  /usr/bin/python3 "$DATA/current/server.py" 2>"$HOME/Library/Logs/quillboard-launch.log"
  for _ in $(seq 1 40); do ready && break; sleep 0.25; done
fi
if ! ready; then
  alert "Quillboard could not start. Your writing is safe. Restart your Mac and try again."; exit 1
fi
# Same Chrome profile and address as before, so the same books appear.
exec /usr/bin/open -na "$CHROME" --args --profile-directory=Default --app="$URL"
