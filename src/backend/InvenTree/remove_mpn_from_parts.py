import json
from pathlib import Path

INPUT_FILE = 'parts_only.json'
OUTPUT_FILE = 'parts_without_mpn.json'

def main():
    # Load the input fixture
    with open(INPUT_FILE, 'r', encoding='utf-8') as f:
        data = json.load(f)

    cleaned = []
    for item in data:
        if item.get("model") == "part.part":
            fields = item.get("fields", {})
            if "MPN" in fields:
                del fields["MPN"]
        cleaned.append(item)

    # Save the cleaned fixture
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(cleaned, f, indent=2, ensure_ascii=False)

    print(f"✅ Removed 'MPN' field and saved to {OUTPUT_FILE}")

if __name__ == "__main__":
    main()
