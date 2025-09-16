import json

# Input and output files
INPUT_FILE = "data.json"
LOCATION_OUT = "stock_location.json"
ITEM_OUT = "stock_item.json"

# Models to extract
location_model = "stock.stocklocation"
item_model = "stock.stockitem"

with open(INPUT_FILE, "r") as f:
    data = json.load(f)

# Filter by model
locations = [obj for obj in data if obj.get("model") == location_model]
items = [obj for obj in data if obj.get("model") == item_model]

# Write to separate JSON files
with open(LOCATION_OUT, "w") as f:
    json.dump(locations, f, indent=2)

with open(ITEM_OUT, "w") as f:
    json.dump(items, f, indent=2)

print(f"✅ Extracted {len(locations)} stock.location entries → {LOCATION_OUT}")
print(f"✅ Extracted {len(items)} stock.item entries → {ITEM_OUT}")
