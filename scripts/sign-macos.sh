#!/bin/sh
# Sign, notarise and staple ShipOS.app before packaging.
#
# Needs an Apple Developer ID Application certificate in the login keychain, and
# an app-specific password (or API key) for notarytool. Nothing here works
# without them — an unsigned build is what macOS blocks.
#
#   ./scripts/sign-macos.sh path/to/ShipOS.app "Developer ID Application: Name (TEAMID)"
#
# Environment for notarisation:
#   APPLE_ID          your Apple ID
#   APPLE_TEAM_ID     the 10-character team id
#   APPLE_APP_PASSWORD  app-specific password from appleid.apple.com
set -eu

APP="${1:?usage: sign-macos.sh <ShipOS.app> <signing identity>}"
IDENTITY="${2:?usage: sign-macos.sh <ShipOS.app> <signing identity>}"

if [ ! -d "$APP" ]; then
  printf 'Not a bundle: %s\n' "$APP" >&2
  exit 1
fi
for v in APPLE_ID APPLE_TEAM_ID APPLE_APP_PASSWORD; do
  eval "val=\${$v:-}"
  if [ -z "$val" ]; then printf '%s is not set — notarisation cannot proceed.\n' "$v" >&2; exit 1; fi
done

printf 'Signing %s\n' "$APP"
# --options runtime is required for notarisation; --timestamp gets a secure
# timestamp so the signature outlives the certificate.
codesign --force --deep --options runtime --timestamp \
  --sign "$IDENTITY" "$APP"
codesign --verify --deep --strict --verbose=2 "$APP"

ZIP=$(mktemp -d)/ShipOS.zip
printf 'Zipping for submission: %s\n' "$ZIP"
ditto -c -k --keepParent "$APP" "$ZIP"

printf 'Submitting to Apple (this waits)\n'
xcrun notarytool submit "$ZIP" \
  --apple-id "$APPLE_ID" \
  --team-id "$APPLE_TEAM_ID" \
  --password "$APPLE_APP_PASSWORD" \
  --wait

printf 'Stapling the ticket\n'
xcrun stapler staple "$APP"
xcrun stapler validate "$APP"

printf 'Gatekeeper assessment:\n'
spctl -a -vvv --type execute "$APP"
printf 'Signed, notarised and stapled. Package it now — the ticket travels with the bundle.\n'
