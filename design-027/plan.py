# Transform only the task views, after model integration when available.
edit('function Wk({draft:s,source,','function Wk({draft:s,previewDay,example,setExample,source,')
edit('editing:w}){const[k,S]=A.useState(null),[voice,voiceOpen]', '''editing:w}){
 const whole=example||ky27IsDay(s);
 const[k,S]=A.useState(null),[voice,voiceOpen]''')
edit('onClick:()=>X("date"),children:"Другой день"','className:"ky27-alt","aria-pressed":!!s.date&&!U.includes(s.date),onClick:()=>X("date"),children:!U.includes(s.date)&&s.date?vv(s.date):"Другой день"')
edit('onClick:()=>T(ts),children:"Без даты"','className:"ky27-alt",onClick:()=>{setExample(false);S(null);T(ts)},children:"Без даты"')
edit('onChange:ee=>T(ee.target.value?{date:ee.target.value}:ts)','onChange:ee=>{if(!ee.target.value)setExample(false);T(ee.target.value?{date:ee.target.value}:ts)}')
edit('onClick:()=>T({date:ee}),children:vv(ee)','onClick:()=>{S(null);T({date:ee})},children:vv(ee)')
edit('onClick:()=>{X("duration")},children:"Своя"','className:"ky27-alt","aria-pressed":!whole&&![1,15,30,45,60].includes(s.minutes),onClick:()=>{setExample(false);X("duration")},children:![1,15,30,45,60].includes(s.minutes)&&!whole?hi(s.minutes):"Своя"')
edit('s.minutes===ee,onClick:()=>{te(null);T({minutes:ee})}', '!whole&&s.minutes===ee,onClick:()=>{setExample(false);S(null);te(null);T({minutes:ee})}')
edit('o.jsxs("div",{className:"te-group",children:[o.jsxs("div",{className:"te-label",children:[o.jsx("h3",{children:"Начало"})','!whole&&o.jsxs("div",{className:"te-group",children:[o.jsxs("div",{className:"te-label",children:[o.jsx("h3",{children:"Начало"})')
edit('children:"Длительность"}),o.jsx("span",{children:"Обязательно"})]}),','''children:"Длительность"}),o.jsxs("button",{className:"ky27-day",type:"button","aria-pressed":!!whole,onClick:()=>{
 te(null);S(null);
 if(ky27HasModel())T(whole?{allDay:false}:{allDay:true,date:s.date||Fe()});
 else {if(!s.date&&!example)T({date:Fe()});setExample(!example)}
 },children:[o.jsx(hs,{name:whole?"check":"today",size:17}),"На весь день"]})]}),
 whole&&o.jsx("p",{className:"te-note",role:"status",children:vv(s.date)+" · Без времени, длительности и напоминаний."}),''')
for label in ['День','Длительность']:
 a='className:"te-chip-scroll",role:"group","aria-label":"'+label+'"'
 edit(a,a.replace('te-chip-scroll','te-chip-scroll ky27-choices'))
