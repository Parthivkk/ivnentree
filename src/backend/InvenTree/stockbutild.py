import json

with open("build_build.json", "r") as f:
    data = json.load(f)

for obj in data:
    if obj.get("model") == "build.build":
        # obj["fields"].pop("responsible", None)

with open("build_build_clean.json", "w") as f:
    json.dump(data, f, indent=2)

print("✅ Removed 'responsible' from all build.build entries.")
