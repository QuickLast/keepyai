"""Produce a private local browser preview from an existing production build."""
import base64, json, re, sys
from pathlib import Path
dist=Path(__file__).resolve().parents[1]/'dist'
out=Path(sys.argv[1])
def uri(p,mime):
 return 'data:'+mime+';base64,'+base64.b64encode(p.read_bytes()).decode('ascii')
html=(dist/'index.html').read_text()
src=re.search(r'<script type="module"[^>]+src="([^"]+)"[^>]*></script>',html)
sty=re.search(r'<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>',html)
script=(dist/src.group(1)).read_text()
pics={p.name:uri(p,'image/svg+xml') for p in (dist/'art').glob('*.svg')}
assert '"./art/"+' in script
script=re.sub(r'"\./art/"\+([A-Za-z_$][\w$]*)',r'window.__keepiArt[\1]',script)
script=script.replace('</script','<\\/script')
css=(dist/sty.group(1)).read_text()
html=html.replace(src.group(0),'').replace(sty.group(0),'<style>'+css+'</style>')
html=re.sub(r'<link rel="(?:manifest|apple-touch-icon|icon)"[^>]+>','',html)
html=html.replace('</body>','<script>window.__keepiArt='+json.dumps(pics)+'</script><script type="module">'+script+'</script></body>')
out.write_text(html)
