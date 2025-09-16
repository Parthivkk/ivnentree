#!/usr/bin/env python3
"""
extract_multiple.py

Usage:
    python extract_multiple.py                    # Defaults: data.json ➜ output.json
    python extract_multiple.py input.json output.json
"""

import json
import sys
from pathlib import Path


def load_fixture(path: Path):
    """Return list of fixture objects. Handles both:
       • one big JSON array   • one-object-per-line dumps"""
    raw = path.read_text(encoding="utf-8")
    try:  # normal array?
        return json.loads(raw)
    except json.JSONDecodeError:
        return [json.loads(line) for line in raw.splitlines() if line.strip()]


def save_to_file(data, out_path: Path):
    out_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"✅ Wrote {len(data)} records ➜ {out_path.resolve()}")


def filter_records(records, models_to_keep):
    """Filter records by given models."""
    return [r for r in records if r.get("model") in models_to_keep]


def sanitize_part_data(parts):
    """Sanitize part records by removing unwanted fields."""
    for part in parts:
        if part.get("model") == "part.part":
            part.get("fields", {}).pop("default_supplier", None)
    return parts


def remove_icon_from_part_category(categories):
    """Remove the 'icon' field from part category records."""
    for category in categories:
        if category.get("model") == "part.partcategory":
            category.get("fields", {}).pop("icon", None)
    return categories


def main():
    input_file = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("data.json")
    output_file = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("output.json")
    
    if not input_file.exists():
        sys.exit(f"❌ Input file not found: {input_file}")
    
    records = load_fixture(input_file)

    # List to accumulate all the filtered records
    all_filtered_records = []

    # Define the models and their output keys
    filters = {
        "auth.user": "auth_and_users",
        "auth.group": "auth_and_users",
        "users.owner": "auth_and_users",
        "users.ruleset": "auth_and_users",
        "company.company": "company",
        "company.address": "company",
        "company.contact": "company",
        "part.partcategory": "part_category",
        "part.part": "part",
    }

    # Extract and accumulate records for each model
    for model, output_key in filters.items():
        filtered = filter_records(records, {model})
        
        # Special handling for part categories and parts
        if model == "part.partcategory" and filtered:
            filtered = remove_icon_from_part_category(filtered)
            all_filtered_records.append({output_key: filtered})
        elif model == "part.part" and filtered:
            filtered = sanitize_part_data(filtered)
            all_filtered_records.append({output_key: filtered})
        elif filtered:
            all_filtered_records.append({output_key: filtered})
        else:
            print(f"⚠️ No records found for model: {model}")

    # Save all the filtered records in a single output file
    save_to_file(all_filtered_records, output_file)


if __name__ == "__main__":
    main()
