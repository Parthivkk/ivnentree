start_id = 12148
end_id = 12759

schlib_items = [
    'Symbol Name',
    'Symbol on Grid (100mil)',
    'Schematic Symbol Fill , Colour code (#FFFFB0)',
    'Symbol Border (Small), Colour code (#800000)',
    'Pin Size 200mil',
    'Check parameter as below',
    'Check all parameters are visible under Symbol or not',
    'Parameter Font size (10), Font Style (Times New Roman), Font colour code (#000080)',
    'Verify all package pin length or Pin delay (For processor and FPGA)',
    'Verify all pins of symbol with datasheet',
]

pcblib_items = [
    'Check Footprint as per the Datasheet',
    'Check pin 1 indication and visibility size',
    'Footprint origin centered (EFC)',
    'Check Top Overlay (no overlap on PAD)',
    'Check 3D body: Mechanical 1, #FF00FF',
    'Check Top Assembly: Mechanical 13, #FF00FF',
    'Check SMD + Through hole paste rules (e.g., HDMI, TYPE-C)',
    'Pin numbering on Top overlay',
    'Pin 1 through-hole should be square',
    'Check polarity markings (e.g., K, +, ESD symbol)',
    'Rectangular pad rounding',
    'Remove Top paste from SMD test points',
    'Check solder mask expansion clearance (2mil)',
    'MH = Mounting Hole, MP = Mounting Pad, EP = Exposed Pad',
]

with open("insert_checklist.sql", "w") as f:
    for part_id in range(start_id, end_id + 1):
        f.write("INSERT INTO part_componentverificationchecklist (item, status, comments, last_updated_date, part_id, category) VALUES\n")
        values = []

        for item in schlib_items:
            values.append(f"('{item}', 0, '', NOW(), {part_id}, 'SCHLIB')")

        for item in pcblib_items:
            values.append(f"('{item}', 0, '', NOW(), {part_id}, 'PCBLIB')")

        f.write(",\n".join(values) + ";\n\n")
