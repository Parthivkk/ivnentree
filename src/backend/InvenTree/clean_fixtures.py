#!/usr/bin/env python3
import json, pathlib, sys

IN  = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "part_categories.json")
OUT = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "part_categories_clean.json")

records = json.loads(IN.read_text(encoding="utf-8"))
for r in records:
    r["fields"].pop("icon", None)          # remove if present
    # add more keys to strip here if needed

OUT.write_text(json.dumps(records, indent=2), encoding="utf-8")
print(f"✅  Wrote cleaned fixture ➜ {OUT}")
