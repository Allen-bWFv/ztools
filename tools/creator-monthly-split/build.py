from pathlib import Path
base=Path(__file__).resolve().parent
src=base/'src'
html=(src/'monthly.html').read_text(encoding='utf8')
for name in ('style.css','monthly.css'):
    html=html.replace(f'<link rel="stylesheet" href="{name}">','<style>\n'+(src/name).read_text(encoding='utf8')+'\n</style>')
for name in ('monthly-core.js','monthly-ui.js'):
    code=(src/name).read_text(encoding='utf8')
    assert '</script' not in code.lower()
    html=html.replace(f'<script defer src="{name}"></script>','')
    html=html.replace('</body>','<script>\n'+code+'\n</script>\n</body>')
for path in ('/creator-royalty-split/','/privacy-policy.html','/'):
    html=html.replace('href="'+path+'"','href="https://easyfunny.fun'+path+'"')
(base/'index.html').write_text(html,encoding='utf8')
