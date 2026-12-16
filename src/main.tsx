import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {blank,key,parse,day,id,remaining,formatTimer,minutesText,newTask,quietAt,type State,type Task,type Tone,type Character,type Notice} from './model';
import {buildNudge,type NudgeEvent} from './nudges';
import {AuthGate} from './auth';
import {scheduledPushes,systemPushId,taskStartMarker} from './push-plan';
import {systemPushConfigured,pushEnvironment,callPush,savedEndpoint,subscribePush,removePush} from './push';
import './style.css';
const characterNames:Record<Character,string>={sun:'Солнце',owl:'Сова',pug:'Мопс'};
const characterStyles:Record<Character,string>={sun:'Прямо и по делу',owl:'Спокойно и вдумчиво',pug:'Сухо, но с теплом'};
const tones:Record<Tone,string>={gentle:'Бережно',direct:'Прямо',strict:'Жёстко'};
const tabs={today:'Сегодня',tasks:'Задачи',profile:'Профиль'} as const;
type Tab=keyof typeof tabs;
type Screen=Tab|'form'|'focus'|'done'|'inbox'|'tone'|'characters'|'notices'|'reminderSettings'|'data';
const art=(name:string)=>import.meta.env.BASE_URL+'art/'+name;
function Mascot({size=108,character='sun',mood='normal'}:{size?:number;character?:Character;mood?:'normal'|'happy'|'calm'|'icon'}){
 const face={normal:'95-17448-img3.svg',happy:'95-4721-img1.svg',calm:'82-364-img1.svg',icon:'95-16660-img1.svg'}[mood];
 return <span aria-hidden className={'mascot '+mood} data-character={character} style={{width:size,height:size}}>
 {character==='sun'?<><img className="rays" alt="" src={art('95-17448-img2.svg')}/><img className="face" alt="" src={art(face)}/></>:<img className="character-art" alt="" src={art(character==='owl'?'95-16660-img2.svg':'95-16660-img3.svg')}/>}</span>;
}
const glyphs={today:<><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v6m8-6v6M7 12h10M8 15h4"/></>,tasks:<><rect x="6" y="5" width="13" height="16" rx="2"/><path d="M9 5V3h6v2m-5 5h5m-5 4h5m-5 3h5"/></>,profile:<><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="10" r="2"/><path d="M8 17c0-4 8-4 8 0"/></>,add:<path d="M12 5v14M5 12h14"/>,back:<path d="m15 6-6 6 6 6"/>,next:<path d="m9 6 6 6-6 6"/>,close:<path d="m6 6 12 12M6 18 18 6"/>,clock:<><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></>,bell:<><path d="M18 10a6 6 0 0 0-12 0c0 5-2 4-2 6h16c0-2-2-1-2-6M10 20h4"/></>,check:<path d="m5 12 5 5L19 7"/>,inbox:<><path d="M5 5h14l2 9v5H3v-5l2-9Z"/><path d="M4 13h4l2 3h4l2-3h4"/></>} as const;
function Icon({name,size=21}:{name:keyof typeof glyphs;size?:number}){return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">{glyphs[name]}</svg>}
function Btn({children,onClick,variant='primary',disabled=false}:{children:React.ReactNode;onClick:()=>void;variant?:'primary'|'white'|'tertiary'|'soft';disabled?:boolean}){return <button className={'btn '+variant} onClick={onClick} disabled={disabled}>{children}</button>}
function Header({title,back,close=false}:{title:string;back:()=>void;close?:boolean}){return <header className="inner-header"><button className="circle" aria-label={close?'Закрыть':'Назад'} onClick={back}><Icon name={close?'close':'back'}/></button><strong>{title}</strong></header>}
function Row({title,sub,value,icon,onClick}:{title:string;sub?:string;value?:string;icon?:keyof typeof glyphs;onClick:()=>void}){return <button className="row" onClick={onClick}>{icon&&<i><Icon name={icon}/></i>}<span className="row-label">{title}{sub&&<small>{sub}</small>}</span>{value&&<small>{value}</small>}<Icon name="next" size={16}/></button>}
function App({scope=key,email,signOut,openLogin}:{scope?:string;email?:string;signOut?:()=>Promise<void>;openLogin?:()=>void}){
 const [leaving,setLeaving]=useState(false);
 const [pushEndpoint,setPushEndpoint]=useState(()=>systemPushConfigured&&signOut?savedEndpoint(scope):null);
 const [pushBusy,setPushBusy]=useState(false),[pushResult,setPushResult]=useState(''),[pushError,setPushError]=useState(false);
 const [pushEnv,setPushEnv]=useState(pushEnvironment);
 const queue=useRef<Promise<void>>(Promise.resolve()), lastSync=useRef(''), systemScheduled=useRef(new Set<string>());
 const serialized=(op:()=>Promise<void>)=>{const job=queue.current.catch(()=>{}).then(op);queue.current=job;return job};
 const [initial]=useState(()=>{let raw:string|null=null;try{raw=localStorage.getItem(scope);return {state:raw?parse(raw):blank,raw:null}}catch{return {state:blank,raw}}});
 const [s,update]=useState<State>(initial.state);
 const [corrupt,setCorrupt]=useState(initial.raw);
 const [screen,setScreen]=useState<Screen>('today'),[tab,setTab]=useState<Tab>('today');
 const [draft,setDraft]=useState<Task|null>(null),[formPhase,setPhase]=useState(0),[inboxOrigin,setInboxOrigin]=useState(false),[step,setStep]=useState('');
 const [doneTitle,setDoneTitle]=useState(''),[now,setNow]=useState(Date.now),[notice,setNotice]=useState<Notice|null>(null),[preview,setPreview]=useState(''),[message,setMessage]=useState(''),[storageError,setStorageError]=useState(false);
 const [scheduleDay,setScheduleDay]=useState(day),[filter,setFilter]=useState<'all'|'open'|'done'>('all');
 const file=useRef<HTMLInputElement>(null), titleInput=useRef<HTMLInputElement>(null);
 const stage=useRef<HTMLElement>(null), dialogRef=useRef<HTMLElement>(null);
 const returnFocus=useRef<HTMLElement|null>(null), firstScreen=useRef(true);
 const isNoticeOpen=notice!==null;
 const syncPush=async(endpoint:string,state:State)=>{
   const reminders=scheduledPushes(state,Date.now());
   const fingerprint=JSON.stringify([endpoint,reminders]);
   if(lastSync.current===fingerprint)return;
   await callPush({action:'sync',endpoint,reminders});lastSync.current=fingerprint;systemScheduled.current=new Set(reminders.map(r=>r.id));
 };
 useEffect(()=>{
   if(!pushEndpoint||leaving||corrupt!==null||!systemPushConfigured)return;
   let stale=false;
   const refresh=()=>{
     setPushEnv(pushEnvironment());
     serialized(async()=>{
       if(stale)return;
       try{
         await syncPush(pushEndpoint,s);
         if(!stale)setPushError(false);
       }catch{if(!stale)setPushError(true)}
     }).catch(()=>{});
   };
   refresh();
   window.addEventListener('online',refresh);window.addEventListener('focus',refresh);
   return()=>{stale=true;window.removeEventListener('online',refresh);window.removeEventListener('focus',refresh)};
 },[pushEndpoint,s,leaving,corrupt]);
 useEffect(()=>{
   const refresh=()=>setPushEnv(pushEnvironment());window.addEventListener('focus',refresh);
   return()=>window.removeEventListener('focus',refresh);
 },[]);
 const enableSystemPush=async()=>{
   setPushBusy(true);setPushResult('');
   try{
     const endpoint=await subscribePush(scope);
     setPushEndpoint(endpoint);setPushResult('Системные уведомления включены на этом устройстве.');
   }catch(error){setPushResult(error instanceof Error?error.message:'Не удалось включить уведомления.')}
   finally{setPushEnv(pushEnvironment());setPushBusy(false)}
 };
 const disableSystemPush=async()=>{
   if(!pushEndpoint)return;
   setPushBusy(true);setPushResult('');
   try{
     await serialized(async()=>{await removePush(scope,pushEndpoint);lastSync.current='';systemScheduled.current.clear()});
     setPushEndpoint(null);setPushError(false);setPushResult('Системные уведомления выключены.');
   }catch(error){setPushResult(error instanceof Error?error.message:'Не удалось выключить уведомления.')}
   finally{setPushBusy(false)}
 };
 const testSystemPush=async()=>{
   if(!pushEndpoint)return;
   setPushBusy(true);setPushResult('');
   try{
     const sample=buildNudge({event:'start',character:s.character,tone:s.tone,title:'',privacy:s.privacy?'hidden':'full'});
     await serialized(async()=>{await callPush({action:'test',endpoint:pushEndpoint,body:sample.body})});
     setPushResult('Тестовый пуш отправлен. Проверь Центр уведомлений или экран блокировки.');
   }catch(error){setPushResult(error instanceof Error?error.message:'Не удалось отправить тестовый пуш.')}
   finally{setPushBusy(false)}
 };
 const save=(change:Partial<State>)=>update(prev=>({...prev,...change}));
 useEffect(()=>{if(corrupt!==null)return;try{localStorage.setItem(scope,JSON.stringify(s));setStorageError(false)}catch{setStorageError(true)}},[s,corrupt,scope]);
 useEffect(()=>{const poll=()=>setNow(Date.now());const t=setInterval(poll,500);window.addEventListener('focus',poll);document.addEventListener('visibilitychange',poll);return()=>{clearInterval(t);window.removeEventListener('focus',poll);document.removeEventListener('visibilitychange',poll)}},[]);
 useEffect(()=>{
   window.scrollTo(0,0);
   if(firstScreen.current){firstScreen.current=false;return}
   if(screen==='form'&&formPhase===0)return;
   const target=stage.current?.querySelector<HTMLElement>('h1, .inner-header strong');
   if(target){target.tabIndex=-1;target.focus({preventScroll:true})}
 },[screen,formPhase]);
 useEffect(()=>{
   if(!isNoticeOpen)return;
   const dialog=dialogRef.current;
   if(!dialog)return;
   returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;
   dialog.querySelector<HTMLElement>('button')?.focus({preventScroll:true});
   const keydown=(e:KeyboardEvent)=>{
     if(e.key==='Escape'){e.preventDefault();setNotice(null);return}
     if(e.key!=='Tab')return;
     const controls=Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled)'));
     const first=controls[0],last=controls.at(-1);
     if(!first||!last)return;
     if(e.shiftKey&&(document.activeElement===first||!dialog.contains(document.activeElement))){e.preventDefault();last.focus()}
     if(!e.shiftKey&&(document.activeElement===last||!dialog.contains(document.activeElement))){e.preventDefault();first.focus()}
   };
   document.addEventListener('keydown',keydown);
   return ()=>{
     document.removeEventListener('keydown',keydown);
     const previous=returnFocus.current;
     queueMicrotask(()=>{if(previous?.isConnected&&!previous.closest('[inert]')&&document.activeElement===document.body)previous.focus({preventScroll:true})});
   };
 },[isNoticeOpen]);
 useEffect(()=>{if(screen==='form'&&formPhase===0)titleInput.current?.focus()},[screen,formPhase]);
 const go=(next:Tab)=>{setScreen(next);setTab(next)};
 const edit=(task?:Task,fromInbox=false)=>{setDraft(task??newTask(scheduleDay));setPhase(task?1:0);setStep('');setInboxOrigin(fromInbox);setScreen('form')};
 const closeForm=()=>inboxOrigin?setScreen('inbox'):go(tab);
 const focusTask=s.focus?s.tasks.find(t=>t.id===s.focus!.id):undefined;
 const left=s.focus?remaining(s.focus,Math.max(now,Date.now())):0;
 const completed=s.tasks.filter(t=>t.done&&t.date===scheduleDay).length;
 const scheduled=s.tasks.filter(t=>t.date===scheduleDay).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
 const inbox=s.tasks.filter(t=>!t.date&&!t.done);
 const lead=scheduled.find(t=>!t.done);
 const saveTask=()=>{if(!draft||!draft.title.trim()||!Number.isInteger(draft.minutes)||draft.minutes<1||draft.minutes>720)return;const t={...draft,title:draft.title.trim(),time:draft.date?draft.time:''}; update(p=>({...p,tasks:p.tasks.some(x=>x.id===t.id)?p.tasks.map(x=>x.id===t.id?t:x):[...p.tasks,t]}));closeForm()};
 const complete=(task:Task)=>{update(p=>({...p,tasks:p.tasks.map(t=>t.id===task.id?{...t,done:true}:t),focus:p.focus?.id===task.id?null:p.focus}));setDoneTitle(task.title);setScreen('done')};
 const start=(task:Task)=>{if(!Number.isInteger(task.minutes)||task.minutes<1||task.minutes>720)return;if(s.focus&&s.focus.id!==task.id){setMessage('Сначала закончи текущий фокус.');setScreen('focus');return}if(!s.focus){const total=task.minutes*60000;save({focus:{id:task.id,total,left:total,end:Date.now()+total}})}setNotice(null);setScreen('focus')};
 const emit=(task:Task,event:NudgeEvent,marker:string)=>{
   const n=buildNudge({event,tone:s.tone,character:s.character,title:task.title,step:task.steps.find(x=>!x.done)?.label,privacy:s.privacy?'hidden':'full',recentIds:s.recent,seed:s.history.length});
   const entry={...n,task:task.id,at:Date.now(),character:s.character};
   update(p=>({...p,seen:[...p.seen.slice(-499),marker],recent:[...p.recent.slice(-19),n.id],history:[entry,...p.history].slice(0,100)}));
   setNotice(entry);
 };
 useEffect(()=>{
   if(!s.notifications||quietAt(s,now)||document.visibilityState==='hidden'||notice)return;
   if(s.focus&&focusTask&&s.focus.end!==null){
     if(left===0&&!s.seen.includes('finish:'+s.focus.end)){emit(focusTask,'finish','finish:'+s.focus.end);return}
     if(left>0&&left<=300000&&s.focus.total>300000&&!s.seen.includes('step:'+s.focus.end)){emit(focusTask,'firstStep','step:'+s.focus.end);return}
   }
   for(const t of s.tasks){
     if(t.done||!t.date||!t.time||t.lead===null||t.id===s.focus?.id)continue;
     const due=+new Date(t.date+'T'+t.time);
     const startMarker=taskStartMarker(t.id,due,t.snooze);
     const dueMarker=startMarker.slice(6);
     if(!Number.isFinite(due))continue;
     if(now>=(t.snooze??due-t.lead*60000)&&now<Math.max(due,t.snooze??due)+600000&&!s.seen.includes(startMarker)&&(!pushEndpoint||pushError||pushEnv!=='available'||!systemScheduled.current.has(systemPushId(startMarker)))){emit(t,'start',startMarker);break}
     if(now>=Math.max(due,t.snooze??due)+600000&&now<due+24*3600000&&!s.seen.includes('overdue:'+dueMarker)){emit(t,'overdue','overdue:'+dueMarker);break}
   }
 },[now,s,notice,left,focusTask,pushEndpoint,pushError,pushEnv]);
 const gallery=(c:Character=s.character,t:Tone=s.tone)=>buildNudge({event:'start',tone:t,character:c,title:'Доделать презентацию',step:'Открыть файл',privacy:'full',seed:Date.now()}).body;
 const progress=(total:number,done:number)=><div className="progress" style={{'--progress':String(total?done/total*100:0)+'%'} as React.CSSProperties}><span>{done}/{total}</span></div>;
 const showDate=new Intl.DateTimeFormat('ru',{weekday:'long',day:'numeric',month:'long'}).format(new Date(scheduleDay+'T12:00:00'));
 const toggleSteps=(task:Task,index:number)=>update(p=>({...p,tasks:p.tasks.map(t=>t.id===task.id?{...t,steps:t.steps.map((x,i)=>i===index?{...x,done:!x.done}:x)}:t)}));
 const taskList=(tasks:Task[])=>tasks.length?<div className="timeline">{tasks.map(t=><button key={t.id} className={'task-line '+(t.id===lead?.id?'highlight':'')+(t.done?' completed':'')} onClick={()=>edit(t,screen==='inbox')}><time>{t.time||'—'}</time><div className="task-node"/><Icon name={t.done?'check':'tasks'}/><span><b>{t.title}</b><small>{t.done?'Готово':minutesText(t.minutes)} <i style={{width:Math.min(96,t.minutes*1.35)}}/></small></span></button>)}</div>:<p className="empty small">Здесь пока нет задач.</p>;
 const changeDay=(change:number)=>{const d=new Date(scheduleDay+'T12:00:00');d.setDate(d.getDate()+change);setScheduleDay(day(d))};
 const baseScreen=screen==='today'||screen==='tasks'||screen==='profile';
 return <div className={'app '+(baseScreen?'with-tabs':'')}>
 {corrupt!==null&&<div role="alert" className="failure">Старые данные не прочитались. Они сохранены: скачай копию или восстанови исправный файл в профиле. До этого изменения не записываются.</div>}
 {storageError&&<div role="alert" className="failure">На устройстве не удалось сохранить изменения. Скачай резервную копию.</div>}
 {message&&<div className="toast" role="status">{message}<button aria-label="Закрыть сообщение" onClick={()=>setMessage('')}>×</button></div>}
 <main key={screen+':'+(screen==='form'?formPhase:0)} className={'screen-stage screen-'+screen} ref={stage} inert={isNoticeOpen}>
 {(screen==='today'||screen==='tasks')&&<>
 <div className="dayhead"><div><p>{showDate}</p><h1>{tabs[screen]}</h1></div>{progress(scheduled.length,completed)}</div>
 {screen==='today'?<>
 {lead?<section className="lead"><div className="lead-text"><p><i/> {lead.time?'Начало в '+lead.time:'На сегодня'} · {minutesText(lead.minutes)}</p><h2>{lead.title}</h2><p>{lead.steps.find(x=>!x.done)?.label||'Начни с первого небольшого шага.'}</p></div><Mascot character={s.character}/></section>:<section className="empty hero"><div><h2>{scheduled.length?'На сегодня всё':'Свободный день'}</h2><p>{scheduled.length?'Все задачи на этот день выполнены.':'Что хочешь сделать? Добавь первое дело.'}</p></div><Mascot character={s.character} mood="happy"/></section>}
 <Btn onClick={()=>lead?start(lead):edit()}>{lead?'Начать':'Добавить задачу'}</Btn>
 <div className="section-title"><h3>План дня</h3><div className="day-picker"><button aria-label="Предыдущий день" onClick={()=>changeDay(-1)}>‹</button><button onClick={()=>setScheduleDay(day())}>{scheduleDay===day()?'Сегодня':scheduleDay.slice(5).split('-').reverse().join('.')}</button><button aria-label="Следующий день" onClick={()=>changeDay(1)}>›</button></div></div>
 {taskList(scheduled)}
 </>:<>
 <div className="card inbox"><Row title="Входящие" sub={inbox.length?inbox.length+' без даты':'Задачи без даты'} icon="inbox" onClick={()=>setScreen('inbox')}/></div>
 <div className="section-title"><h3>Все задачи</h3></div>
 <div className="filters" aria-label="Фильтр задач">{(['all','open','done'] as const).map(f=><button key={f} onClick={()=>setFilter(f)} aria-pressed={filter===f}>{({all:'Все',open:'В работе',done:'Готовые'})[f]}</button>)}</div>
 {taskList([...s.tasks].filter(t=>filter==='all'||(filter==='done')===t.done).sort((a,b)=>(a.date+'T'+a.time).localeCompare(b.date+'T'+b.time)))}
 </>}
 </>}
 {screen==='inbox'&&<><Header title="Задачи" back={()=>go('tasks')}/><h1>Входящие</h1><p className="sub">Дела без даты. Открой задачу, чтобы поставить её в план.</p>{taskList(inbox)}<div className="bottom"><Btn onClick={()=>edit({...newTask('')},true)}>Добавить во входящие</Btn></div></>}
 {screen==='profile'&&<>
 <div className="profile-hero"><div><p className="sub">Профиль</p><h1>{s.name||'Мой профиль'}</h1><button className="plain sub" onClick={()=>setScreen('data')}>Данные на устройстве <span>›</span></button></div><Mascot character={s.character} mood="happy"/></div>
 <div className="two profile-tiles"><button className="card" onClick={()=>setScreen('notices')}><Icon name="bell"/><b>Уведомления</b><small>{s.history.length} в журнале</small></button><button className="card" onClick={()=>setScreen('tone')}><Icon name="tasks"/><b>Тон</b><small>{tones[s.tone]}</small></button></div>
 <div className="profile-list"><Row title="Образы и голоса" icon="profile" value={characterNames[s.character]} onClick={()=>{setPreview('');setScreen('characters')}}/><Row title="Напоминания и тихие часы" icon="clock" value={s.quiet?'Тихие часы вкл.':undefined} onClick={()=>setScreen('reminderSettings')}/><Row title="Резервная копия" icon="inbox" onClick={()=>setScreen('data')}/></div>
 <p className="local-note">{email?'Аккаунт: '+email+'. Задачи хранятся только в этом браузере.':'Задачи остаются в этом браузере. Вход не обязателен.'}</p>
 {openLogin&&<Btn onClick={openLogin}>Войти в аккаунт</Btn>}
 {signOut&&<Btn variant="tertiary" disabled={leaving||pushBusy} onClick={async()=>{setLeaving(true);try{if(pushEndpoint){await serialized(async()=>{await removePush(scope,pushEndpoint);lastSync.current='';systemScheduled.current.clear()});setPushEndpoint(null)}await signOut()}catch{setMessage('Не получилось выйти или отключить пуши на этом устройстве. Проверь интернет и попробуй снова.')}finally{setLeaving(false)}}}>Выйти из аккаунта</Btn>}
 </>}
 {screen==='characters'&&<><Header title="Профиль" back={()=>go('profile')}/><h1 className="smaller">Образы и голоса</h1><p className="sub">Голос здесь — стиль текста, не озвучка. Частота напоминаний останется прежней.</p><div className="characters">
 {(Object.keys(characterNames) as Character[]).map(c=><button className={'card character-card '+(s.character===c?'chosen':'')} key={c} aria-pressed={s.character===c} onClick={()=>{save({character:c});setPreview(gallery(c))}}><span className={'portrait '+c}><Mascot size={74} character={c} mood="icon"/></span><span><b>{characterNames[c]}</b><small>{characterStyles[c]}</small></span>{s.character===c?<Icon name="check"/>:<Icon name="next"/>}</button>)}
 </div><div className="card sample" aria-live="polite"><b>{characterNames[s.character]} · пример</b><p>{preview||'Выбери персонажа, чтобы прочитать его подсказку.'}</p></div><div className="bottom"><Btn onClick={()=>go('profile')}>Готово</Btn></div></>}
 {screen==='tone'&&<><Header title="Профиль" back={()=>go('profile')}/><h1 className="smaller">Тон напоминаний</h1><p className="sub">Выбери, как Кипи будет напоминать о задачах. Частота не изменится.</p>
 <div className="tone-now"><div><small>Сейчас</small><h2>{tones[s.tone]}</h2></div><Mascot size={76} character={s.character} mood="calm"/></div>
 {(Object.keys(tones) as Tone[]).map(t=><Row key={t} title={tones[t]} sub={gallery(s.character,t)} icon={s.tone===t?'check':undefined} onClick={()=>save({tone:t})}/>)}
 <div className="bottom"><Btn onClick={()=>go('profile')}>Готово</Btn></div></>}
 {screen==='notices'&&<><Header title="Профиль" back={()=>go('profile')}/><h1 className="smaller">Уведомления</h1><div className="card"><Row title="Настройки и проверка" icon="bell" onClick={()=>setScreen('reminderSettings')}/></div><h3>Последние напоминания</h3>
 {s.history.length?s.history.map((n)=><button className="card history" key={n.id+n.at} onClick={()=>{const t=s.tasks.find(t=>t.id===n.task);if(t)edit(t)}}><Mascot size={38} character={n.character}/><span><b>{n.title}</b><p>{n.body}</p></span><small>{new Date(n.at).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})}</small></button>):<p className="sub">Здесь появятся подсказки, которые Кипи уже показал.</p>}</>}
 {screen==='reminderSettings'&&<><Header title="Уведомления" back={()=>setScreen('notices')}/><h1 className="smaller">Настройки</h1><p className="sub">{systemPushConfigured?'Настрой напоминания в KeepyAI и на экране блокировки.':'Напоминания пока работают внутри открытого KeepyAI.'}</p><div className="card settings">
 <label><span>Напоминать о задачах</span><input type="checkbox" checked={s.notifications} onChange={e=>save({notifications:e.target.checked})}/></label>
 <label><span>Скрывать детали задач</span><input type="checkbox" checked={s.privacy} onChange={e=>save({privacy:e.target.checked})}/></label>
 <label><span>Тихие часы</span><input type="checkbox" checked={s.quiet} onChange={e=>save({quiet:e.target.checked})}/></label>
 {s.quiet&&<><label>С <input aria-label="Тихие часы с" type="time" value={s.quietStart} onChange={e=>e.target.value&&save({quietStart:e.target.value})}/></label><label>До <input aria-label="Тихие часы до" type="time" value={s.quietEnd} onChange={e=>e.target.value&&save({quietEnd:e.target.value})}/></label></>}
 </div>{systemPushConfigured&&<section className="card push-settings" aria-label="Системные уведомления">
 <h3>На экране блокировки</h3>
 {!signOut?<><p>Войди в аккаунт, чтобы получать пуши, когда KeepyAI закрыт.</p>{openLogin&&<Btn onClick={openLogin}>Войти в аккаунт</Btn>}</>
 :pushEnv==='install'?<p>В Safari нажми «Поделиться» → «На экран Домой». Затем открой KeepyAI с иконки и включи уведомления здесь.</p>
 :pushEnv==='unsupported'?<p>Этот браузер не поддерживает системные уведомления. Для iPhone нужна iOS 16.4 или новее.</p>
 :<><p>{pushEnv==='denied'?'Уведомления запрещены. Разреши их в системных настройках KeepyAI.':'На это устройство придут напоминания о старте задач на ближайшие 7 дней. Названия задач не отправляются.'}</p>
 {pushEndpoint?<><Btn disabled={pushBusy||pushEnv==='denied'} onClick={testSystemPush}>Отправить тестовый пуш</Btn><Btn variant="tertiary" disabled={pushBusy} onClick={disableSystemPush}>Выключить на этом устройстве</Btn></>:<Btn disabled={pushBusy||pushEnv==='denied'} onClick={enableSystemPush}>Включить системные уведомления</Btn>}</>}
 {pushError&&<p role="status">Изменения пока не передались серверу. Проверь интернет и снова открой KeepyAI.</p>}
 {pushResult&&<p role="status">{pushResult}</p>}
 </section>}<div className="bottom"><Btn onClick={()=>{const example=lead??{...newTask(),title:'Доделать презентацию'};const n=buildNudge({event:'start',tone:s.tone,character:s.character,title:example.title,privacy:s.privacy?'hidden':'full',seed:Date.now()});setNotice({...n,task:'',at:Date.now(),character:s.character})}}>Показать пример</Btn></div></>}
 {screen==='data'&&<><Header title="Профиль" back={()=>go('profile')}/><h1 className="smaller">Данные</h1><p className="sub">Задачи и настройки хранятся на этом устройстве. Копия пригодится, если сменишь браузер или адрес приложения.</p><div className="card settings"><label>Имя <input aria-label="Имя" maxLength={80} value={s.name} onChange={e=>save({name:e.target.value})}/></label></div><div className="bottom">
 <Btn onClick={()=>{const u=URL.createObjectURL(new Blob([(corrupt??JSON.stringify(s,null,2))],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='KeepyAI-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}}>Скачать копию</Btn>
 <Btn variant="white" onClick={()=>file.current?.click()}>Восстановить из копии</Btn><input hidden ref={file} type="file" accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>8000000)throw Error('Копия слишком большая');const next=parse(await f.text());if(window.confirm('Заменить текущие задачи и настройки данными из этой копии?')){setCorrupt(null);update(()=>next);setMessage('Копия восстановлена.')}}catch(err){setMessage(err instanceof Error?err.message:'Не удалось прочитать копию. Данные не изменены.')}}}/>
 </div></>}
 {screen==='form'&&draft&&<>
 <Header title={formPhase===0?'Новая задача':'Детали задачи'} back={formPhase===0?closeForm:()=>setPhase(0)} close={formPhase===0}/>
 <div className="card title-field"><Icon name="tasks"/><input ref={titleInput} aria-label="Название задачи" placeholder="Название задачи" value={draft.title} maxLength={140} onChange={e=>setDraft({...draft,title:e.target.value})} onKeyDown={e=>{if(e.key==='Enter'&&draft.title.trim()){if(formPhase===0)setPhase(1);else saveTask()}}}/></div>
 {formPhase===0?<>{s.tasks.length>0&&<div className="card recent"><small>Недавние задачи</small>{[...s.tasks].reverse().slice(0,4).map(t=><Row key={t.id} title={t.title} icon="tasks" onClick={()=>{setDraft({...t,id:id(),done:false,snooze:undefined,steps:t.steps.map(x=>({...x,done:false}))});setPhase(1)}}/>)}<p className="sub">Будет создана копия задачи с её настройками.</p></div>}<div className="bottom"><Btn disabled={!draft.title.trim()} onClick={()=>setPhase(1)}>Дальше</Btn></div></>:<>
 <div className="card settings details"><label><span>Дата</span><input aria-label="Дата" type="date" value={draft.date} onChange={e=>setDraft({...draft,date:e.target.value})}/></label>
 <label><span>Начало</span><input aria-label="Начало" type="time" value={draft.time} disabled={!draft.date} onChange={e=>setDraft({...draft,time:e.target.value})}/></label>
 <label><span>Длительность, мин</span><input aria-label="Длительность" type="number" inputMode="numeric" min={1} max={720} value={draft.minutes||''} onChange={e=>setDraft({...draft,minutes:Math.min(720,Math.max(0,+e.target.value))})}/></label>
 <label><span>Напомнить</span><select aria-label="Напомнить" value={draft.lead??'off'} disabled={!draft.date||!draft.time} onChange={e=>setDraft({...draft,lead:e.target.value==='off'?null:+e.target.value})}><option value="0">В момент начала</option><option value="5">За 5 минут</option><option value="15">За 15 минут</option><option value="30">За 30 минут</option><option value="off">Не напоминать</option></select></label>
 {draft.date&&<button className="plain to-inbox" onClick={()=>setDraft({...draft,date:'',time:''})}>Без даты · во входящие</button>}
 </div>
 <h3>Подзадачи</h3>
 <div className="card settings">
 {draft.steps.map((x,i)=><label key={i} className="step"><input type="checkbox" checked={x.done} aria-label={x.label} onChange={()=>setDraft({...draft,steps:draft.steps.map((a,j)=>j===i?{...a,done:!a.done}:a)})}/><span>{x.label}</span><button aria-label={'Удалить '+x.label} onClick={()=>setDraft({...draft,steps:draft.steps.filter((_,j)=>j!==i)})}>×</button></label>)}
 <form className="add-step" onSubmit={e=>{e.preventDefault();if(step.trim()&&draft.steps.length<40){setDraft({...draft,steps:[...draft.steps,{label:step.trim(),done:false}]});setStep('')}}}><input aria-label="Новая подзадача" maxLength={140} value={step} onChange={e=>setStep(e.target.value)} placeholder="Добавить подзадачу"/><button aria-label="Добавить подзадачу" disabled={!step.trim()||draft.steps.length>=40}><Icon name="add"/></button></form>
 </div>
 <div className="bottom"><Btn onClick={saveTask} disabled={!draft.title.trim()||draft.minutes<1}>{s.tasks.some(t=>t.id===draft.id)?'Сохранить':'Создать задачу'}</Btn>
 {s.tasks.some(t=>t.id===draft.id)&&!draft.done&&<Btn variant="white" onClick={()=>{if(draft.title.trim()&&draft.minutes>=1){saveTask();start(draft)}}}>Начать фокус</Btn>}
 {s.tasks.some(t=>t.id===draft.id)&&<Btn variant="tertiary" onClick={()=>{update(p=>({...p,focus:p.focus?.id===draft.id?null:p.focus,tasks:p.tasks.map(t=>t.id===draft.id?{...t,done:!t.done}:t)}));closeForm()}}>{draft.done?'Вернуть в работу':'Отметить выполненной'}</Btn>}
 {s.tasks.some(t=>t.id===draft.id)&&<Btn variant="tertiary" onClick={()=>{if(window.confirm('Удалить задачу «'+draft.title+'»?')){update(p=>({...p,focus:p.focus?.id===draft.id?null:p.focus,tasks:p.tasks.filter(t=>t.id!==draft.id)}));closeForm()}}}>Удалить</Btn>}</div>
 </>}</>}
 {screen==='focus'&&s.focus&&focusTask&&<>
 <Header title={left===0?'Время вышло':s.focus.end===null?'На паузе':'В фокусе'} back={()=>go(tab)}/>
 <div className="focus-ring" style={{'--progress':String(Math.max(0,1-left/s.focus.total)*100)+'%', '--turn':String(Math.max(0,1-left/s.focus.total)*360)+'deg'} as React.CSSProperties}><img className="orbit" src={art('96-2054-img.svg')} alt=""/><Mascot size={128} character={s.character} mood={s.focus.end===null?'calm':'normal'}/><strong aria-live="off" className="timer">{formatTimer(left)}</strong></div>
 <span className="motion-sr" role="status">{left===0?'Время вышло. Задача ещё не завершена.':s.focus.end===null?'Таймер на паузе':'Таймер запущен'}</span>
 <div className="focus-title"><h1>{focusTask.title}</h1><p className="sub">{left===0?'Если нужно, добавь время. Задача ещё не завершена.':s.focus.end===null?'Время остановлено. Вернись, когда будешь готов.':focusTask.steps.find(x=>!x.done)?.label||'Сосредоточься на одном шаге.'}</p></div>
 <div className="two">{[1,5].map(m=><Btn key={m} variant={m===1?'white':'soft'} onClick={()=>{const added=m*60000;update(p=>{const f=p.focus;if(!f)return p;const value=remaining(f,Date.now())+added;return {...p,focus:{...f, left:value,end:f.end===null?null:Date.now()+value,total:f.total+added},tasks:p.tasks.map(t=>t.id===f.id?{...t,minutes:Math.min(720,t.minutes+m)}:t)}})}}>+{m} мин</Btn>)}</div>
 {focusTask.steps.length>0&&<div className="card settings focus-steps">{focusTask.steps.map((x,i)=><label className="step" key={i}><input type="checkbox" checked={x.done} onChange={()=>toggleSteps(focusTask,i)}/>{x.label}</label>)}</div>}
 <div className="bottom"><div className="two"><Btn variant="white" disabled={left===0} onClick={()=>{update(p=>{const f=p.focus;if(!f)return p;const timestamp=Date.now();return {...p,focus:f.end===null?{...f,end:timestamp+f.left}:{...f,end:null,left:remaining(f,timestamp)}}})}}>{s.focus.end===null?'Продолжить':'Пауза'}</Btn><Btn variant="white" onClick={()=>go(tab)}>Свернуть</Btn></div><Btn onClick={()=>complete(focusTask)}>Закончить</Btn></div>
 </>}
 {screen==='done'&&<><Header title="Выполнено" back={()=>go('today')}/><div className="done-center"><Mascot size={128} character={s.character} mood="happy"/><h1>Готово!</h1><h3>{doneTitle}</h3><p className="sub">Вот теперь можно и выдохнуть.</p></div><div className="bottom"><Btn onClick={()=>go('today')}>К плану дня</Btn></div></>}
 </main>
 {baseScreen&&s.focus&&focusTask&&<button disabled={isNoticeOpen} className="miniplayer" onClick={()=>setScreen('focus')}> <Icon name="clock"/> <span>{focusTask.title}</span><b>{formatTimer(left)}</b><Icon name="next" size={16}/></button>}
 <nav className="tabs" aria-label="Основная навигация" hidden={!baseScreen} inert={isNoticeOpen}><div>{(Object.keys(tabs) as Tab[]).map(t=><button key={t} aria-current={screen===t?'page':undefined} onClick={()=>go(t)}><Icon name={t}/>{tabs[t]}</button>)}</div><button className="fab" aria-label="Добавить задачу" onClick={()=>edit()}><Icon name="add" size={30}/></button></nav>
 {notice&&<div className="nudge-back" onClick={()=>setNotice(null)}><section ref={dialogRef} className="nudge" role="dialog" aria-modal="true" aria-label="Напоминание Кипи" onClick={e=>e.stopPropagation()}><button className="circle" aria-label="Закрыть напоминание" onClick={()=>setNotice(null)}><Icon name="close"/></button><Mascot size={90} character={notice.character}/><small>{notice.task?'Напоминание':'Пример напоминания'}</small><h2>{notice.title}</h2><p>{notice.body}</p><Btn onClick={()=>{const task=s.tasks.find(t=>t.id===notice.task);setNotice(null);if(task)start(task)}}>{notice.task?s.focus?.id===notice.task?'Открыть фокус':'Начать':'Понятно'}</Btn>
 {notice.task&&s.focus?.id!==notice.task&&<Btn variant="tertiary" onClick={()=>{const task=notice.task;update(p=>({...p,tasks:p.tasks.map(t=>t.id===task?{...t,snooze:Date.now()+900000}:t)}));setNotice(null)}}>Напомнить через 15 минут</Btn>}</section></div>}
 </div>
}
createRoot(document.getElementById('root')!).render(<AuthGate mascot={<Mascot size={128} mood="happy"/>} render={(session,signOut,openLogin)=>{const scope=session?key+':user:'+session.user.id:key;return <App key={scope} scope={scope} email={session?.user.email} signOut={signOut} openLogin={openLogin}/>}}/>);
if(import.meta.env.PROD&&'serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>{navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(console.warn)});
