#!/usr/bin/env python3

import json
from pathlib import Path

# Input and output file paths
input_file = Path("data.json")
output_file = Path("company_supplierpart.json")

def main():
    if not input_file.exists():
        print(f"❌ Input file not found: {input_file}")
        return

    # Read and parse data.json
    with input_file.open("r", encoding="utf-8") as f:
        data = json.load(f)

    # Filter for part.supplierpart model
    supplier_parts = [record for record in data if record.get("model") == "company.supplierpart"]

    if not supplier_parts:
        print("⚠️ No supplier part records found.")
        return

    # Save to JSON
    with output_file.open("w", encoding="utf-8") as f:
        json.dump(supplier_parts, f, indent=2)

    print(f"✅ Extracted {len(supplier_parts)} supplier part records ➜ {output_file.resolve()}")

if __name__ == "__main__":
    main()
