import requests
from django.conf import settings

SAFE_STATUSES = {"pending", "processing", "on-hold"}

def wc_api_url(path):
    wc = settings.WORDPRESS_STORE
    base = wc["url"].rstrip("/")
    version = wc.get("version", "wc/v3")

    # PLAIN PERMALINKS
    return f"{base}/?rest_route=/{version}/{path.lstrip('/')}"

def update_wc_order_address(order_id, company, address):
    wc = settings.WORDPRESS_STORE

    update_url = wc_api_url(f"orders/{order_id}")

    payload = {
        "billing": {
            "address_1": address.line1,
            "address_2": address.line2,
            "city": address.postal_city,
            "state": address.province,
            "postcode": address.postal_code,
            "country": address.country,
            "email": company.email,
            "phone": company.phone,
        },
        "shipping": {
            "address_1": address.line1,
            "address_2": address.line2,
            "city": address.postal_city,
            "state": address.province,
            "postcode": address.postal_code,
            "country": address.country,
        }
    }

    r = requests.put(
        update_url,
        json=payload,
        auth=(wc["consumer_key"], wc["consumer_secret"]),
        verify=wc.get("verify_ssl", True),
        timeout=10
    )

    return r.status_code
