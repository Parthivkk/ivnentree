# extract_salesorder.py
import json
from pathlib import Path

input_file = Path("data.json")
output_file = Path("order_salesorder.json")

with input_file.open("r", encoding="utf-8") as f:
    records = json.load(f)

filtered = [r for r in records if r.get("model") == "part.partpricing"]

with output_file.open("w", encoding="utf-8") as f:
    json.dump(filtered, f, indent=2)

print(f"✅ Extracted {len(filtered)} sales orders ➜ {output_file}")
