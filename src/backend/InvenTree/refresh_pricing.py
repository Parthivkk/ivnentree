from django.db import close_old_connections
from part.models import Part

def run(batch_size=50):
    total = Part.objects.count()
    print(f"Refreshing pricing for {total} parts")

    processed = 0
    last_id = 0

    while True:
        close_old_connections()

        parts = (
            Part.objects
            .filter(id__gt=last_id)
            .order_by('id')[:batch_size]
        )

        if not parts:
            break

        for part in parts:
            try:
                part.update_pricing()
                part.save()
                processed += 1
                last_id = part.id
            except Exception as e:
                print(f"Failed part {part.id}: {e}")

        print(f"Updated {processed}/{total}")

    print(f"Done. Updated {processed} parts")

run()
