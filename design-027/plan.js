function ky27HasModel(){
 return typeof keepy027DayStrip==='function' && typeof keepy027IsDay==='function' && typeof keepy027SetAllDay==='function'
}
function ky27IsDay(v){return ky27HasModel() && keepy027IsDay(v)}
function Ky27Strip({items,open,sample}){
 const [detail,setDetail]=A.useState(null),dialog=A.useRef(null);
 A.useLayoutEffect(()=>{if(detail&&!dialog.current.open)dialog.current.showModal()},[detail]);
 if(!items.length)return null;
 return o.jsxs('section',{className:'ky27-strip','aria-label':'Входящие и дела на весь день',children:[
  o.jsx('div',{className:'ky27-scroll','data-horizontal-scroll':'',children:items.map(v=>o.jsxs('button',{
    type:'button',className:'ky27-chip',title:v.title,style:mi(v.color),
    onClick:()=>sample(v)?setDetail(v):open(v),
    children:[o.jsx('i',{'aria-hidden':true,children:v.date?o.jsx(Zt,{name:v.icon??vr(v.title),size:16}):o.jsx(hs,{name:'inbox',size:17})}),
    o.jsxs('span',{children:[o.jsx('small',{children:v.date?'На весь день':'Без даты'}),o.jsx('b',{children:v.title})]})]},v.id))}),
  detail&&o.jsxs('dialog',{ref:dialog,'aria-label':'Задача на весь день',onClose:()=>setDetail(null),children:[
    o.jsx('small',{children:vv(detail.date)+' · На весь день'}),o.jsx('h2',{children:detail.title}),
    detail.steps?.map((step,i)=>o.jsx('p',{children:step.label},i)),
    o.jsx('p',{children:'Предпросмотр до перезагрузки'}),
    o.jsx('button',{type:'button',className:'btn primary',onClick:()=>dialog.current.close(),children:'Закрыть'})
  ]})
 ]})
}
