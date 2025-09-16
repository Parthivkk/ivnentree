import json

with open("parts_only.json", "r") as f:
    data = json.load(f)

for obj in data:
    if obj.get("model") == "part.part":
        obj["fields"].pop("default_supplier", None)
        obj["fields"].pop("responsible_owner", None)

with open("parts_without_mpn_clean.json", "w") as f:
    json.dump(data, f, indent=2)

print("✅ Removed 'default_supplier' and 'responsible_owner' fields from part.part entries.")
