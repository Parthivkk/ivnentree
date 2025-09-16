
#!/usr/bin/env python3

import json
from pathlib import Path

# Input file and output files
input_file = Path("data.json")
shipment_output = Path("order.salesordershipment.json")
lineitem_output = Path("order.salesorderallocation.json")


# Models to extract
shipment_model = "order.salesordershipment"
lineitem_model = "order.salesorderallocation"

def main():
    if not input_file.exists():
        print(f"❌ File not found: {input_file}")
        return

    with input_file.open("r", encoding="utf-8") as f:
        data = json.load(f)

    shipments = [entry for entry in data if entry.get("model") == shipment_model]
    lineitems = [entry for entry in data if entry.get("model") == lineitem_model]

    if shipments:
        with shipment_output.open("w", encoding="utf-8") as f:
            json.dump(shipments, f, indent=2)
        print(f"✅ Extracted {len(shipments)} shipments to {shipment_output}")

    else:
        print("⚠️ No shipment records found.")

    if lineitems:
        with lineitem_output.open("w", encoding="utf-8") as f:
            json.dump(lineitems, f, indent=2)
        print(f"✅ Extracted {len(lineitems)} line items to {lineitem_output}")
    else:
        print("⚠️ No line item records found.")

if __name__ == "__main__":
    main()
