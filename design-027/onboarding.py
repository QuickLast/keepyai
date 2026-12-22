"""Bundle the isolated walkthrough with unchanged local art, tap and optional parser fixture."""
from pathlib import Path
import json,hashlib,base64,sys,re
src=Path(__file__).resolve().parent
root=src.parent
page=(src/'onboarding.html').read_text()
if len(sys.argv)>1:
 diff=Path(sys.argv[1]).read_text().split('diff --git ')[1]
 pack=json.loads('\n'.join(l[1:] for l in diff.splitlines() if l.startswith('+') and not l.startswith('+++')))
 phrase=pack['replacements'][0][1]
 assert hashlib.sha256(phrase.encode()).hexdigest()=='985434e77e6259dcf375c8f6d78ef39810ffd7bfb22218a7f37d4722110141ea'
 page=page.replace('/*VOICE_FIXTURE*/',phrase)
js=(root/'assets/index-2805ad7208866856.js').read_text()
cue=js[js.index('function keepyCue('):js.index('const keepySounds=')]
assert cue.strip().endswith('return data;\n}')
page=page.replace('/*SOUND_FIXTURE*/',cue)
for path in set(re.findall(r'\.\./(?:art/[a-z0-9-]+\.svg|icon-192\.png)',page)):
 mime='png' if path.endswith('.png') else 'svg+xml'
 page=page.replace(path,'data:image/'+mime+';base64,'+base64.b64encode((src/path).read_bytes()).decode())
Path('Keepy-onboarding-027.html').write_text(page)

