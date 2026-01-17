def inject_inventree_support(html: str, api_url: str, token: str) -> str:
    # -------------------------
    # 1. Inject meta tags
    # -------------------------
    if 'name="inventree-api"' not in html:
        html = html.replace(
            '</head>',
            f'''
<meta name="inventree-api" content="{api_url}">
<meta name="inventree-token" content="{token}">
</head>
''',
        )

    # -------------------------
    # 2. Inject tooltip CSS
    # -------------------------
    tooltip_css = '''
#part-tooltip {
    pointer-events: auto;
}
'''

    if '#part-tooltip' not in html:
        if '<style' in html:
            # Inject into existing <style> block
            html = html.replace(
                '</style>',
                f'''
{tooltip_css}
</style>
'''
            )
        else:
            # No <style> tag → create one in <head>
            html = html.replace(
                '</head>',
                f'''
<style type="text/css">
{tooltip_css}
</style>
</head>
'''
            )

    # -------------------------
    # 3. Mark BOM table
    # -------------------------
    html = html.replace(
        '<table class="bom" id="bomtable">',
        '<table class="bom" id="bomtable" data-bom-table data-part-column="Vicharak-PN">'
    )

    # -------------------------
    # 4. Mark PCB canvas container
    # -------------------------
    html = html.replace(
        '<div id="canvasdiv" class="split split-horizontal">',
        '<div id="canvasdiv" class="split split-horizontal" data-pcb-canvas>'
    )

    # -------------------------
    # 5. Add tooltip div + JS
    # -------------------------
    if 'inventree-bom.js' not in html:
        html = html.replace(
            '</body>',
            '''
<div id="part-tooltip" style="display:none;"></div>
<script src="/static/web/inventree/inventree-bom.js"></script>
</body>
'''
        )

    return html
