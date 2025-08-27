import requests
from django.conf import settings
import json
import time
import phonenumbers


# This is where we would store the expiration time for the token
# For now, let's assume it will be stored in memory (you can store this in a database or a file for persistent storage)
token_cache = {
    "access_token": None,
    "expires_at": 0  # Timestamp when the token expires
}

def get_zoho_access_token():
    # Check if the token is still valid
    current_time = int(time.time())  # Get the current time in seconds
    if token_cache["access_token"] and token_cache["expires_at"] > current_time:
        # Token is still valid, no need to refresh
        # print("[DEBUG] Using cached Zoho access token.")
        return token_cache["access_token"]

    # If the token is expired or doesn't exist, refresh it
    client_id = settings.ZOHO_BOOKS["client_id"]
    client_secret = settings.ZOHO_BOOKS["client_secret"]
    refresh_token = settings.ZOHO_BOOKS["refresh_token"]
    zoho_domain = settings.ZOHO_BOOKS.get("domain", "https://accounts.zoho.in")

    token_url = f"{zoho_domain}/oauth/v2/token"

    payload = {
        "refresh_token": refresh_token,
        "client_id": client_id,
        "client_secret": client_secret,
        "grant_type": "refresh_token"
    }

    response = requests.post(token_url, data=payload)
    response_data = response.json()
    # print(f"[DEBUG] Zoho token response: {response_data}")

    if response.status_code != 200:
        raise Exception(f"Failed to refresh Zoho token: {response_data}")

    # Cache the new token and expiration time
    access_token = response_data["access_token"]
    expires_in = response_data.get("expires_in", 3600)  # Default to 3600 seconds if not specified

    token_cache["access_token"] = access_token
    token_cache["expires_at"] = current_time + expires_in  # Set expiration time

    return access_token

# token = get_zoho_access_token()
# print(f"[DEBUG] Zoho access token: {token[:10]}...")  # Print only the first 10 characters for security
# token = get_zoho_access_token()
# print(f"[DEBUG] Zoho access token: {token[:10]}...")  # Print only the first 10 characters for security


def get_zoho_customers():
    url = "https://www.zohoapis.in/books/v3/customers"
    params = {
        "organization_id": settings.ZOHO_BOOKS["organization_id"]
    }
    headers = {
        "Authorization": f"Zoho-oauthtoken {get_zoho_access_token()}",
        "Content-Type": "application/json"
    }

    response = requests.get(url, headers=headers, params=params)
    response.raise_for_status()
    
    data = response.json()
    # print(f"[DEBUG] Zoho API Response: {data}")
    customers = data.get("contacts", [])

    return customers

import re

def format_phone(phone):
    # Remove all non-digit characters except leading '+'
    phone = re.sub(r'[^\d+]', '', phone)

    if phone.startswith('+') and len(phone) > 5:
        country_code = phone[1:3]  # Adjust depending on country codes
        number = phone[3:]
        # Break into chunks like 3-3-4
        formatted_number = f"+{country_code}-{number[:3]}{number[3:6]}{number[6:]}"
        return formatted_number

    return phone  # Return as is if formatting fails


def normalize_phone_e164(phone, default_region='IN'):
    """
    Normalize a phone number to E.164 format (e.g., +911234567890).
    If parsing fails, fallback to removing non-digit characters.
    """
    try:
        parsed = phonenumbers.parse(phone, default_region)
        if phonenumbers.is_valid_number(parsed):
            return phonenumbers.format_number(parsed, phonenumbers.PhoneNumberFormat.E164)
    except phonenumbers.NumberParseException:
        pass
    # Fallback: remove all non-digits and assume it's local
    return re.sub(r'\D', '', phone or '')



