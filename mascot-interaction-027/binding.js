// Native name preferences are optional. Keep the fallback in memory and clearly marked.
const kmNative=typeof __kvPref==='function'&&typeof __kvToggle==='function'&&typeof __kvUser==='function'&&typeof __kvSubscribe==='function';
const kmDemo=new Map(),kmWatch=new Set(),kmMemory=new Map();
function kmNotify(){kmWatch.forEach(f=>f())}
function kmSubscribe(f){kmWatch.add(f);return ()=>kmWatch.delete(f)}
function kmKey(scope,k){return scope+'::mascot-027-'+k}
function kmRead(scope,k){
 const key=kmKey(scope,k);
 try{return localStorage.getItem(key)??kmMemory.get(key)}catch{return kmMemory.get(key)}
}
function kmWrite(scope,k,value){
 const key=kmKey(scope,k);
 try{localStorage.setItem(key,value)}catch{}
 kmMemory.set(key,value);kmNotify()
}
function kmUse(scope){
 const named=A.useSyncExternalStore(kmNative?__kvSubscribe:kmSubscribe,()=>kmNative?!!__kvPref(scope):!!kmDemo.get(scope));
 const enabled=A.useSyncExternalStore(kmSubscribe,()=>kmRead(scope,'speech')!=='off');
 return {named,enabled}
}
function KmPrefs({scope,privacy,guest}){
 const {named,enabled}=kmUse(scope);
 return o.jsxs(o.Fragment,{children:[
  o.jsx(Ca,{label:'Обращаться ко мне по имени в приложении',hint:'Только в открытом Keepy. На экране блокировки имени не будет.',checked:!guest&&!privacy&&named,disabled:privacy||guest,
   onChange:on=>{if(privacy||guest)return;if(kmNative)__kvToggle(scope,on);else{kmDemo.set(scope,on);kmNotify()}}}),
  o.jsx('small',{className:'km-note',children:(kmNative?'':'Демо. ')+(guest?'В гостевом режиме реплики без имени.':privacy?'Скрытие деталей имеет приоритет. Имя не используется.':kmNative?'':'Выбор действует до перезагрузки.')}),
  o.jsx(Ca,{label:'Реплики маскота',hint:'Приветствия и ответы на касание. Звуки и напоминания настраиваются отдельно.',checked:enabled,onChange:v=>kmWrite(scope,'speech',v?'on':'off')})
 ]})
}
const kmTalk=kmPicker();
window.addEventListener('storage',e=>{if(!e.key||e.key.endsWith('::mascot-027-speech'))kmNotify()});
function kmVisible(){return document.visibilityState==='visible'&&document.hasFocus()&&!document.querySelector('.kv-panel,dialog[open],[aria-modal="true"],.screen-focus')}
function kmMoment(){return new Date().toDateString()}
function KmBubble({scope,guest,privacy,who,busy,today,fallback,heading}){
 const {named,enabled}=kmUse(scope),[msg,set]=A.useState(null);
 const slot=A.useRef(null);
 A.useEffect(()=>{
  set(null);
  const node=slot.current;if(!enabled||busy||!node)return;
  let id,raf;
  function clear(){clearTimeout(id);set(null)}
  function speak(text,kind){
   clearTimeout(id);set({text,kind,who,scope,privacy,named});id=setTimeout(clear,Math.min(5800,3200+text.length*52))
  }
  function tap(e){
   if(!kmVisible()||e.detail.who!==who||!node.closest('.screen-stage')?.contains(e.target))return;
   cancelAnimationFrame(raf);const p=kmTalk(who,e.detail.held);
   speak(p.line,p.egg?'egg':'tap')
  }
  function greet(){
   if(!today||!kmVisible()||!node.isConnected||kmRead(scope,'day')===kmMoment())return;
   const name=named&&!privacy&&!guest&&kmNative?kmShortName(__kvUser(scope)):'';
   kmWrite(scope,'day',kmMoment());
   speak(kmGreeting(new Date(),name),'opened')
  }
  function engaged(e){
   if(!e.isTrusted||!today||e.target.closest?.('button,a,input,textarea,select,[role=button]')||!node.closest('.screen-stage')?.contains(e.target))return;
   cancelAnimationFrame(raf);raf=requestAnimationFrame(greet)
  }
  function leave(){cancelAnimationFrame(raf);clear()}
  const root=node.closest('.screen-stage');
  root?.addEventListener('keepy-mascot-tap',tap);
  root?.addEventListener('click',engaged);
  const keyboard=e=>{if(e.isTrusted&&today&&e.key==='Tab')greet()};
  window.addEventListener('keydown',keyboard);
  document.addEventListener('visibilitychange',leave);
  window.addEventListener('blur',leave);
  // A local sign-in / onboarding continuation is also a deliberate opening.
  if(today&&kmOpening>performance.now()){kmOpening=0;raf=requestAnimationFrame(greet)}
  return ()=>{clearTimeout(id);cancelAnimationFrame(raf);window.removeEventListener("keydown",keyboard);root?.removeEventListener('click',engaged);root?.removeEventListener('keepy-mascot-tap',tap);document.removeEventListener('visibilitychange',leave);window.removeEventListener('blur',leave)}
 },[scope,who,privacy,guest,named,enabled,busy,today]);
 const active=enabled&&!busy&&msg?.who===who&&scope===msg.scope&&privacy===msg.privacy&&named===msg.named&&msg;
 return o.jsxs('div',{ref:slot,className:'km-slot'+(active?' km-visible':''),children:[
  o.jsx('div',{role:'status','aria-atomic':'true',className:'km-say','data-kind':active?.kind,children:active?active.text:null}),
  heading,!active&&fallback
 ]})
}
let kmOpening=0;
document.addEventListener('click',e=>{
 if(e.isTrusted&&e.target.closest?.('button')&&(!document.querySelector('.screen-stage')||e.target.closest('.screen-onboarding,.screen-intro')||e.target.textContent==='Пропустить знакомство')&&!document.hidden)kmOpening=performance.now()+1800
},true);