edit('children:s.time?"Выбрано: "+s.time:"Прокрути часы и минуты"', 'children:s.time?"Выбрано: "+s.time:"Без времени · выбери начало"')
edit('["Начало",s.time||"Без времени","clock"],["Длительность",hi(s.minutes),"clock"]','...(whole?[["План","На весь день","calendar"]]:[["Начало",s.time||"Без времени","clock"],["Длительность",hi(s.minutes),"clock"]])')
edit('title:s.date?void 0:"Сначала выбери дату",children:[o.jsx(Nl,{name:"bell"})','title:whole?"Без времени начала":s.date?void 0:"Сначала выбери дату",children:[o.jsx(Nl,{name:"bell"})')
edit('"aria-label":"Напомнить",value:s.date?', '"aria-label":"Напомнить",value:!whole&&s.date?')
edit('disabled:!s.date,onChange:ee=>{const B=ee.target.value;if(B==="custom")','disabled:whole||!s.date,onChange:ee=>{const B=ee.target.value;if(B==="custom")')
edit('s.date&&s.reminderTime&&o.jsxs("label",{className:"te-inline te-repeat-clock"', '!whole&&s.date&&s.reminderTime&&o.jsxs("label",{className:"te-inline te-repeat-clock"')
edit('!_e&&!s.reminderTime&&o.jsx("p",{className:"te-notice-hint"', '!whole&&!_e&&!s.reminderTime&&o.jsx("p",{className:"te-notice-hint"')
edit('className:"te-footer",children:[t===2&&','className:"te-footer",children:[example&&t===2&&o.jsx("p",{className:"te-focus-hint",children:"Предпросмотр до перезагрузки. Задача не сохранится."}),t===2&&!example&&')
edit('disabled:!w||s.done,"aria-describedby":w?', 'disabled:whole||!w||s.done,"aria-describedby":w?')
edit('!w&&o.jsx("p",{id:`${V}-focus-hint`','!whole&&!w&&o.jsx("p",{id:`${V}-focus-hint`')
edit('p&&o.jsxs("div",{className:"te-review-actions te-draft-actions"','p&&!example&&o.jsxs("div",{className:"te-review-actions te-draft-actions"')
edit('t===1?se(2):d(),children:ve','t===1?se(2):example?previewDay(s):d(),children:t===2&&example?"Показать в плане":ve')
# Vn and Ur still drive statistics. Only presentation filters exclude all-day tasks.
edit('Vn=yn.filter(v=>v.date===yt).sort','[kyExamples,kyAdd]=A.useState([]),[kyDraft,setKyDraft]=A.useState(null),Vn=yn.filter(v=>v.date===yt).sort')
edit('Ur=Vn.filter(v=>v.done).length,','''Ur=Vn.filter(v=>v.done).length,
 kyTimed=Vn.filter(v=>!ky27IsDay(v)),
 kyFirst=kyTimed.find(v=>!v.done),
 kyRows=ky27HasModel()?keepy027DayStrip(yn,yt,Xe):[...yn.filter(v=>!v.done&&yt===Xe&&!v.date),...kyExamples.filter(v=>v.scope===s&&v.date===yt)],
 kyStrip=kyRows.length?o.jsx(Ky27Strip,{items:kyRows,open:v=>Nn(v,!v.date),sample:v=>kyExamples.includes(v)}):null,''')
edit('o.jsx(Wk,{draft:Oe,source:', '''o.jsx(Wk,{draft:Oe,example:kyDraft===Oe.id,setExample:flag=>setKyDraft(flag?Oe.id:null),previewDay:v=>{
  kyAdd(rows=>[...rows.filter(z=>z.id!==v.id||z.scope!==s),{id:v.id,title:v.title,date:v.date,icon:v.icon,steps:v.steps,scope:s}]);
  setKyDraft(null);ps(v.date);en(null);re("today")
 },source:''')
edit('N==="today"?o.jsxs(o.Fragment,{children:[Vn.length===0?', '''N==="today"?o.jsxs(o.Fragment,{children:[
 kyTimed.length===0&&kyRows.length>0?o.jsxs(o.Fragment,{children:[jo,kyStrip,o.jsx(at,{onClick:()=>Nn(),children:"Добавить задачу"})]}):Vn.length===0?''')
edit(part('qa&&jo,ea.length>0&&o.jsx(an,{title:ea.length===1?',',o.jsx("div",{className:"bottom"'),'qa&&jo')
day=part('ft?o.jsxs("section",{className:"lead"','jo,Ai(Vn)')
edit(day+'jo,Ai(Vn)',re.sub(r'\bft\b','kyFirst',day)+'jo,kyStrip,Ai(kyTimed)')
edit('sub:ea.length?ea.slice(0,2).map(v=>v.title).join(" · "):"Задачи без даты"','sub:ea.length?ea.slice(0,2).map(v=>v.title).join(" · "):"Без даты и на весь день"')
edit('Дела без даты. Открой задачу, чтобы поставить её в план.','Здесь дела без даты и на весь день. Открой задачу, чтобы уточнить время.')
edit('children:M.time||"—"','children:ky27IsDay(M)?vv(M.date):M.time||"—"')

