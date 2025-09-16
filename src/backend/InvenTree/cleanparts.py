#!/usr/bin/env python3
"""
clean_parts_fixture.py

Remove any fields that don't exist in the current Part model
so Django loaddata won't choke.

Run:
    python clean_parts_fixture.py parts_only.json cleaned_parts.json
"""
import json, sys, pathlib, django, os

# ------------------------------------------------------------------
# 1. Initialise Django so we can introspect the model
# ------------------------------------------------------------------
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "InvenTree.settings")
django.setup()

from part.models import Part        # after setup()

valid_fields = {f.name for f in Part._meta.fields}
print("Current Part fields:", ", ".join(sorted(valid_fields)))

# ------------------------------------------------------------------
# 2. File paths
# ------------------------------------------------------------------
in_path  = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "parts_only.json")
out_path = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "parts_only_clean.json")

if not in_path.exists():
    sys.exit(f"Input file not found: {in_path}")

# ------------------------------------------------------------------
# 3. Load fixture (array or one-object-per-line)
# ------------------------------------------------------------------
raw = in_path.read_text(encoding="utf-8")
try:
    records = json.loads(raw)
except json.JSONDecodeError:
    records = [json.loads(line) for line in raw.splitlines() if line.strip()]

# ------------------------------------------------------------------
# 4. Strip unknown keys
# ------------------------------------------------------------------
dropped = 0
for rec in records:
    if rec.get("model") != "part.part":
        continue
    fields = rec["fields"]
    for key in list(fields.keys()):
        if key not in valid_fields:
            del fields[key]
            dropped += 1

out_path.write_text(json.dumps(records, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"✅  wrote {out_path}  (removed {dropped} unknown keys)")
