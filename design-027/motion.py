# Front-end only. Preserve original silhouettes. Reuse the existing character and tone keys.
import urllib.parse
faces={
 'ugolyok':('M57 99q5-7','<ellipse cx="53"',[
 'M57 99q5-7 11 0m23 0q5-7 11 0M74 110q6 8 12 0',
 'M60 97v4m39-4v4M76 110q5 3 10 0',
 'M55 94l11 3m26 0 11-3M62 100v2m35-2v2M75 111h10']),
 'kremen':('M49 78l21','<path d="M124 44',[
 'M50 82q8-6 16-2m28 1q9-4 16 1M57 92q5-6 11 0m26 0q6-6 11 0M74 102q7 7 14 0',
 'M51 82h16m27 0h16M62 90v3m37-3v3M75 104h12',
 'M49 78l21 8m41-8-21 8M61 92h3m35 0h3M73 104h16']),
 'shoroh':('M61 92q6','<path d="M21 57',[
 'M61 92q6-6 13-1m20 1q7-7 15-3M80 104q9 8 17-2',
 'M67 90v4m35-5v4M79 103q8 5 17-2',
 'M60 85l13 4m23-1 12-5M68 94h2m30-1h2M81 105l12-1']),
 'tochka':('cx="68" cy="91"','<circle cx="125"',[
 'M62 92q6-8 12 0m12 0q6-8 12 0M74 102q6 6 12 0',
 'M68 89v4m24-4v4M79 102h2',
 'M61 86l12 2m14 0 12-2M68 93h1m22 0h1M75 103h10'])
}
variants={}
for who,(start,stop,paths) in faces.items():
 src=next((root/'assets').glob('pro-'+who+'-*.svg')).read_text()
 i=src.rindex('<',0,src.index(start))
 j=src.index(stop,i)
 color=['#573021','#303449','#372858','#254F4B'][list(faces).index(who)]
 variants[who]={}
 for tone,path in zip(('gentle','direct','strict'),paths):
  svg=src[:i]+f'<path d="{path}" fill="none" stroke="{color}" stroke-width="4.2" stroke-linecap="round"/>'+src[j:]
  variants[who][tone]='data:image/svg+xml,'+urllib.parse.quote(svg)
edit('function __KeepyMascotArt({who,size,motion})','function __KeepyMascotArt({who,size,motion,tone})')
edit('src:"./"+__keepyMascotArt()[who]','src:('+json.dumps(variants)+')[who]?.[tone]||"./"+__keepyMascotArt()[who]')
edit('__KeepyMascotArt,{who:t,size:s,motion:', '__KeepyMascotArt,{who:t,size:s,tone:r,motion:')
edit('function zh({character:s,now:t,large:a=!1})','function zh({character:s,now:t,large:a=!1,tone})')
edit('__KeepyMascotArt,{who:s,size:a?152:108,motion:', '__KeepyMascotArt,{who:s,size:a?152:108,tone,motion:')
assert js.count('character:__km.who||O.character,now:$e')==3
js=js.replace('character:__km.who||O.character,now:$e','character:__km.who||O.character,now:$e,tone:O.tone')
edit('У выбранного персонажа Pro свой голос. Эти настройки тона действуют для Солнца, Совы и Мопса.','Тон меняет выражение лица и движения. У персонажей Pro остаются свои фразы.')
edit('sub:Ti(O.character,v),selected:O.tone===v','sub:__km.who?({gentle:"Улыбка и плавный наклон",direct:"Спокойный взгляд и короткий кивок",strict:"Сосредоточенный взгляд и чёткий отклик"})[v]:Ti(O.character,v),selected:O.tone===v')
edit('o.jsx(Xt,{size:76,character:__km.who||O.character,tone:O.tone})','o.jsx(KeepyPlaymate,{who:__km.who||O.character,children:o.jsx(Xt,{size:76,character:__km.who||O.character,tone:O.tone})})')
edit('className:"ky-playmate","aria-label"', 'className:"ky-playmate","data-tone":children.props.tone,"aria-label"')
edit('keepySounds.play(who);\n clearTimeout(button.kyPulse);','keepySounds.play(who);\n ky27Gesture(button,who);\n clearTimeout(button.kyPulse);')
edit('inbox:o.jsxs(o.Fragment,','draft:o.jsx("path",{d:"M5 4h9m-9 5h6m-6 5h3m2 6 1-4L19 8l3 3-8 8-4 1Z"}),inbox:o.jsxs(o.Fragment,')
edit('sub:"Несохранённые дела",icon:"inbox"','sub:"Несохранённые дела",icon:"draft"')

