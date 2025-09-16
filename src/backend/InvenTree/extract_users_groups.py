import json

INPUT_FILE = "data.json"
OUTPUT_FILE = "users_and_groups.json"

# Models to keep
user_models = ["auth.user", "auth.group"]

with open(INPUT_FILE, "r", encoding="utf-8") as f:
    data = json.load(f)

# Filter user and group records
filtered = [record for record in data if record["model"] in user_models]

# Save filtered records to new file
with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
    json.dump(filtered, f, indent=2)

print(f"✅ Extracted {len(filtered)} user/group records → {OUTPUT_FILE}")
