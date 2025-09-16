import json

full_data_file = "data.json"
output_file = "stock.stockitemtracking.json"

# Load the full dataset
with open(full_data_file, "r") as f:
    all_data = json.load(f)

# Filter for stock.stockitemtracking entries
tracking_entries = [
    entry for entry in all_data if entry["model"] == "stock.stockitemtracking"
]

# Save to a new fixture file
with open(output_file, "w") as f:
    json.dump(tracking_entries, f, indent=2)

print(f"✅ Extracted {len(tracking_entries)} stock item tracking record(s) to {output_file}")
