import json

with open('PartCategory-2025-07-08.json', 'r') as f:
    raw_data = json.load(f)

fixture = []

for row in raw_data:
    obj = {
        "model": "part.partcategory",
        "pk": row["Category ID"],
        "fields": {
            "name": row["Category Name"],
            "description": row["Description"] or "",
            "parent": int(row["Parent ID"]) if row["Parent ID"] else None,
            "default_location": int(row["Default Location ID"]) if row["Default Location ID"] else None,
            "structural": row["structural"] == "1"
        }
    }
    fixture.append(obj)

with open("PartCategoryFixture.json", "w") as f:
    json.dump(fixture, f, indent=4)

print("✅ Fixed fixture saved to PartCategoryFixture.json")
