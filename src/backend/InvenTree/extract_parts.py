#!/usr/bin/env python3
"""
extract_parts.py  –  pull only `part.part` records from an InvenTree fixture

Usage
-----
    # default: input=data.json  →  output=parts_only.json
    python extract_parts.py

    # specify paths explicitly
    python extract_parts.py full_dump.json  filtered_parts.json
"""
import json, sys
from pathlib import Path

def load_fixture(path: Path):
    """Return list of fixture objects. Handles both:
       • one big JSON array   • one-object-per-line dumps"""
    raw = path.read_text(encoding="utf-8")
    try:                         # normal array?
        return json.loads(raw)
    except json.JSONDecodeError:
        return [json.loads(line) for line in raw.splitlines() if line.strip()]

def main():
    in_path  = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("data.json")
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("parts_only.json")

    if not in_path.exists():
        sys.exit(f"❌  Input file not found: {in_path}")

    records = load_fixture(in_path)
    parts   = [obj for obj in records if obj.get("model") == "part.part"]

    out_path.write_text(json.dumps(parts, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"✅  Wrote {len(parts)} part records → {out_path.resolve()}")

if __name__ == "__main__":
    main()
