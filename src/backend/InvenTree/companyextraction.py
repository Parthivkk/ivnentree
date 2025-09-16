#!/usr/bin/env python3

import json
from pathlib import Path

# Input and output paths
input_file = Path("data.json")
output_file = Path("company_models.json")

# Models to extract
models_to_keep = {
    "company.company",
    "company.supplierpart",
    "company.contact",
    "company.address",
    "company.manufacturerpart",
    "company.manufacturerpartparameter",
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
