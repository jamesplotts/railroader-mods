#!/usr/bin/env python3
"""Refreshes latest GitHub Release versions, dates, file sizes, and download URLs in mods.json."""
import json
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODS_JSON = ROOT / "mods.json"


def main():
    mods = json.loads(MODS_JSON.read_text(encoding="utf-8"))
    updated = 0
    for mod in mods:
        slug = mod["slug"]
        proc = subprocess.run(
            ["gh", "api", f"repos/jamesplotts/{slug}/releases/latest"],
            capture_output=True,
            text=True,
        )
        if proc.returncode != 0:
            print(f"WARN: could not fetch release for {slug}: {proc.stderr.strip()}")
            continue
        data = json.loads(proc.stdout)
        assets = data.get("assets", [])
        zips = [a for a in assets if a["name"].endswith(".zip")]
        asset = zips[0] if zips else (assets[0] if assets else None)

        new_ver = data.get("tag_name")
        if new_ver != mod.get("version"):
            print(f"Updated {slug}: {mod.get('version')} -> {new_ver}")
            updated += 1

        mod["version"] = new_ver
        mod["publishedAt"] = data.get("published_at")
        mod["releaseUrl"] = data.get("html_url")
        mod["zipName"] = asset["name"] if asset else None
        mod["zipSize"] = asset["size"] if asset else 0
        mod["zipUrl"] = asset["browser_download_url"] if asset else data.get("html_url")

    MODS_JSON.write_text(json.dumps(mods, indent=2) + "\n", encoding="utf-8")
    print(f"Synced {len(mods)} mods ({updated} version changes).")


if __name__ == "__main__":
    main()
