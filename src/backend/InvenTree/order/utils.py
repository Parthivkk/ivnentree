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


from decimal import Decimal
from stock.models import StockItem, StockHistoryCode
from order.models import PurchaseOrder, PurchaseOrderStatus


PRICE_TOLERANCE = Decimal("0.00001")


def reset_stock_price_to_base_purchase_price(po_id: int):
    """
    Reset StockItem.purchase_price to PO line purchase_price
    (WITHOUT tax + shipping).

    - Works only for COMPLETED PO
    - Safe to re-run
    """

    po = PurchaseOrder.objects.get(pk=po_id)

    if po.status != PurchaseOrderStatus.COMPLETE.value:
        raise ValueError("PO must be COMPLETED")

    print(f"\n📦 Resetting stock prices for PO {po.reference}")

    stock_items = StockItem.objects.filter(
        purchase_order=po,
        purchase_price__isnull=False
    )

    for item in stock_items:
        line = item.supplier_part.purchase_order_line_items.filter(
            order=po
        ).first()

        if not line or not line.purchase_price:
            continue

        expected_price = line.purchase_price  # ❗ NO tax, NO shipping
        actual_price = item.purchase_price

        diff = abs(
            Decimal(actual_price.amount) -
            Decimal(expected_price.amount)
        )

        if diff <= PRICE_TOLERANCE:
            continue  # already base price

        print(
            f"❌ StockItem {item.pk}: "
            f"{actual_price} → {expected_price}"
        )

        item.purchase_price = expected_price
        item.save(update_fields=["purchase_price"])

        item.add_tracking_entry(
            StockHistoryCode.EDITED,
            user=None,
            notes=(
                f"Reset purchase price to base PO price "
                f"(tax/shipping excluded) from PO {po.reference}"
            ),
        )

    print(f"✅ PO {po.reference} stock prices reset")

import sys
from contextlib import redirect_stdout


def run_reset_stock_price_range(start_id=26, end_id=36, log_file="reset_stock_price.log"):
    """
    Run reset_stock_price_to_base_purchase_price for a range of PO IDs
    and log output to both terminal and file.
    """

    class Tee:
        def __init__(self, file):
            self.file = file
            self.stdout = sys.stdout

        def write(self, data):
            self.stdout.write(data)
            self.file.write(data)

        def flush(self):
            self.stdout.flush()
            self.file.flush()

    print(f"\n📄 Logging output to: {log_file}\n")

    with open(log_file, "w") as f:
        tee = Tee(f)

        with redirect_stdout(tee):
            for po_id in range(start_id, end_id + 1):
                try:
                    reset_stock_price_to_base_purchase_price(po_id)
                except Exception as e:
                    print(f"⚠️ Error processing PO {po_id}: {e}")

    print("\n✅ Completed processing PO range.")
    
from django.db.models import Sum

def distribute_tax_correct(po_id=None):

    if po_id:
        pos = PurchaseOrder.objects.filter(
            pk=po_id,
            status=PurchaseOrderStatus.COMPLETE.value
        )
    else:
        pos = PurchaseOrder.objects.filter(
            status=PurchaseOrderStatus.COMPLETE.value
        )

    print(f"\n🔎 Found {pos.count()} completed PO(s)")

    for po in pos:

        print(f"\n📦 Processing PO: {po.pk} ({po.reference})")

        total_tax = Decimal(po.total_tax_inr or 0)

        if total_tax <= 1:
            print("⚠ No tax, skipped")
            continue

        total_qty = po.lines.aggregate(
            total=Sum("quantity")
        )["total"] or Decimal("0")

        if total_qty <= 0:
            print("⚠ No quantity, skipped")
            continue

        tax_per_unit = (total_tax / total_qty).quantize(
            Decimal("0.000001"),
            rounding=ROUND_HALF_UP
        )

        print(f"💰 Total Tax: {total_tax}")
        print(f"📊 Total Qty: {total_qty}")
        print(f"➡ Tax per Unit: {tax_per_unit}")

        distributed_total = Decimal("0")
        lines = list(po.lines.all())

        for i, line in enumerate(lines):
            qty = Decimal(line.quantity)

            part_name = (
                line.part.part.name
                if line.part and line.part.part else "Unknown Part"
            )
            sku = line.part.SKU if line.part else "N/A"

            # ✅ Duty calculation
            if i == len(lines) - 1:
                line_tax = total_tax - distributed_total
            else:
                line_tax = (qty * tax_per_unit).quantize(
                    Decimal("0.01"),
                    rounding=ROUND_HALF_UP
                )
                distributed_total += line_tax

            # ✅ SET VALUES
            line.duty_charge_inr = line_tax
            line.gst_percent = 18   # 🔥 NEW LINE ADDED

            line.save()

            print(
                f"🧾 Line {line.pk} | Part: {part_name} | SKU: {sku} | "
                f"Qty: {qty} | Duty: {line_tax} | GST: {line.gst_percent}%"
            )

        print(f"✅ PO {po.pk} completed | Total Distributed: {total_tax}")


def update_received_stock_landed_price(po_id=None):
    """
    Update stock items purchase_price using landed_unit_price
    """

    if po_id:
        pos = PurchaseOrder.objects.filter(
            pk=po_id,
            status=PurchaseOrderStatus.COMPLETE.value
        )
    else:
        pos = PurchaseOrder.objects.filter(
            status=PurchaseOrderStatus.COMPLETE.value
        )

    print(f"\n🔎 Found {pos.count()} completed PO(s)")

    for po in pos:

        print(f"\n📦 Processing PO: {po.pk} ({po.reference})")

        for line in po.lines.all():

            part_name = (
                line.part.part.name
                if line.part and line.part.part else "Unknown Part"
            )

            # ✅ Get landed price
            landed_price = line.landed_unit_price()

            if not landed_price:
                print(f"⚠ Line {line.pk} skipped (no landed price)")
                continue

            print(f"\n🧾 Line {line.pk} | Part: {part_name}")
            print(f"➡ Landed Unit Price: {landed_price}")

            # ✅ Find all stock items from this PO line
            stock_items = StockItem.objects.filter(
                purchase_order=po,
                supplier_part=line.part
            )

            for item in stock_items:

                old_price = item.purchase_price

                item.purchase_price = landed_price
                item.save()

                print(
                    f"   🔄 StockItem {item.pk} updated | "
                    f"{old_price} → {landed_price}"
                )

        print(f"✅ PO {po.pk} stock updated")     
        