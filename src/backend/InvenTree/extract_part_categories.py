#!/usr/bin/env python3
"""
extract_part_categories.py

Usage:
    python extract_part_categories.py           # defaults: data.json ➜ part_categories.json
    python extract_part_categories.py input.json output.json
"""

import json
import sys
from pathlib import Path

def load_dump(path: Path):
    raw = path.read_text(encoding="utf-8")
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return [json.loads(line) for line in raw.splitlines() if line.strip()]

def main():
    in_path  = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("data.json")
    out_path = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("part_categories.json")

    if not in_path.exists():
        sys.exit(f"❌  Input file not found: {in_path}")

    all_records = load_dump(in_path)

    categories = []
    for r in all_records:
        if r.get("model") == "part.partcategory":
            fields = r.get("fields", {})
            fields.pop("icon", None)  # Remove unsupported field
            r["fields"] = fields
            categories.append(r)

    out_path.write_text(json.dumps(categories, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"✅  Wrote {len(categories)} part categories ➜ {out_path.resolve()}")

if __name__ == "__main__":
    main()
