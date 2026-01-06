def import_purchase_price_from_excel():
    import pandas as pd
    from decimal import Decimal, InvalidOperation
    from djmoney.money import Money
    from django.utils import timezone
    import math

    from stock.models import StockItem
    from part.models import Part

    EXCEL_PATH = "/home/inventree/import/part_purchase_price.xlsx"
    LOG_FILE = "/home/inventree/import/price_update_result.log"
    CURRENCY = "USD"

    df = pd.read_excel(EXCEL_PATH)

    log_lines = []
    start_time = timezone.now()

    print(f"=== PRICE IMPORT START: {start_time} ===")
    log_lines.append(f"=== PRICE IMPORT START: {start_time} ===\n")

    total_parts = 0
    total_stock_items = 0
    missing_parts = 0
    no_stock_parts = 0
    invalid_price = 0

    for _, row in df.iterrows():
        part_name = str(row.get("part_name", "")).strip()
        raw_price = row.get("purchase_price")

        # 🚫 PRICE VALIDATION (THIS FIXES YOUR ERROR)
        try:
            if raw_price is None or pd.isna(raw_price):
                raise InvalidOperation

            price = Decimal(str(raw_price))

            if not price.is_finite():
                raise InvalidOperation

            if price < 0:
                raise InvalidOperation

        except (InvalidOperation, TypeError):
            msg = f"[INVALID PRICE] {part_name} -> {raw_price}"
            print(msg)
            log_lines.append(msg + "\n")
            invalid_price += 1
            continue

        # --- get part ---
        try:
            part = Part.objects.get(name=part_name)
        except Part.DoesNotExist:
            msg = f"[MISSING PART] {part_name}"
            print(msg)
            log_lines.append(msg + "\n")
            missing_parts += 1
            continue

        qs = StockItem.objects.filter(part=part)
        count = qs.count()

        if count == 0:
            msg = f"[NO STOCK] {part_name}"
            print(msg)
            log_lines.append(msg + "\n")
            no_stock_parts += 1
            continue

        # 🚀 FAST bulk update (SAFE NOW)
        qs.update(purchase_price=Money(price, CURRENCY))
        part.schedule_pricing_update(create=True)

        msg = f"[UPDATED] {part_name} | {price} {CURRENCY} | stock_items={count}"
        print(msg)
        log_lines.append(msg + "\n")

        total_parts += 1
        total_stock_items += count

    end_time = timezone.now()

    summary = [
        "\n=== SUMMARY ===",
        f"Parts updated       : {total_parts}",
        f"Stock items updated : {total_stock_items}",
        f"Missing parts       : {missing_parts}",
        f"No stock parts      : {no_stock_parts}",
        f"Invalid prices      : {invalid_price}",
        f"Start time          : {start_time}",
        f"End time            : {end_time}",
        "=== PRICE IMPORT END ===",
    ]

    for line in summary:
        print(line)
        log_lines.append(line + "\n")

    with open(LOG_FILE, "w") as f:
        f.writelines(log_lines)

    print(f"\n📄 Log file saved at: {LOG_FILE}")

from decimal import Decimal
from djmoney.money import Money
from stock.models import StockItem
from part.models import Part

PART_NAME = "V000010"
PRICE = Decimal("12.34")

part = Part.objects.get(name=PART_NAME)

count = StockItem.objects.filter(part=part).update(
    purchase_price=Money(PRICE, "USD")
)

# trigger pricing update ONCE
part.schedule_pricing_update(create=True)

print(f"✅ Updated {count} stock items for part {part.name}")
