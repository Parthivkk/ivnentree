import json

with open("data.json", "r", encoding="utf-8") as f:
    all_data = json.load(f)

# Group records by model
models = {

    "company.company": [],
    "company.supplierpart": [],
    "part.part": []
}

for item in all_data:
    model = item.get("model")
    if model in models:
        models[model].append(item)

# Save each model as a separate file
for model_name, records in models.items():
    filename = model_name.replace(".", "_") + ".json"
    with open(filename, "w", encoding="utf-8") as f:
        json.dump(records, f, indent=2)
    print(f"✅ Saved {len(records)} records to {filename}")
