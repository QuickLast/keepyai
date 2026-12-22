"""Rebuild only a separate static design preview. No changes to the public entry or SW."""
from pathlib import Path
import re, json, hashlib,sys
here=Path(__file__).resolve().parent
root=here.parent
html=(root/'index.html').read_text()
jsPath,cssPath=re.findall(r'assets/index-[a-f0-9]+\.(?:js|css)',html)
js=(root/jsPath).read_text()
css=(root/cssPath).read_text()
def edit(a,b):
 global js
 if js.count(a)!=1:raise ValueError(('expected a single code location',a[:100],js.count(a)))
 js=js.replace(a,b)
def part(start,end,after=''):
 i=js.index(start,js.index(after))
 return js[i:js.index(end,i+len(start))]
def apply():
 global js,css
 for unit in ['profile','motion','plan']:
  if (here/(unit+'.py')).exists():exec((here/(unit+'.py')).read_text(),globals())
  for ext in ['js','css']:
   f=here/(unit+'.'+ext)
   if f.exists():
    if ext=='js':js+='\n'+f.read_text()
    else:css+='\n'+f.read_text()
apply()
# The preview must never install the production service worker.
edit('"serviceWorker"in navigator&&location.protocol!=="file:"','false&&"serviceWorker"in navigator&&location.protocol!=="file:"')
dist=here/'dist';dist.mkdir(exist_ok=True)
(dist/'ui.js').write_text(js)
html=html.replace(jsPath,'design-027/dist/ui.js')
# Preserve original relative CSS asset URLs by writing the CSS alongside the app bundle.
(root/'assets/design-027.css').write_text(css)
html=html.replace(cssPath,'assets/design-027.css')
(root/'design-027.html').write_text(html)
print('design-027.html',hashlib.sha256(js.encode()).hexdigest()[:12])
