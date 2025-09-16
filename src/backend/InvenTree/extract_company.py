# extract_company.py
import json
from pathlib import Path

input_file = Path("data.json")
output_file = Path("company_company.json")

with input_file.open("r", encoding="utf-8") as f:
    data = json.load(f)

filtered = [item for item in data if item.get("model") == "company.company"]

with output_file.open("w", encoding="utf-8") as f:
    json.dump(filtered, f, indent=2)

print(f"✅ Extracted {len(filtered)} company records ➜ {output_file}")
