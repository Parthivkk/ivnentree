#!/usr/bin/env python3
import json
from pathlib import Path

input_path = Path("order_salesorder.json")
output_path = Path("order_salesorder_cleaned.json")

with input_path.open("r", encoding="utf-8") as f:
    records = json.load(f)

for record in records:
    if record.get("model") == "order.salesorder":
        fields = record.get("fields", {})
        # Option 1: Remove gst_number if null
        if fields.get("gst_number") is None:
            fields.pop("gst_number", None)

        # Option 2: Uncomment to set a default instead
        # if not fields.get("gst_number"):
        #     fields["gst_number"] = "NA"

with output_path.open("w", encoding="utf-8") as f:
    json.dump(records, f, indent=2)

print(f"✅ Cleaned gst_number ➜ {output_path.resolve()}")
