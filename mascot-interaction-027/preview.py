"""Create a separate UI preview with no changes to the source or the technical merge."""
from pathlib import Path
import sys
src=Path(__file__).resolve().parent
base=Path(sys.argv[1]).resolve()
js=(base/'design-027/dist/ui.js').read_text()
def edit(a,b):
 global js
 if js.count(a)!=1:raise ValueError((a,js.count(a)))
 js=js.replace(a,b)
prefs='o.jsx(Ca,{label:"Скрывать детали задач",checked:O.privacy,onChange:v=>Nt({privacy:v})})'
edit(prefs,prefs+',o.jsx(KmPrefs,{scope:s,privacy:O.privacy,guest:kyGuest})')
edit('ky27Gesture(button,who);','''if(button.matches('.ky-playmate')){
 kmMove(button,who);
 button.dispatchEvent(new CustomEvent('keepy-mascot-tap',{bubbles:true,detail:{who,held:kmHeld(button)}}))
 }else ky27Gesture(button,who);''')
edit('className:"ky-playmate","data-tone"', '''className:"ky-playmate",
 onPointerDown:e=>kmPress(e.currentTarget,e),onPointerUp:e=>kmReleased(e.currentTarget,e),
 onPointerCancel:e=>{e.currentTarget.kmHold=null},
 onKeyDown:e=>{if(e.key===" "||e.key==="Enter"){if(e.repeat)e.preventDefault();else kmPress(e.currentTarget,e)}},
 onKeyUp:e=>{if(e.key===" ")kmReleased(e.currentTarget,e)},
 "data-tone"''')
props='scope:s,guest:kyGuest,privacy:O.privacy,busy:!!O.focus?.id,who:__km.who||O.character,today:N==="today"&&yt===Xe'
slot='o.jsx(KmBubble,{'+props+'})'
for a in ['!kyGuest?o.jsx(r1,{enabled:h.p.enabled','Object.keys(dr).map(v=>o.jsx(an,{title:dr[v],sub:','o.jsx(at,{onClick:()=>kyFirst?Fn(kyFirst):Nn()','o.jsx("h2",{children:__km.who?__keepyMascotNames()[__km.who][0]:Bs[O.character]})']:
 edit(a,slot+','+a)
a='o.jsx("p",{children:__keepyAuditLine(__km.who||O.character,"welcome")})'
header='o.jsx("h2",{children:"С чего начнём?"})'
edit(header+','+a,'o.jsx(KmBubble,{'+props+',fallback:'+a+',heading:'+header+'})')
js+='\n'+(src/'interaction.js').read_text()+'\n'+(src/'binding.js').read_text()
(src/'app.js').write_text(js)
(src/'app.css').write_text((base/'assets/design-027.css').read_text()+'\n'+(src/'interaction.css').read_text())
(src/'app.html').write_text((base/'design-027.html').read_text().replace('design-027/dist/ui.js','mascot-interaction-027/app.js').replace('assets/design-027.css','assets/mascot-interaction-027.css'))

