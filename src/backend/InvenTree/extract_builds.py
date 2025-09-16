#!/usr/bin/env python3

"""
extract_builds.py

Usage:
    python extract_builds.py             # uses: data.json ➜ builds.json
    python extract_builds.py input.json output.json
"""

import json
import sys
from pathlib import Path

def load_json_dump(path: Path):
    """Load JSON dump that might be an array or one-object-per-line format"""
    raw = path.read_text(encoding="utf-8")
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return [json.loads(line) for line in raw.splitlines() if line.strip()]

def main():
    in_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("data.json")
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("builds.json")

    if not in_path.exists():
        sys.exit(f"❌ Input file not found: {in_path}")

    all_records = load_json_dump(in_path)

    builds = [r for r in all_records if r.get("model") == "build.buildline"]

    if not builds:
        print("⚠️ No build.build records found.")
        return

    out_path.write_text(json.dumps(builds, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"✅ Wrote {len(builds)} build records to {out_path.resolve()}")

if __name__ == "__main__":
    main()
