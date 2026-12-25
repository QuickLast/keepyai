'use strict';
(() => {
 const base='https://oafpytywokbslguhyajh.supabase.co';
 const key="sb_publishable_p9Trx9vX155KCVEQlR6yZw_aJt4rGvh";
 const form=document.getElementById('login-form'), screen=document.getElementById('login-screen'), err=document.getElementById('login-error'), btn=document.getElementById('signin'), pass=document.getElementById('password');
 let accessToken='', expiration=0, timer=0, loading=false, unlocked=false;
 const headers=(token)=>({apikey:key,...(token?{Authorization:'Bearer '+token}:{}),'Content-Type':'application/json'});
 const localLogout=token=>token?fetch(base+'/auth/v1/logout?scope=local',{method:'POST',headers:headers(token),cache:'no-store',keepalive:true}).catch(()=>{}):Promise.resolve();
 function lock(reload=true){
   const old=accessToken;accessToken='';expiration=0;window.KEEPY_DOCS=undefined;clearTimeout(timer);
   if(unlocked){document.body.replaceChildren();if(reload)location.reload()}
   return localLogout(old);
 }
 function checkExpiry(){if(unlocked&&Date.now()>=expiration)lock()}
 // Never publish or cache documents or auth tokens in local/session storage.
 form.hidden=false;
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(loading)return;loading=true;btn.disabled=true;btn.textContent='Входим…';err.textContent='';
  try{
   const r=await fetch(base+'/auth/v1/token?grant_type=password',{method:'POST',headers:headers(),body:JSON.stringify({email:document.getElementById('email').value.trim(),password:pass.value}),cache:'no-store'});
   pass.value='';
   if(!r.ok){err.textContent=r.status===429?'Слишком много попыток. Попробуй позже.':'Не удалось войти. Проверь почту и пароль.';return}
   const auth=await r.json();if(typeof auth.access_token!=='string')throw Error('auth');
   accessToken=auth.access_token;expiration=Date.now()+Math.min(Number(auth.expires_in)||3600,3600)*1000;
   const q=await fetch(base+'/rest/v1/keepy_wiki_documents_v1?select=slug,body',{headers:headers(accessToken),cache:'no-store'});
   if(!q.ok)throw Error('docs');
   const rows=await q.json();
   if(!Array.isArray(rows)||rows.length!==10||rows.some(r=>!r.body||r.body.slug!==r.slug)){err.textContent='У этого аккаунта нет доступа к Wiki.';await lock(false);return}
   window.KEEPY_DOCS=rows.map(r=>r.body).sort((a,b)=>a.order-b.order);
   const t=document.getElementById('wiki-template'), fragment=t.content.cloneNode(true);
   document.body.replaceChildren(fragment);unlocked=true;
   document.getElementById('wiki-logout').addEventListener('click',()=>lock());
   timer=setTimeout(()=>lock(),Math.max(0,expiration-Date.now()));
   const script=document.createElement('script');script.src='app.js';script.onerror=()=>lock();document.head.appendChild(script);
  }catch{await lock(false);err.textContent='Не удалось подключиться к Wiki. Попробуй ещё раз.'}
  finally{pass.value='';loading=false;btn.disabled=false;btn.textContent='Войти'}
 });
 window.addEventListener('pagehide',()=>{if(unlocked){window.KEEPY_DOCS=undefined;document.body.replaceChildren();}});
 window.addEventListener('pageshow',e=>{if(e.persisted&&unlocked)location.reload()});
 document.addEventListener('visibilitychange',checkExpiry);
})();
