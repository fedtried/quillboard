#!/bin/bash
# Build Quillboard.app and install it. Run again after changing the code.
set -euo pipefail
cd "$(dirname "$0")/.."
DEST="${1:-/Applications}"; [ -w "$DEST" ] || DEST="$HOME/Applications"
APP="$DEST/Quillboard.app"
npm run build
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
B="$T/Quillboard.app/Contents"; mkdir -p "$B/MacOS" "$B/Resources"
cp -R dist "$B/Resources/site"; cp desktop/server.py "$B/Resources/"
cp desktop/launcher.sh "$B/MacOS/Quillboard"; chmod +x "$B/MacOS/Quillboard"
cp desktop/AppIcon.icns "$B/Resources/"
cat > "$B/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Quillboard</string>
<key>CFBundleDisplayName</key><string>Quillboard</string>
<key>CFBundleIdentifier</key><string>local.quillboard.app</string>
<key>CFBundleExecutable</key><string>Quillboard</string>
<key>CFBundleIconFile</key><string>AppIcon</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>1.0</string>
<key>NSHighResolutionCapable</key><true/>
</dict></plist>
PLIST
plutil -lint "$B/Info.plist" >/dev/null
codesign --force --deep -s - "$T/Quillboard.app" 2>/dev/null
# Stop an older copy of the server so the new one is used next time.
pkill -f "Quillboard.app/Contents/Resources/server.py" || true
rm -rf "$APP"; cp -R "$T/Quillboard.app" "$APP"
echo "Installed: $APP"
