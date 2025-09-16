#!/usr/bin/env python3

import json
from pathlib import Path

input_file = Path("parts_only.json")
output_file = Path("parts_only_sanitized.json")

def main():
    if not input_file.exists():
        print(f"❌ File not found: {input_file}")
        return

    with input_file.open("r", encoding="utf-8") as f:
        parts = json.load(f)

    # Remove 'default_supplier' from the 'fields' of each part
    for part in parts:
        if part.get("model") == "part.part":
            part.get("fields", {}).pop("default_supplier", None)

    with output_file.open("w", encoding="utf-8") as f:
        json.dump(parts, f, indent=2)

    print(f"✅ Cleaned and saved {len(parts)} parts ➜ {output_file.resolve()}")

if __name__ == "__main__":
    main()
