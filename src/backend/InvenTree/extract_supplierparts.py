# extract_supplierparts.py
import json

with open("data.json", "r", encoding="utf-8") as f:
    data = json.load(f)

suppliers = [entry for entry in data if entry["model"] == "part.supplierpart"]

with open("supplierparts.json", "w", encoding="utf-8") as f:
    json.dump(suppliers, f, indent=2)

print(f"✅ Extracted {len(suppliers)} supplier parts to supplierparts.json")
