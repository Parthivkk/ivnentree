from django.db import connection
import time

def refresh_all_part_pricing():
    from part.models import Part

    start = time.time()

    part_ids = list(
        Part.objects.all().order_by('-level').values_list('id', flat=True)
    )

    total = len(part_ids)
    chunk_size = 100

    for i in range(0, total, chunk_size):
        chunk_ids = part_ids[i:i + chunk_size]

        parts_qs = Part.objects.filter(id__in=chunk_ids).only('id', 'name')
        parts_map = {p.id: p for p in parts_qs}
        ordered_parts = [parts_map[pid] for pid in chunk_ids if pid in parts_map]

        for index, part in enumerate(ordered_parts, start=i + 1):
            if index % 200 == 0:
                connection.close()

            part.update_pricing()

            if index % 200 == 0 or index == total:
                print(f"[{index}/{total}] Processing...")

    print(f"\n✅ Completed {total} parts in {time.time() - start:.2f}s")