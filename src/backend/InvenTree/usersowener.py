import json

with open("data.json", "r") as f:
    data = json.load(f)

owners = [obj for obj in data if obj.get("model") == "users.owner"]

with open("users_owner.json", "w") as f:
    json.dump(owners, f, indent=2)

print(f"✅ Extracted {len(owners)} users.owner entries.")