def create_zoho_customer(customer):
    url = "https://www.zohoapis.in/books/v3/contacts"
    token = get_zoho_access_token()
    # print(f"[DEBUG] Token used in create_zoho_customer: {token[:10]}...")

    # print customer
    print(f"[DEBUG] Creating Zoho customer for: {customer}")
    for key, value in customer.__dict__.items():
        print(f"[DEBUG] {key}: {value}")
        pass

    # debug address
    print(f"[DEBUG] Customer address: {customer.address}")

    headers = {
        "Authorization": f"Zoho-oauthtoken {token}",
        "Content-Type": "application/json"
    }

    # Define main contact email and name
    contact_name = customer.contact or customer.individual_name or customer.name or "Unnamed Contact"
    primary_email = customer.email or ""
    
    # Example additional emails (you can get these from your model or metadata)
    extra_emails = getattr(customer, "metadata", {}).get("extra_emails", [])

    # Build contact persons
    contact_persons = [
        {
            "first_name": contact_name.split()[0],
            "last_name": contact_name.split()[1] if len(contact_name.split()) > 1 else "",
            "email": primary_email,
            "phone": customer.phone,
            # "phone": format_phone(customer.phone)

        }
    ]


    for email in enumerate(extra_emails):
        contact_persons.append({
            "email": email
        })
    # Log all primary address fields
    addr = getattr(customer, 'primary_address', None)
    if addr:
        print("[DEBUG] Customer primary address fields:")
        print(f"  Line 1:     {getattr(addr, 'line1', None)}")
        print(f"  Line 2:     {getattr(addr, 'line2', None)}")
        print(f"  City:       {getattr(addr, 'postal_city', None)}")
        print(f"  State:      {getattr(addr, 'province', None)}")
        print(f"  Postcode:   {getattr(addr, 'postal_code', None)}")
        print(f"  Country:    {getattr(addr, 'country', None)}")
        
        print(f"  Company:    {customer.name}")
        billing_address = {
            
            "attention": customer.contact or customer.individual_name or customer.name or "Unnamed Contact",
            "address": getattr(addr, 'line1', '') or '',
            "street2": getattr(addr, 'line2', '') or '',
            "city": getattr(addr, 'postal_city', '') or '',
            "state": getattr(addr, 'province', '') or '',
            "zip": getattr(addr, 'postal_code', '') or '',
            "country": getattr(addr, 'country', '') or '',
            "phone": customer.phone or ''
        }
    else:
        print("[DEBUG] No primary address set for customer.")
        billing_address = {
            "address": customer.address or '',
            "phone": customer.phone or ''
        }

    payload = {
        "company_name": customer.name or "Unnamed Company",
        "contact_name": contact_name,
        "email": primary_email,
        "contact_persons": contact_persons,
        "billing_address": billing_address,
        "shipping_address": billing_address,
    }

    # If the customer is B2B and has a valid GST number
    
    if customer.gst_number and customer.gst_number.lower() != "nil":
            payload["gst_treatment"] = "business_gst"
            payload["gst_no"] = customer.gst_number
            print(f"[DEBUG] Added GST Info: {customer.gst_number}")
    else:
            print("[DEBUG] B2B customer does not have a valid GST number")

    print(f"[DEBUG] Zoho create customer payload: {json.dumps(payload, indent=2)}")

    params = {"organization_id": settings.ZOHO_BOOKS["organization_id"]}

    try:
        res = requests.post(url, headers=headers, params=params, json=payload)
        print("[DEBUG] Zoho create customer response:", res.status_code, res.text)
        res.raise_for_status()

        response_json = res.json()
        message = response_json.get("message", "Customer created.")
        contact_id = response_json.get("contact", {}).get("contact_id")
        return {
            "message": message,
            "contact_id": contact_id
        }

    except requests.exceptions.HTTPError as e:
        try:
            error_response = res.json()
            error_message = error_response.get("message", "Unknown error occurred.")
        except Exception:
            error_message = str(e)
        
        print(f"[ERROR] Zoho API Error: {error_message}")
        return error_message



def get_zoho_items():
    url = "https://www.zohoapis.in/books/v3/items"
    token = get_zoho_access_token()
    headers = {
        "Authorization": f"Zoho-oauthtoken {token}",
        "Content-Type": "application/json"
    }
    params = {"organization_id": settings.ZOHO_BOOKS["organization_id"]}
    res = requests.get(url, headers=headers, params=params)
    res.raise_for_status()
    return res.json().get("items", [])

def create_zoho_item(line):
    
    part = line.part
    rate = float(line.sale_price.amount)
    
    # print(f"[DEBUG] Creating Zoho item for part: {part.full_name}")
    # for key, value in part.__dict__.items():
    #     print(f"[DEBUG] {key}: {value}")
    
    if part:
        category = getattr(part, 'category', None)
        if category:
            print(f"part_category: {category.name}")
        else:
            print("part_category: None")
    

    
    url = "https://www.zohoapis.in/books/v3/items"
    token = get_zoho_access_token()
    headers = {
        "Authorization": f"Zoho-oauthtoken {token}",
        "Content-Type": "application/json"
    }
    payload = {
        "name": category.name if category else part.full_name,
        "rate": rate,
        "description": part.description or part.full_name,
        "unit": part.units or "nos",
    }
    
    # debug item playload
    print(f"[DEBUG] Zoho item payload: {json.dumps(payload, indent=2)}")
    
    params = {"organization_id": settings.ZOHO_BOOKS["organization_id"]}
    res = requests.post(url, headers=headers, params=params, json=payload)
    res.raise_for_status()
    return res.json()["item"]["item_id"]