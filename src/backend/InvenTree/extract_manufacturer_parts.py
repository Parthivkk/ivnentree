import json

# Input and output filenames
input_file = "data.json"
output_file = "company_manufacturerpart.json"

# The model we want to extract
target_model = "company.manufacturerpart"

with open(input_file, "r") as f:
    data = json.load(f)

# Filter the list to only keep objects of the target model
filtered_data = [obj for obj in data if obj.get("model") == target_model]

# Write the filtered list to a new file
with open(output_file, "w") as f:
    json.dump(filtered_data, f, indent=2)

print(f"Extracted {len(filtered_data)} objects to {output_file}")
