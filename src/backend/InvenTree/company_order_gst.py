#!/usr/bin/env python3
import json

input_file = "data.json"
output_file = "company_address.json"
needed_ids = set()

# Step 1: collect all referenced address_ids from SalesOrders
with open("order_salesorder_cleaned.json", "r", encoding="utf-8") as f:
    sales_orders = json.load(f)
    for entry in sales_orders:
        if entry["model"] == "order.salesorder":
            address_id = entry["fields"].get("address")
            if address_id is not None:
                needed_ids.add(address_id)

# Step 2: extract address records from full dataset
with open(input_file, "r", encoding="utf-8") as f:
    all_data = json.load(f)
    address_records = [rec for rec in all_data if rec["model"] == "company.address" and rec["pk"] in needed_ids]

# Save extracted addresses
with open(output_file, "w", encoding="utf-8") as f:
    json.dump(address_records, f, indent=2)

print(f"✅ Extracted {len(address_records)} addresses to {output_file}")
