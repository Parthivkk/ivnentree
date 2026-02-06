import re

def inject_inventree_support(html: str, api_url: str, token: str) -> str:
    # 1. Inject meta tags
    if 'name="inventree-api"' not in html:
        html = html.replace(
            '</head>',
            f'''
<meta name="inventree-api" content="{api_url}">
<meta name="inventree-token" content="{token}">
</head>
'''
        )

    # 2. Inject tooltip CSS
    tooltip_css = '''
#part-tooltip {
    pointer-events: auto;
}
'''

    if '#part-tooltip' not in html:
        if '<style' in html:
            html = html.replace('</style>', f'{tooltip_css}\n</style>')
        else:
            html = html.replace(
                '</head>',
                f'''
<style type="text/css">
{tooltip_css}
</style>
</head>
'''
            )

    # 3. Mark BOM table (ROBUST)
    if 'data-bom-table' not in html:
        html = re.sub(
            r'<table([^>]*\bid\s*=\s*"bomtable"[^>]*)>',
            r'<table\1 data-bom-table data-part-column="Vicharak-PN">',
            html,
            flags=re.IGNORECASE
        )

    # 4. Mark PCB canvas container (ROBUST)
    if 'data-pcb-canvas' not in html:
        html = re.sub(
            r'<div([^>]*\bid\s*=\s*"canvasdiv"[^>]*)>',
            r'<div\1 data-pcb-canvas>',
            html,
            flags=re.IGNORECASE
        )

    # 5. Add tooltip div + JS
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
