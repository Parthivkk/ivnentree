import json
import MySQLdb

# Connect to your database
db = MySQLdb.connect(
    host="localhost",
    user="root",
    passwd="your_new_password",
    db="inventree"
)
cursor = db.cursor()

with open("users_owner.json", "r") as f:
    data = json.load(f)

filtered = []
skipped = 0

for obj in data:
    if obj["model"] == "users.owner":
        user_id = obj["fields"].get("user")
        org_id = obj["fields"].get("organization")
        cursor.execute("SELECT COUNT(*) FROM users_owner WHERE user_id=%s AND organization_id=%s", (user_id, org_id))
        if cursor.fetchone()[0] == 0:
            filtered.append(obj)
        else:
            skipped += 1
    else:
        filtered.append(obj)

with open("users_owner_clean.json", "w") as f:
    json.dump(filtered, f, indent=2)

print(f"✅ Cleaned: Skipped {skipped} duplicate entries.")
