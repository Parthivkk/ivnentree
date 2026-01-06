import requests
from django.db import transaction
from order.models import SalesOrder
from order.status_codes import SalesOrderStatus
from InvenTree.helpers import str2bool
from datetime import datetime
from InvenTree.helpers import current_date
import os
import json
from datetime import datetime


DTDC_API_URL = "https://dtdcapi.shipsy.io/api/customer/integration/consignment/track"
DTDC_HEADERS = {
    "api-key": "ff80cd3ece4fb2c2908530f75eb091"
}


DTDC_STATUS_FILE = "/home/inventree/logs/dtdc_auto_ship_status.json"


def log_dtdc_status(payload: dict):
    os.makedirs(os.path.dirname(DTDC_STATUS_FILE), exist_ok=True)
    payload["logged_at"] = datetime.utcnow().isoformat()

    try:
        data = []

        if os.path.exists(DTDC_STATUS_FILE):
            try:
                with open(DTDC_STATUS_FILE, "r") as f:
                    data = json.load(f)
                    if not isinstance(data, list):
                        data = []
            except json.JSONDecodeError:
                # file exists but is empty/corrupt
                data = []

        data.append(payload)

        with open(DTDC_STATUS_FILE, "w") as f:
            json.dump(data, f, indent=2)

    except Exception as e:
        print(f"⚠️ Failed to write DTDC log: {e}")

def dtdc_is_delivered(data):
    """
    Returns (True, delivery_date) if DTDC confirms delivery
    """
    for event in data.get("events", []):
        if event.get("type") == "delivered":
            ts = event.get("event_time")
            if ts:
                return True, datetime.fromtimestamp(ts / 1000).date()
            return True, current_date()

    return False, None

def auto_ship_all_inprogress_sales_orders_dtdc(user=None, limit=None):
    """
    Check DTDC delivery status for ALL IN_PROGRESS sales orders
    Uses the single-order function internally
    """

    qs = SalesOrder.objects.filter(
        status=SalesOrderStatus.IN_PROGRESS.value
    ).order_by("id")

    if limit:
        qs = qs[:limit]  # useful for testing

    summary = {
        "processed": 0,
        "shipped": 0,
        "skipped": 0,
        "errors": 0,
    }

    for order in qs:
        summary["processed"] += 1

        print(f"\n➡️ Checking Order {order.reference} (ID={order.pk})")

        try:
            result = auto_ship_single_sales_order_dtdc(
                order_id=order.pk,
                user=user
            )

            print(f"   Result: {result}")

            if result.startswith("✅"):
                summary["shipped"] += 1
            else:
                summary["skipped"] += 1

        except Exception as e:
            summary["errors"] += 1
            print(f"   ❌ ERROR: {e}")

            log_dtdc_status({
                "order_id": order.pk,
                "order_reference": order.reference,
                "result": "UNEXPECTED_ERROR",
                "error": str(e)
            })

    return summary

def auto_ship_single_sales_order_dtdc(order_id, user=None):
    """
    Checks DTDC delivery status for ONE sales order
    Marks order as SHIPPED if all shipments are delivered
    Stores status in a single log file
    """

    try:
        order = SalesOrder.objects.get(pk=order_id)
    except SalesOrder.DoesNotExist:
        log_dtdc_status({
            "order_id": order_id,
            "result": "ORDER_NOT_FOUND"
        })
        return f"❌ SalesOrder {order_id} not found"

    if order.status != SalesOrderStatus.IN_PROGRESS.value:
        log_dtdc_status({
            "order_id": order.pk,
            "order_reference": order.reference,
            "result": "NOT_IN_PROGRESS",
            "current_status": order.status
        })
        return f"⚠️ Order {order.reference} is not IN_PROGRESS"

    shipments = order.shipments.all()

    if not shipments.exists():
        log_dtdc_status({
            "order_id": order.pk,
            "order_reference": order.reference,
            "result": "NO_SHIPMENTS"
        })
        return f"⚠️ Order {order.reference} has no shipments"

    for shipment in shipments:
        tracking_number = shipment.tracking_number

        if not tracking_number:
            log_dtdc_status({
                "order_id": order.pk,
                "shipment_id": shipment.pk,
                "result": "NO_TRACKING_NUMBER"
            })
            return f"❌ Shipment {shipment.pk} has no tracking number"

        response = None
        last_error = None

        for attempt in (1, 2):  # retry once
            try:
                response = requests.get(
                    DTDC_API_URL,
                    headers=DTDC_HEADERS,
                    params={"reference_number": tracking_number},
                    timeout=10 if attempt == 1 else 20,
                )
                break
            except requests.exceptions.ConnectTimeout as e:
                last_error = f"timeout on attempt {attempt}"
            except Exception as e:
                last_error = str(e)
                break

        if response is None:
            log_dtdc_status({
                "order_id": order.pk,
                "shipment_id": shipment.pk,
                "tracking_number": tracking_number,
                "result": "DTDC_TIMEOUT",
                "error": last_error
            })
            return f"❌ DTDC API timeout for {tracking_number}"

        if response.status_code != 200:
            log_dtdc_status({
                "order_id": order.pk,
                "shipment_id": shipment.pk,
                "tracking_number": tracking_number,
                "result": "DTDC_API_FAILED",
                "status_code": response.status_code
            })
            return f"❌ DTDC API failed ({response.status_code}) for {tracking_number}"

        data = response.json()
        delivered, delivery_date = dtdc_is_delivered(data)

        log_dtdc_status({
            "order_id": order.pk,
            "order_reference": order.reference,
            "shipment_id": shipment.pk,
            "tracking_number": tracking_number,
            "dtdc_status": data.get("status"),
            "delivered": delivered,
            "delivery_date": str(delivery_date) if delivery_date else None
        })

        if not delivered:
            return f"❌ Shipment {tracking_number} NOT delivered yet"

        # Save delivery date once
        if shipment.delivery_date is None:
            shipment.delivery_date = delivery_date
            shipment.save(update_fields=["delivery_date"])

    # ✅ ALL shipments delivered → mark order as SHIPPED
    with transaction.atomic():
        order.ship_order(
            user=user,
            allow_incomplete_lines=True
        )

    log_dtdc_status({
        "order_id": order.pk,
        "order_reference": order.reference,
        "result": "ORDER_MARKED_SHIPPED"
    })

    return f"✅ Order {order.reference} marked as SHIPPED (DTDC verified)"
