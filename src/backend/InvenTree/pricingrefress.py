import requests

BASE_URL = "http://localhost:8000/api"
TOKEN = "WobHEt8YmelBTMXNELxTjnEF6whqoNZt"

headers = {"Authorization": f"Token {TOKEN}"}

# Get all parts (paginate if needed)
resp = requests.get(f"{BASE_URL}/part/", headers=headers)
parts = resp.json().get("results", [])

for part in parts:
    pk = part["pk"]
    url = f"{BASE_URL}/part/{pk}/pricing/"
    r = requests.patch(url, json={"update": True}, headers=headers)
    print(f"Part {pk}: {r.status_code}")
