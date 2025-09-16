# extract_stock_locations.py
import json

with open("data.json", "r", encoding="utf-8") as f:
    data = json.load(f)

locations = [entry for entry in data if entry["model"] == "order.purchaseorderlineitem"]

with open("stock_locations.json", "w", encoding="utf-8") as f:
    json.dump(locations, f, indent=2)

print(f"✅ Extracted {len(locations)} stock locations to stock_locations.json")
