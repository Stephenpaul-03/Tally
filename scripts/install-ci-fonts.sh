#!/usr/bin/env bash
# Fetch the required files from the publisher, rather than committing raw fonts.
set -euo pipefail
cd "$(dirname "$0")/.."
if npm run check:fonts; then exit 0; fi
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl --fail --location --retry 3 --connect-timeout 20 --max-time 180 \
  'https://api.fontshare.com/v2/fonts/download/switzer' -o "$tmp/switzer.zip"
python3 - "$tmp/switzer.zip" <<'PY'
from pathlib import Path, PurePosixPath
from zipfile import ZipFile
import sys

target = Path("assets/fonts")
target.mkdir(parents=True, exist_ok=True)
with ZipFile(sys.argv[1]) as archive:
    for weight in ("Regular", "Medium", "Semibold", "Bold"):
        name = f"Switzer-{weight}.ttf"
        matches = [entry for entry in archive.infolist()
                   if not entry.is_dir() and PurePosixPath(entry.filename).name == name
                   and "__MACOSX" not in PurePosixPath(entry.filename).parts]
        if len(matches) != 1:
            raise SystemExit(f"Expected one {name} in Fontshare archive, found {len(matches)}")
        data = archive.read(matches[0])
        if data[:4] != b"\x00\x01\x00\x00":
            raise SystemExit(f"Invalid TrueType font: {name}")
        (target / name).write_bytes(data)
PY
npm run check:fonts
