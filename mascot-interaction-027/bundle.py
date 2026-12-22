from pathlib import Path
import re,base64
root=Path('../design27/base')
def bundle(name,s):
 for path in set(re.findall(r'\.\./(?:art|assets)/[\w-]+\.svg',s)):
  s=s.replace(path,'data:image/svg+xml;base64,'+base64.b64encode((root/path[3:]).read_bytes()).decode())
 Path(name).write_text(s)
bundle('Keepy-speed.html',Path('speed.html').read_text())
