#!/usr/bin/env python3

import json
from pathlib import Path

# Input/output paths (edit if needed)
input_file = Path("data.json")
output_file = Path("auth_and_users.json")

# Models to extract
models_to_keep = {
    "auth.user",
    "auth.group",
    "users.owner",
    "users.ruleset",
}

def main():
    if not input_file.exists():
        print(f"❌ File not found: {input_file}")
        return

    with input_file.open("r", encoding="utf-8") as f:
        records = json.load(f)

    filtered = [r for r in records if r.get("model") in models_to_keep]

    if not filtered:
        print("⚠️ No matching records found.")
        return

    with output_file.open("w", encoding="utf-8") as f:
        json.dump(filtered, f, indent=2)

    print(f"✅ Extracted {len(filtered)} records to {output_file.resolve()}")

if __name__ == "__main__":
    main()
