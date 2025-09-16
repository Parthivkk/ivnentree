import json

salesorder_file = "order_salesorder_cleaned.json"
full_data_file = "data.json"
output_file = "company_contact.json"

# Step 1: Find all referenced contact IDs
contact_ids = set()
with open(salesorder_file, "r") as f:
    orders = json.load(f)
    for entry in orders:
        if entry["model"] == "order.salesorder":
            contact_id = entry["fields"].get("contact")
            if contact_id:
                contact_ids.add(contact_id)

# Step 2: Extract relevant contacts
with open(full_data_file, "r") as f:
    all_data = json.load(f)
    matching_contacts = [
        obj for obj in all_data
        if obj["model"] == "company.contact" and obj["pk"] in contact_ids
    ]

# Save to new fixture
with open(output_file, "w") as f:
    json.dump(matching_contacts, f, indent=2)

print(f"✅ Extracted {len(matching_contacts)} contact(s) to {output_file}")
