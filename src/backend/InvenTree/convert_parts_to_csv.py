#!/usr/bin/env python3
"""
convert_parts_to_csv.py
-------------------------------------------------------------------
Convert an InvenTree fixture that contains only `part.part` records
into a CSV.  Each top-level record becomes one CSV row:

    pk, <every key from "fields" …>

Usage
-----
    # defaults: parts_only.json  -->  parts_only.csv
    python convert_parts_to_csv.py

    # or specify paths explicitly
    python convert_parts_to_csv.py input.json output.csv
"""
import json, csv, sys
from pathlib import Path

def load_fixture(path: Path):
    """Return list of JSON objects. Works with:
       • a single JSON array  • one-object-per-line dumps"""
    raw = path.read_text(encoding="utf-8")
    try:
        return json.loads(raw)                       # array form
    except json.JSONDecodeError:
        return [json.loads(line) for line in raw.splitlines() if line.strip()]

def main():
    in_path  = Path(sys.argv[1] if len(sys.argv) > 1 else "parts_only.json")
    out_path = Path(sys.argv[2] if len(sys.argv) > 2 else "parts_only.csv")

    if not in_path.exists():
        sys.exit(f"❌  input file not found: {in_path}")

    records = load_fixture(in_path)
    parts   = [r for r in records if r.get("model") == "part.part"]

    if not parts:
        sys.exit("⚠️  no part.part records found!")

    # Build full column list: 'pk' + every key that appears in r["fields"]
    field_names = set()
    for p in parts:
        field_names.update(p["fields"].keys())
    columns = ["pk", *sorted(field_names)]

    with out_path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=columns)
        writer.writeheader()
        for p in parts:
            row = {"pk": p["pk"], **p["fields"]}
            writer.writerow(row)

    print(f"✅  Wrote {len(parts)} rows → {out_path.resolve()}")

if __name__ == "__main__":
    main()
