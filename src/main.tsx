import {useTaskDrafts} from './task-drafts';
import {meaningfulDraft,type TaskDraft} from './task-drafts-model';
import {taskAccent} from './task-color';
import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {blank,key,parse,day,id,remaining,formatTimer,minutesText,newTask,quietAt,type State,type Task,type Tone,type Character,type Notice} from './model';
import {buildNudge,type NudgeEvent} from './nudges';
import {AuthGate} from './auth';
import {planSystemPushes,systemPushBody,systemPushId,taskStartMarker} from './push-plan';
import {systemPushConfigured,pushEnvironment,callPush,savedEndpoint,subscribePush,removePush,writePushContext,clearPushContext} from './push';
import {TaskGlyph,NavigationGlyph,inferTaskIcon} from './task-icons';
import {FocusCheck} from './focus-check';
import {AppleSwitch} from './apple-switch';
import {Matrix,MatrixLink} from './matrix';
import {TaskEditor} from './task-editor';
import './style.css';
import './planner-polish.css';
import './input-polish.css';
import './mascot-motion.css';
import './welcome.css';
import './personal-ui.css';
import {TodayMascot} from './today-mascot';
import {AppIconSettings,useAppIcon} from './app-icon';
import {firstReminderTask,firstReminderTime,welcomeSample} from './welcome';
import {AccountDetails,profileName} from './account';
import {adjustments,adjustTime,canAdjust,checkAt,type Adjustment} from './focus-time';
import {useSwipeBack} from './swipe-back';
import {MorningCommand,morningEnabled,morningHours} from './morning';
const characterNames:Record<Character,string>={sun:'Солнце',owl:'Сова',pug:'Мопс'};
const characterStyles:Record<Character,string>={sun:'Прямо и по делу',owl:'Спокойно и вдумчиво',pug:'Сухо, но с теплом'};
const tones:Record<Tone,string>={gentle:'Бережно',direct:'Прямо',strict:'Жёстко'};
const tabs={today:'Сегодня',tasks:'Задачи',profile:'Профиль'} as const;
type Tab=keyof typeof tabs;
type Screen=Tab|'matrix'|'form'|'focus'|'done'|'inbox'|'drafts'|'tone'|'characters'|'notices'|'reminderSettings'|'lockPush'|'data'|'backup'|'appIcon'|'morning'|'shortcuts'|'intro'|'introTone'|'introReminder';
const art=(name:string)=>import.meta.env.BASE_URL+'art/'+name;
function Mascot({size=108,character='sun',mood='normal',tone}:{size?:number;character?:Character;mood?:'normal'|'happy'|'calm'|'icon';tone?:Tone}){
 const expression=tone==='gentle'?'happy':tone==='strict'?'calm':tone==='direct'?'normal':mood;
 const face={normal:'95-17448-img3.svg',happy:'95-4721-img1.svg',calm:'82-364-img1.svg',icon:'95-16660-img1.svg'}[expression];
 const portrait=tone&&tone!=='direct'?character+'-'+tone+'.svg':character==='owl'?'95-16660-img2.svg':'95-16660-img3.svg';
 const animated=size>=76&&mood!=='icon';
 const blink=animated&&character==='owl'&&tone!=='gentle';
 return <span aria-hidden className={'mascot '+expression} data-character={character} data-tone={tone} data-idle={animated?character:undefined} style={{width:size,height:size}}>
 <span className="mascot-motion-layer">
 {character==='sun'?<><img className="rays" alt="" src={art('95-17448-img2.svg')}/><img className="face" alt="" src={art(face)}/></>:<><img className="character-art" alt="" src={art(portrait)}/>{blink&&<img className="owl-blink" alt="" src={art('owl-blink-'+(tone==='strict'?'strict':'direct')+'.svg')}/>}</>}
 </span></span>;
}
const glyphs={backup:<><path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/></>,today:<><rect x="4" y="6" width="16" height="14" rx="2"/><path d="M8 3v6m8-6v6M7 12h10M8 15h4"/></>,tasks:<><rect x="6" y="5" width="13" height="16" rx="2"/><path d="M9 5V3h6v2m-5 5h5m-5 4h5m-5 3h5"/></>,profile:<><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="10" r="2"/><path d="M8 17c0-4 8-4 8 0"/></>,add:<path d="M12 5v14M5 12h14"/>,back:<path d="m15 6-6 6 6 6"/>,next:<path d="m9 6 6 6-6 6"/>,close:<path d="m6 6 12 12M6 18 18 6"/>,clock:<><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></>,bell:<><path d="M18 10a6 6 0 0 0-12 0c0 5-2 4-2 6h16c0-2-2-1-2-6M10 20h4"/></>,check:<path d="m5 12 5 5L19 7"/>,inbox:<><path d="M5 5h14l2 9v5H3v-5l2-9Z"/><path d="M4 13h4l2 3h4l2-3h4"/></>} as const;
function Icon({name,size=21}:{name:keyof typeof glyphs;size?:number}){return <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">{glyphs[name]}</svg>}
function Btn({children,onClick,variant='primary',disabled=false}:{children:React.ReactNode;onClick:()=>void;variant?:'primary'|'white'|'tertiary'|'soft';disabled?:boolean}){return <button className={'btn '+variant} onClick={onClick} disabled={disabled}>{children}</button>}
function Header({title,back,close=false}:{title:string;back:()=>void;close?:boolean}){return <header className="inner-header"><button className="circle" aria-label={close?'Закрыть':'Назад'} onClick={back}><Icon name={close?'close':'back'}/></button><strong>{title}</strong></header>}
function Row({title,sub,value,icon,onClick,selected}:{title:string;sub?:string;value?:string;icon?:keyof typeof glyphs;onClick:()=>void;selected?:boolean}){return <button className="row" aria-pressed={selected} onClick={onClick}>{icon&&<i><Icon name={icon}/></i>}<span className="row-label">{title}{sub&&<small>{sub}</small>}</span>{value&&<small>{value}</small>}<Icon name="next" size={16}/></button>}
function App({scope=key,email,registrationName,signOut,openLogin}:{scope?:string;email?:string;registrationName?:unknown;signOut?:()=>Promise<void>;openLogin?:()=>void}){
 const [leaving,setLeaving]=useState(false);
 const [pushEndpoint,setPushEndpoint]=useState(()=>systemPushConfigured&&signOut?savedEndpoint(scope):null);
 const [pushBusy,setPushBusy]=useState(false),[pushResult,setPushResult]=useState(''),[pushError,setPushError]=useState(false);
 const [pushEnv,setPushEnv]=useState(pushEnvironment);
 const queue=useRef<Promise<void>>(Promise.resolve()), lastSync=useRef(''), lastContext=useRef(''), systemScheduled=useRef(new Set<string>());
 const [showPushNames,setShowPushNames]=useState(()=>{try{return localStorage.getItem(scope+':push-names')==='yes'}catch{return false}});
 const serialized=(op:()=>Promise<void>)=>{const job=queue.current.catch(()=>{}).then(op);queue.current=job;return job};
 const [initial]=useState(()=>{let raw:string|null=null;try{raw=localStorage.getItem(scope);return {state:raw?parse(raw):blank,raw:null}}catch{return {state:blank,raw}}});
 const [s,update]=useState<State>(()=>({...initial.state,name:profileName(initial.state.name,registrationName,!!signOut)}));
 const [corrupt,setCorrupt]=useState(initial.raw);
 const [morningOn,setMorningOn]=useState(()=>morningEnabled(scope));
 const [settingsParent,setSettingsParent]=useState<'profile'|'notices'>('profile');
 const [pushParent,setPushParent]=useState<'profile'|'notices'|'reminderSettings'>('profile');
 const [screen,setScreen]=useState<Screen>(()=>{try{
   if(new URLSearchParams(location.search).get('command')==='morning'&&morningOn&&morningHours(Date.now()))return 'morning';
   if(email||localStorage.getItem('keepyai.welcome-v1')||localStorage.getItem(scope))return 'today';
   return 'intro';
 }catch{return 'today'}}),[tab,setTab]=useState<Tab>('today');
 const [firstTime,setFirstTime]=useState(firstReminderTime),[firstTitle,setFirstTitle]=useState(''),[firstError,setFirstError]=useState('');
 const [draft,setDraft]=useState<Task|null>(null),[formPhase,setPhase]=useState<0|1|2>(0);
 const [doneTitle,setDoneTitle]=useState(''),[now,setNow]=useState(Date.now),[notice,setNotice]=useState<Notice|null>(null),[preview,setPreview]=useState(''),[message,setMessage]=useState(''),[storageError,setStorageError]=useState(false);
 useEffect(()=>{if(message!=='Задача создана.')return;const t=window.setTimeout(()=>setMessage(''),2600);return()=>window.clearTimeout(t)},[message]);
 const iconSelection=useAppIcon(scope);
 const currentIcon=iconSelection.current;
 const [previewIndex,setPreviewIndex]=useState(0);
 useEffect(()=>{
   if(screen!=='tone'||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const interval=window.setInterval(()=>{if(!document.hidden)setPreviewIndex(i=>i+1)},6000);
   return ()=>window.clearInterval(interval);
 },[screen]);
 const [scheduleDay,setScheduleDay]=useState(day),[filter,setFilter]=useState<'all'|'open'|'done'>('all');
 const file=useRef<HTMLInputElement>(null);
 const stage=useRef<HTMLElement>(null), dialogRef=useRef<HTMLElement>(null);
 const returnFocus=useRef<HTMLElement|null>(null), firstScreen=useRef(true);
 const isNoticeOpen=notice!==null;
 const syncPush=async(endpoint:string,state:State)=>{
   const {reminders,context}=planSystemPushes(state,Date.now(),showPushNames);
   const localFingerprint=JSON.stringify(context);
   if(lastContext.current!==localFingerprint){
     try{await writePushContext(context);lastContext.current=localFingerprint}
     catch{lastContext.current='';await clearPushContext().catch(()=>{})}
   }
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
 },[pushEndpoint,s,showPushNames,leaving,corrupt]);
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
     await serialized(async()=>{await removePush(scope,pushEndpoint);lastContext.current='';lastSync.current='';systemScheduled.current.clear()});
     setPushEndpoint(null);setPushError(false);setPushResult('Системные уведомления выключены.');
   }catch(error){setPushResult(error instanceof Error?error.message:'Не удалось выключить уведомления.')}
   finally{setPushBusy(false)}
 };
 const testSystemPush=async()=>{
   if(!pushEndpoint)return;
   setPushBusy(true);setPushResult('');
   try{
     const sample=buildNudge({event:'start',character:s.character,tone:s.tone,title:'',privacy:s.privacy?'hidden':'full'});
     await serialized(async()=>{await callPush({action:'test',endpoint:pushEndpoint,body:systemPushBody(s,sample.body)})});
     setPushResult('Тестовый пуш отправлен. Проверь Центр уведомлений или экран блокировки.');
   }catch(error){setPushResult(error instanceof Error?error.message:'Не удалось отправить тестовый пуш.')}
   finally{setPushBusy(false)}
 };
 const save=(change:Partial<State>)=>update(prev=>({...prev,...change}));
 useEffect(()=>{if(corrupt!==null||screen.startsWith('intro'))return;try{localStorage.setItem(scope,JSON.stringify(s));setStorageError(false)}catch{setStorageError(true)}},[s,corrupt,scope,screen]);
 useEffect(()=>{const poll=()=>setNow(Date.now());const t=setInterval(poll,500);window.addEventListener('focus',poll);document.addEventListener('visibilitychange',poll);return()=>{clearInterval(t);window.removeEventListener('focus',poll);document.removeEventListener('visibilitychange',poll)}},[]);
 useEffect(()=>{
   window.scrollTo(0,0);
   if(firstScreen.current){firstScreen.current=false;return}
   if(screen==='form'&&formPhase===0)return;
   const target=stage.current?.querySelector<HTMLElement>('h1, .inner-header strong, .te-header h2');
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

 const go=(next:Tab)=>{setScreen(next);setTab(next)};
 const formOrigin=useRef<Screen>('today');
 const draftShelf=useTaskDrafts(scope,day(new Date(now)));
 useEffect(()=>{if(screen!=='form')draftShelf.flush()},[screen]);
 const savedVersion=draft?s.tasks.find(t=>t.id===draft.id):undefined;
 const applyDraft=(task:Task)=>{setDraft(task);draftShelf.queue(task,s.tasks.find(t=>t.id===task.id),formPhase)};
 const changePhase=(phase:0|1|2)=>{
  setPhase(phase);
  if(draft&&meaningfulDraft(draft,savedVersion))draftShelf.queue(draft,savedVersion,phase);
 };
 const reopenDraft=({task,phase}:TaskDraft)=>{
  formOrigin.current='drafts';
  const original=s.tasks.find(t=>t.id===task.id);
  setDraft(original?{...task,done:original.done,snooze:original.snooze}:{...task,done:false,snooze:undefined});
  setPhase(task.title.trim()?phase:0);setScreen('form');
 };
 const edit=(task?:Task,_fromInbox=false,existing=Boolean(task))=>{formOrigin.current=screen;setDraft(task??newTask(scheduleDay));setPhase(existing?2:0);setScreen('form')};
 const closeForm=()=>{if(!draftShelf.flush()){setMessage('Черновик не сохранился на этом устройстве.');return}setDraft(null);setScreen(formOrigin.current)};
 const saveAsDraft=()=>{
  if(!draft||!meaningfulDraft(draft,savedVersion))return;
  if(!draftShelf.queue(draft,savedVersion,formPhase,true)){setMessage('Черновик не сохранился на этом устройстве.');return}
  closeForm()
 };
 const focusTask=s.focus?s.tasks.find(t=>t.id===s.focus!.id):undefined;
 const left=s.focus?remaining(s.focus,Math.max(now,Date.now())):0;
 const completed=s.tasks.filter(t=>t.done&&t.date===scheduleDay).length;
 const scheduled=s.tasks.filter(t=>t.date===scheduleDay).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
 const inbox=s.tasks.filter(t=>!t.date&&!t.done);
 const lead=scheduled.find(t=>!t.done);
 const todays=day(new Date(now)), morningTasks=s.tasks.filter(t=>t.date===todays&&!t.done).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
 const anyDated=s.tasks.some(t=>t.date);
 const yesterday=useRef(todays);
 useEffect(()=>{
   const previous=yesterday.current;
   if(previous!==todays){
     yesterday.current=todays;
     setScheduleDay(d=>d===previous?todays:d);
   }
 },[todays]);
 const canSeeMorning=morningOn&&morningHours(now);
 useEffect(()=>{if(screen==='morning'&&!canSeeMorning)setScreen('today')},[screen,canSeeMorning]);
 const openSettings=(from:'profile'|'notices')=>{setSettingsParent(from);setScreen('reminderSettings')};
 const openPush=(from:'profile'|'notices'|'reminderSettings')=>{setPushParent(from);setScreen('lockPush')};
 const doneWelcome=(login=false,task?:Task)=>{
  const next=task?{...s,tasks:[...s.tasks,task]}:s;
  try{localStorage.setItem(scope,JSON.stringify(next));localStorage.setItem('keepyai.welcome-v1','1')}catch{setStorageError(true);return}
  if(task){update(next);setScheduleDay(task.date);setMessage('Задача создана.')}
  go('today');if(login&&openLogin)openLogin()
 };
 const stageFirst=()=>{
  const task=firstReminderTask(firstTitle,firstTime.date,firstTime.time);
  if(!task){setFirstError('Введи название задачи и выбери время в будущем.');return}
  setFirstError('');doneWelcome(false,{...task,icon:inferTaskIcon(task.title)})
 };
 const saveTask=()=>{if(!draft||!draft.title.trim()||!Number.isInteger(draft.minutes)||draft.minutes<1||draft.minutes>720)return false;const t={...draft,title:draft.title.trim(),icon:draft.icon??inferTaskIcon(draft.title),time:draft.date?draft.time:''};
 const previous=s.tasks.find(x=>x.id===t.id);
 if(previous){t.done=previous.done;t.snooze=previous.snooze;if(t.date!==previous.date||t.time!==previous.time||t.lead!==previous.lead)delete t.snooze}
 const next={...s,tasks:previous?s.tasks.map(x=>x.id===t.id?t:x):[...s.tasks,t]};
 // Keep the draft until the saved task is durably written.
 if(corrupt!==null){setMessage('Сначала восстанови данные из резервной копии. Черновик не удалён.');return false}
 try{localStorage.setItem(scope,JSON.stringify(next))}catch{setMessage('Задачу не удалось сохранить. Черновик не удалён.');return false}
 update(next);draftShelf.remove(t.id);closeForm();return true};
 const complete=(task:Task)=>{update(p=>({...p,tasks:p.tasks.map(t=>t.id===task.id?{...t,done:true}:t),focus:p.focus?.id===task.id?null:p.focus}));setDoneTitle(task.title);setScreen('done')};
 const start=(task:Task)=>{if(!Number.isInteger(task.minutes)||task.minutes<1||task.minutes>720)return;setMessage('');if(s.focus&&s.focus.id!==task.id){setMessage('Сначала закончи текущий фокус.');setScreen('focus');return}if(!s.focus){const total=task.minutes*60000;save({focus:{id:task.id,total,left:total,end:Date.now()+total}})}setNotice(null);setScreen('focus')};
 const bumpFocus=(minutes:Adjustment)=>update(p=>adjustTime(p,minutes,Date.now()));
 const toggleFocus=()=>update(p=>{const f=p.focus;if(!f)return p;const timestamp=Date.now();if(remaining(f,timestamp)<=0)return p;return {...p,focus:f.end===null?{...f,end:timestamp+f.left}:{...f,end:null,left:remaining(f,timestamp)}}});
 const focusMark=s.focus?.end==null?'':'step:'+s.focus.end;
 const focusCheck=screen==='focus'&&Boolean(s.focus?.end&&!s.focus.warned&&s.notifications&&left>0&&left<=checkAt(s.focus.total)&&!s.seen.includes(focusMark)&&!quietAt(s,now));
 const acknowledgeFocus=()=>update(p=>p.focus?{...p,focus:{...p.focus,warned:true}}:p);
 const emit=(task:Task,event:NudgeEvent,marker:string)=>{
   const n=buildNudge({event,tone:s.tone,character:s.character,title:task.title,step:task.steps.find(x=>!x.done)?.label,privacy:s.privacy?'hidden':'full',recentIds:s.recent,seed:s.history.length});
   const returning=event==='start'&&task.snooze!==undefined&&!s.privacy;
   const entry={...n,body:returning?'Ты просил напомнить через 15 минут. '+n.body:n.body,task:task.id,at:Date.now(),character:s.character,tone:s.tone};
   update(p=>({...p,seen:[...p.seen.slice(-499),marker],recent:[...p.recent.slice(-19),n.id],history:[entry,...p.history].slice(0,100)}));
   setNotice(entry);
 };
 useEffect(()=>{
   if(!s.notifications||quietAt(s,now)||document.visibilityState==='hidden'||notice)return;
   if(s.focus&&focusTask&&s.focus.end!==null){
     if(left===0&&!s.seen.includes('finish:'+s.focus.end)){emit(focusTask,'finish','finish:'+s.focus.end);return}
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
 const gallery=(c:Character=s.character,t:Tone=s.tone)=>buildNudge({event:'start',tone:t,character:c,title:'Доделать презентацию',step:'Открыть файл',privacy:'full',seed:previewIndex}).body;
 const progress=(total:number,done:number)=><div className="progress" style={{'--progress':String(total?done/total*100:0)+'%'} as React.CSSProperties}><span>{done}/{total}</span></div>;
 const showDate=new Intl.DateTimeFormat('ru',screen==='today'&&scheduleDay!==todays?{weekday:'long'}:{weekday:'long',day:'numeric',month:'long'}).format(new Date(scheduleDay+'T12:00:00'));
 const toggleSteps=(task:Task,index:number)=>update(p=>({...p,tasks:p.tasks.map(t=>t.id===task.id?{...t,steps:t.steps.map((x,i)=>i===index?{...x,done:!x.done}:x)}:t)}));
 const taskList=(tasks:Task[])=>tasks.length?<div className="timeline">{tasks.map(t=><button key={t.id} style={taskAccent(t.color) as React.CSSProperties} className={'task-line '+(t.id===lead?.id?'highlight':'')+(t.done?' completed':'')} onClick={()=>edit(t,screen==='inbox')}><time>{t.time||'—'}</time><div className="task-node"/>{t.done?<Icon name="check"/>:<TaskGlyph name={t.icon??inferTaskIcon(t.title)}/>}<span><b>{t.title}</b><small>{t.done?'Готово':minutesText(t.minutes)} {t.minutes>1&&<i style={{width:Math.min(96,t.minutes/15*22)}}/>}</small></span></button>)}</div>:<p className="empty small">Здесь пока нет задач.</p>;
 const changeDay=(change:number)=>{const d=new Date(scheduleDay+'T12:00:00');d.setDate(d.getDate()+change);setScheduleDay(day(d))};
 const selectedDate=new Date(scheduleDay+'T12:00:00');
 const dayTitle=scheduleDay===todays?'Сегодня':new Intl.DateTimeFormat('ru',{day:'numeric',month:'long'}).format(selectedDate);
 const planTitle=<div className="section-title plan-title"><h3>План дня</h3><div className="day-picker" aria-label="Выбрать день"><button aria-label="Предыдущий день" onClick={()=>changeDay(-1)}>‹</button><button onClick={()=>setScheduleDay(day())}>{scheduleDay===todays?'Сегодня':scheduleDay.slice(5).split('-').reverse().join('.')}</button><button aria-label="Следующий день" onClick={()=>changeDay(1)}>›</button></div></div>;
 const baseScreen=screen==='today'||screen==='tasks'||screen==='profile';
 const backGesture=React.useCallback(()=>{
   if(isNoticeOpen){setNotice(null);return}
   stage.current?.querySelector<HTMLButtonElement>('.inner-header > button, .te-header > button')?.click();
 },[isNoticeOpen]);
 useSwipeBack(isNoticeOpen||(!baseScreen&&screen!=='intro'),backGesture,screen+formPhase);
 return <div className={'app '+(baseScreen?'with-tabs':'')}>
 {corrupt!==null&&<div role="alert" className="failure">Старые данные не прочитались. Они сохранены: скачай копию или восстанови исправный файл в профиле. До этого изменения не записываются.</div>}
 {storageError&&<div role="alert" className="failure">На устройстве не удалось сохранить изменения. Скачай резервную копию.</div>}
 {message&&<div className={'toast'+(message==='Задача создана.'?' toast-created':'')} role="status" inert={isNoticeOpen}>{message==='Задача создана.'&&<Icon name="check" size={19}/>}<span className="toast-copy">{message}</span><button aria-label="Закрыть сообщение" onClick={()=>setMessage('')}>×</button></div>}
 <main key={screen+':'+(screen==='form'?formPhase:0)} className={'screen-stage screen-'+screen} ref={stage} inert={isNoticeOpen}>
 {screen==='intro'&&<>
 <div className="welcome-step">Знакомство · 1 из 3</div>
 <h1 className="smaller">Выбери Кипи</h1><p className="sub">С кем тебе проще начать? Образ можно сменить в любое время.</p>
 <div className="welcome-stack"><div className="welcome-picture"><Mascot size={102} character={s.character} mood="happy"/></div>
 <div className="intro-picker" aria-label="Персонаж">{(Object.keys(characterNames) as Character[]).map(who=><button key={who} className="card" aria-pressed={s.character===who} onClick={()=>save({character:who})}><Mascot size={46} character={who}/>{characterNames[who]}</button>)}</div></div>
 <div className="bottom"><Btn onClick={()=>setScreen('introTone')}>Дальше</Btn>{openLogin&&<Btn variant="white" onClick={()=>doneWelcome(true)}>У меня есть аккаунт</Btn>}<Btn variant="tertiary" onClick={()=>doneWelcome()}>Продолжить без входа</Btn></div></>}
 {screen==='introTone'&&<>
 <Header title="Кипи" back={()=>setScreen('intro')}/><div className="welcome-step">Знакомство · 2 из 3</div><h1 className="smaller">Тон напоминаний</h1><p className="sub">Одна и та же задача. Сравни, как Кипи предложит начать.</p>
 <div className="welcome-picture"><Mascot size={102} character={s.character} tone={s.tone}/></div>
 <div className="filters" role="group" aria-label="Тон напоминаний">{(Object.keys(tones) as Tone[]).map(t=><button key={t} aria-pressed={s.tone===t} onClick={()=>save({tone:t})}>{tones[t]}</button>)}</div>
 <div className="card welcome-preview" aria-live="polite"><small>Доделать презентацию</small><p>{welcomeSample[s.character][s.tone]}</p></div>
 <div className="bottom"><Btn onClick={()=>setScreen('introReminder')}>Дальше</Btn></div></>}
 {screen==='introReminder'&&<>
 <Header title="Кипи" back={()=>setScreen('introTone')}/><div className="welcome-step">Знакомство · 3 из 3</div><h1 className="smaller">Первое напоминание</h1><p className="sub">Кипи напомнит в открытом приложении. Системные уведомления можно настроить отдельно в профиле после входа.</p>
 <form id="first-reminder" className="card welcome-fields" onSubmit={e=>{e.preventDefault();stageFirst()}}>
  <label>Задача<input autoComplete="off" maxLength={140} required placeholder="Например, открыть презентацию" value={firstTitle} onChange={e=>{setFirstTitle(e.target.value);setFirstError('')}}/></label>
  <label>Дата<input type="date" min={day()} required value={firstTime.date} onChange={e=>{setFirstTime({...firstTime,date:e.target.value});setFirstError('')}}/></label>
  <label>Время<input type="time" required value={firstTime.time} onChange={e=>{setFirstTime({...firstTime,time:e.target.value});setFirstError('')}}/></label>
  {firstError&&<p role="alert">{firstError}</p>}
 </form>
 <div className="bottom"><button className="btn primary" type="submit" form="first-reminder">Поставить напоминание</button><Btn variant="tertiary" onClick={()=>doneWelcome()}>Пропустить</Btn></div></>}
 {(screen==='today'||screen==='tasks')&&<>
 <div className="dayhead"><div><p>{showDate}</p><h1>{screen==='today'?dayTitle:tabs[screen]}</h1></div><div className="dayhead-extra">{scheduled.length>0&&progress(scheduled.length,completed)}</div></div>
 {screen==='today'?<>
 {scheduled.length===0?<div className="empty-today">
 <div className="empty-today-hero"><TodayMascot large character={s.character} now={now}/><div><h2>С чего начнём?</h2><p>Добавь одно дело. Я напомню, когда пора будет начать.</p></div></div>
 {anyDated&&planTitle}
 <div className="bottom"><Btn onClick={()=>edit()}>Добавить задачу</Btn></div></div>:<>
 {lead?<section className="lead" style={taskAccent(lead.color) as React.CSSProperties}><div className="lead-text"><p><i/> {lead.time?'Начало в '+lead.time:'В плане'} · {minutesText(lead.minutes)}</p><h2><span className="lead-task-glyph"><TaskGlyph name={lead.icon??inferTaskIcon(lead.title)} size={18}/></span>{lead.title}</h2><p>{lead.steps.find(x=>!x.done)?.label||'Начни с первого небольшого шага.'}</p></div><TodayMascot character={s.character} now={now}/></section>:<section className="empty hero"><div><h2>{scheduleDay===todays?'На сегодня всё':'Всё выполнено'}</h2><p>Все задачи на этот день выполнены.</p></div><TodayMascot character={s.character} now={now}/></section>}
 <Btn onClick={()=>lead?start(lead):edit()}>{lead?(s.focus?.id===lead.id?'Открыть фокус':'Начать'):'Добавить задачу'}</Btn>
  {canSeeMorning&&scheduleDay===todays&&<button className="btn section-action morning-action" onClick={()=>setScreen('morning')}>Утренний план ›</button>}
 {planTitle}
 {taskList(scheduled)}
 </>}
 </>:<>
 <div className="card inbox-preview"><Row title={inbox.length?'Входящие · '+inbox.length:'Входящие'} sub={inbox.length?inbox.slice(0,2).map(t=>t.title).join(' · '):'Задачи без даты'} icon="inbox" onClick={()=>setScreen('inbox')}/></div>
 <MatrixLink tasks={s.tasks} open={()=>setScreen('matrix')}/>
 <div className="section-title"><h3>Запланировано</h3></div>
 <div className="filters" aria-label="Фильтр задач">{(['all','open','done'] as const).map(f=><button key={f} onClick={()=>setFilter(f)} aria-pressed={filter===f}>{({all:'Все',open:'В работе',done:'Готовые'})[f]}</button>)}</div>
 {taskList([...s.tasks].filter(t=>t.date&&(filter==='all'||(filter==='done')===t.done)).sort((a,b)=>(a.date+'T'+a.time).localeCompare(b.date+'T'+b.time)))}
 <div className="card inbox-preview"><Row title={draftShelf.entries.length?'Черновики · '+draftShelf.entries.length:'Черновики'} sub="Несохранённые задачи и правки" icon="inbox" onClick={()=>setScreen('drafts')}/></div>
 </>}
 </>}
 {screen==='shortcuts'&&<><Header title="Профиль" back={()=>go('profile')}/><MorningCommand scope={scope} enabled={morningOn} onChange={setMorningOn}/></>}
 {screen==='morning'&&canSeeMorning&&<><Header title="План дня" back={()=>go(tab)}/><h1 className="smaller">Утренний план</h1><p className="sub">{morningTasks.length?'Выбери, с чего начнёшь сегодня.':'На сегодня ещё ничего не запланировано.'}</p>{taskList(morningTasks)}<div className="bottom"><Btn onClick={()=>morningTasks[0]?start(morningTasks[0]):edit()}>{morningTasks.length?'Начать первое дело':'Добавить задачу'}</Btn></div></>}
 {screen==='matrix'&&<><Header title="Задачи" back={()=>go('tasks')}/><Matrix tasks={s.tasks} moveTask={(id,priority)=>update(p=>({...p,tasks:p.tasks.map(t=>t.id===id?{...t,priority}:t)}))} edit={t=>edit(t)} completeTask={t=>update(p=>({...p,focus:p.focus?.id===t.id?null:p.focus,tasks:p.tasks.map(item=>item.id===t.id?{...item,done:!item.done}:item)}))}/></>}
 {screen==='drafts'&&<><Header title="Задачи" back={()=>go('tasks')}/><h1>Черновики</h1>
 <p className="sub">Сохраняются на этом устройстве до конца дня. В полночь черновики удаляются, а сохранённые задачи остаются.</p>
 {draftShelf.entries.length?<div className="card">{draftShelf.entries.map(entry=><Row key={entry.task.id} title={entry.task.title.trim()||'Задача без названия'} sub={s.tasks.some(t=>t.id===entry.task.id)?'Несохранённые правки':'Новая задача'} icon="tasks" onClick={()=>reopenDraft(entry)}/>)}</div>:<p className="empty small">Черновиков пока нет.</p>}
 </>}
 {screen==='inbox'&&<><Header title="Задачи" back={()=>go('tasks')}/><h1>Входящие</h1><p className="sub">Дела без даты. Открой задачу, чтобы поставить её в план.</p>{taskList(inbox)}<div className="bottom"><Btn onClick={()=>edit({...newTask('')},true,false)}>Добавить во входящие</Btn></div></>}
 {screen==='profile'&&<>
 <div className="profile-hero"><div><p className="sub">Профиль</p><h1>{s.name||'Мой аккаунт'}</h1><button className="plain sub" onClick={()=>setScreen('data')}>Аккаунт и данные <span>›</span></button></div><Mascot character={s.character} tone={s.tone}/></div>
 <div className="two profile-tiles"><button className="card" onClick={()=>setScreen('notices')}><span aria-hidden className="material-round">{'\uE7F4'}</span><b>Уведомления</b><small>{s.history.length} в журнале</small></button><button className="card" onClick={()=>setScreen('tone')}><span aria-hidden className="material-round">{'\uE050'}</span><b>Тон</b><small>{tones[s.tone]}</small></button></div>
 <div className="profile-list"><Row title="Образы и голоса" icon="profile" value={characterNames[s.character]} onClick={()=>{setPreview('');setScreen('characters')}}/><button className="profile-app-icon" onClick={()=>setScreen('appIcon')}><img src={currentIcon.image} alt="" width={30} height={30}/><b>Иконка приложения</b><Icon name="next" size={16}/></button><Row title="Команды Siri" icon="today" onClick={()=>setScreen('shortcuts')}/><Row title="Тихие часы" icon="clock" value={s.quiet?'Включены':'Выкл.'} onClick={()=>openSettings('profile')}/><Row title="Экран блокировки" icon="bell" value={pushEndpoint&&pushEnv==='available'?'Включён':undefined} onClick={()=>openPush('profile')}/><Row title="Резервное копирование" icon="backup" onClick={()=>setScreen('backup')}/></div>
 <p className="local-note">{email?'Задачи хранятся только в этом браузере.':'Задачи остаются в этом браузере. Вход не обязателен.'}</p>
 {openLogin&&<Btn onClick={openLogin}>Войти в аккаунт</Btn>}
 {signOut&&<Btn variant="tertiary" disabled={leaving||pushBusy} onClick={async()=>{setLeaving(true);try{if(pushEndpoint){await serialized(async()=>{await removePush(scope,pushEndpoint);lastSync.current='';systemScheduled.current.clear()});setPushEndpoint(null)}await signOut()}catch{setMessage('Не получилось выйти или отключить пуши на этом устройстве. Проверь интернет и попробуй снова.')}finally{setLeaving(false)}}}>Выйти из аккаунта</Btn>}
 </>}
 {screen==='appIcon'&&<><Header title={tab==='today'?'Сегодня':'Профиль'} back={()=>go(tab)}/><AppIconSettings selection={iconSelection}/></>}
 {screen==='characters'&&<><Header title="Профиль" back={()=>go('profile')}/><h1 className="smaller">Образы и голоса</h1><div className="character-showcase card" data-character={s.character}><Mascot size={108} character={s.character} tone={s.tone}/><h2>{characterNames[s.character]}</h2><small>{characterStyles[s.character]}</small></div><div className="characters">
 {(Object.keys(characterNames) as Character[]).map(c=><button className={'card character-card '+(s.character===c?'chosen':'')} key={c} aria-pressed={s.character===c} onClick={()=>{save({character:c});setPreview(gallery(c))}}><span className={'portrait '+c}><Mascot size={74} character={c} mood="icon"/></span><span><b>{characterNames[c]}</b><small>{characterStyles[c]}</small></span>{s.character===c?<Icon name="check"/>:<Icon name="next"/>}</button>)}
 </div><div className="card sample" aria-live="polite"><b>{characterNames[s.character]} · пример</b><p>{preview||'Выбери персонажа, чтобы прочитать его подсказку.'}</p></div><div className="bottom"><Btn onClick={()=>go('profile')}>Готово</Btn></div></>}
 {screen==='tone'&&<><Header title="Профиль" back={()=>go('profile')}/><h1 className="smaller">Тон напоминаний</h1><p className="sub">Выбери, как Кипи будет напоминать о задачах. Частота не изменится.</p>
 <div className="tone-now"><div><small>Сейчас</small><h2>{tones[s.tone]}</h2></div><Mascot size={76} character={s.character} tone={s.tone}/></div>
 {(Object.keys(tones) as Tone[]).map(t=><Row key={t} title={tones[t]} sub={gallery(s.character,t)} selected={s.tone===t} icon={s.tone===t?'check':undefined} onClick={()=>save({tone:t})}/>)}
 <div className="bottom"><Btn onClick={()=>go('profile')}>Готово</Btn></div></>}
 {screen==='notices'&&<><Header title="Профиль" back={()=>go('profile')}/><h1 className="smaller">Уведомления</h1><div className="card notice-status"><small>Сейчас</small><h2>{pushEnv==='denied'?'Разрешение выключено':pushEndpoint&&pushEnv==='available'?'Пуши включены':'Пуши не включены'}</h2></div><div className="card"><Row title="Экран блокировки" sub={pushEndpoint?'Проверить системный пуш':'Разрешение и тест пуша'} icon="bell" onClick={()=>openPush('notices')}/><Row title="Настройки и проверка" icon="clock" onClick={()=>openSettings('notices')}/></div><h3>Журнал в приложении</h3>
 {s.history.length?s.history.map((n)=><button className="card history" key={n.id+n.at} onClick={()=>{const t=s.tasks.find(t=>t.id===n.task);if(t)edit(t)}}><Mascot size={38} character={n.character} tone={n.tone}/><span><b>{n.title}</b><p>{n.body}</p></span><small>{new Date(n.at).toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})}</small></button>):<p className="sub">Здесь появятся подсказки, которые Кипи уже показал.</p>}</>}
 {screen==='reminderSettings'&&<><Header title={settingsParent==='notices'?'Уведомления':'Профиль'} back={()=>setScreen(settingsParent)}/><h1 className="smaller">Напоминания</h1><p className="sub">Выбери, когда и как Кипи напоминает о делах.</p><div className="card settings">
 <AppleSwitch label="Напоминать о задачах" checked={s.notifications} onChange={notifications=>save({notifications})}/>
 <AppleSwitch label="Скрывать детали задач" checked={s.privacy} onChange={privacy=>save({privacy})}/>
 <AppleSwitch label="Тихие часы" checked={s.quiet} onChange={quiet=>save({quiet})}/>
 {s.quiet&&<><label>С <input aria-label="Тихие часы с" type="time" value={s.quietStart} onChange={e=>e.target.value&&save({quietStart:e.target.value})}/></label><label>До <input aria-label="Тихие часы до" type="time" value={s.quietEnd} onChange={e=>e.target.value&&save({quietEnd:e.target.value})}/></label></>}
 </div><div className="bottom"><Btn variant="white" onClick={()=>openPush('reminderSettings')}>Экран блокировки</Btn><Btn onClick={()=>{const example=lead??{...newTask(),title:'Доделать презентацию'};const n=buildNudge({event:'start',tone:s.tone,character:s.character,title:example.title,privacy:s.privacy?'hidden':'full',seed:Date.now()});setNotice({...n,task:'',at:Date.now(),character:s.character,tone:s.tone})}}>Показать пример в приложении</Btn></div></>}
 {screen==='lockPush'&&<><Header title={pushParent==='notices'?'Уведомления':pushParent==='profile'?'Профиль':'Напоминания'} back={()=>setScreen(pushParent)}/><h1 className="smaller">Экран блокировки</h1>{systemPushConfigured&&<p className="sub">Пуши напомнят о задаче, даже когда KipiAI закрыт.</p>}
 {systemPushConfigured&&<section className="card push-settings" aria-label="Системные уведомления">
 <h3>На экране блокировки</h3>
 {!signOut?<><p>Войди в аккаунт, чтобы получать пуши, когда KipiAI закрыт.</p>{openLogin&&<Btn onClick={openLogin}>Войти в аккаунт</Btn>}</>
 :pushEnv==='install'?<p>В Safari нажми «Поделиться» → «На экран Домой». Затем открой KipiAI с иконки и включи уведомления здесь.</p>
 :pushEnv==='unsupported'?<p>Этот браузер не поддерживает системные уведомления. Для iPhone нужна iOS 16.4 или новее.</p>
 :<><p>{pushEnv==='denied'?'Уведомления запрещены. Разреши их в системных настройках KipiAI.':'На это устройство придут напоминания о старте задач на ближайшие 7 дней.'}</p>
 {pushEndpoint&&<><AppleSwitch label="Показывать название задачи в пуше" checked={showPushNames&&!s.privacy} onChange={checked=>{
   try{localStorage.setItem(scope+':push-names',checked?'yes':'no')}catch{}
   setShowPushNames(checked);if(checked&&s.privacy)save({privacy:false});
 }}/><p>Название видно на экране блокировки, если iOS показывает превью. Оно остаётся на устройстве.</p></>}
 {pushEndpoint?<><Btn disabled={pushBusy||pushEnv==='denied'} onClick={testSystemPush}>Отправить тестовый пуш</Btn><Btn variant="tertiary" disabled={pushBusy} onClick={disableSystemPush}>Выключить на этом устройстве</Btn></>:<Btn disabled={pushBusy||pushEnv==='denied'} onClick={enableSystemPush}>Включить системные уведомления</Btn>}</>}
 {pushError&&<p role="status">Изменения пока не передались серверу. Проверь интернет и снова открой KipiAI.</p>}
 {pushResult&&<p role="status">{pushResult}</p>}
 </section>}{!systemPushConfigured&&<p className="card sample">Системные пуши в этой сборке не подключены.</p>}</>}
 {screen==='data'&&<><Header title="Профиль" back={()=>go('profile')}/><AccountDetails name={s.name} email={email} authenticated={!!signOut} onSave={name=>{save({name});go('profile')}}/></>}
 {screen==='backup'&&<><Header title="Профиль" back={()=>go('profile')}/><h1 className="smaller">Резервное копирование</h1>
 <p className="sub">Скачай задачи и настройки в файл перед сменой браузера или устройства.</p>
 <p className="local-note">Файл содержит личные данные. Храни его в надёжном месте. При восстановлении текущие задачи и настройки заменятся данными из файла.</p>
 <div className="bottom">
 <Btn onClick={()=>{const u=URL.createObjectURL(new Blob([(corrupt??JSON.stringify(s,null,2))],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download='KipiAI-'+day()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}}>Скачать копию</Btn>
 <Btn variant="white" onClick={()=>file.current?.click()}>Восстановить из копии</Btn><input hidden ref={file} type="file" accept=".json,application/json" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return;try{if(f.size>8000000)throw Error('Копия слишком большая');const next=parse(await f.text());if(window.confirm('Заменить текущие задачи и настройки данными из этой копии?')){setCorrupt(null);update(previous=>({...next,name:signOut?previous.name:profileName(next.name,undefined,false)}));setMessage('Копия восстановлена.')}}catch(err){setMessage(err instanceof Error?err.message:'Не удалось прочитать копию. Данные не изменены.')}}}/>
 </div></>}
 {screen==='form'&&draft&&<TaskEditor draft={draft} phase={formPhase} setPhase={changePhase} setDraft={applyDraft} tasks={s.tasks} onClose={closeForm} onSaveDraft={saveAsDraft} canSaveDraft={meaningfulDraft(draft,savedVersion)} onSave={()=>{if(saveTask()&&!savedVersion)setMessage('Задача создана.')}} editing={s.tasks.some(t=>t.id===draft.id)} onStart={()=>{if(savedVersion&&!savedVersion.done&&draftShelf.flush()){setDraft(null);start(savedVersion)}}} onToggleDone={()=>{update(p=>({...p,focus:p.focus?.id===draft.id?null:p.focus,tasks:p.tasks.map(t=>t.id===draft.id?{...t,done:!t.done}:t)}));closeForm()}} onDelete={()=>{if(window.confirm('Удалить задачу «'+(savedVersion?.title??draft.title)+'»?')){draftShelf.remove(draft.id);update(p=>({...p,focus:p.focus?.id===draft.id?null:p.focus,tasks:p.tasks.filter(t=>t.id!==draft.id)}));closeForm()}}}/>}
 {screen==='focus'&&s.focus&&focusTask&&<>
 <Header title={left===0?'Время вышло':s.focus.end===null?'На паузе':'В фокусе'} back={()=>go(tab)}/>
 <div className="focus-ring"><img className="orbit" src={art('96-2054-img.svg')} alt=""/>
 <svg aria-hidden="true" className="focus-arc" viewBox="0 0 296 296">
   <circle cx="148" cy="148" r="141" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" pathLength="1" strokeDasharray="1" strokeDashoffset={Math.min(1,left/s.focus.total)} transform="rotate(-90 148 148)"/>
   <circle cx="148" cy="7" r="6.5" fill="currentColor" transform={'rotate('+Math.max(0,1-left/s.focus.total)*360+' 148 148)'}/>
 </svg>
 {focusCheck?<FocusCheck visible remainingMs={left} character={s.character} face={<Mascot size={128} character={s.character}/>}/>:<Mascot size={128} character={s.character} mood={s.focus.end===null?'calm':'normal'}/>}<strong aria-live="off" className="timer">{formatTimer(left)}</strong></div>
 <span className="motion-sr" role="status">{left===0?'Время вышло. Задача ещё не завершена.':s.focus.end===null?'Таймер на паузе':'Таймер запущен'}</span>
 <div className="focus-title"><h1>{focusTask.title}</h1><p className="sub">{left===0?'Если нужно, добавь время. Задача ещё не завершена.':s.focus.end===null?'Время остановлено. Вернись, когда будешь готов.':focusTask.steps.find(x=>!x.done)?.label||'Сосредоточься на одном шаге.'}</p></div>
 {focusCheck&&<button className="btn soft focus-yes" onClick={acknowledgeFocus}>Успеваю</button>}
 <div className="focus-adjust" role="group" aria-label="Изменить время фокуса">{adjustments.map(n=>{
   const label=n>0?'+'+n:'−'+Math.abs(n);
   return <button type="button" key={n} aria-label={label+' мин'} disabled={!canAdjust(focusTask.minutes,s.focus!.total,left,n)} onClick={()=>bumpFocus(n)}>
     <b>{label}</b><small>мин</small>
   </button>
 })}</div>
 {focusTask.steps.length>0&&<div className="card settings focus-steps">{focusTask.steps.map((x,i)=><label className="step" key={i}><input type="checkbox" checked={x.done} onChange={()=>toggleSteps(focusTask,i)}/>{x.label}</label>)}</div>}
 <div className="bottom"><div className="two"><Btn variant="white" disabled={left===0} onClick={toggleFocus}>{s.focus.end===null?'Продолжить':'Пауза'}</Btn><Btn variant="white" onClick={()=>go(tab)}>Свернуть</Btn></div><Btn onClick={()=>complete(focusTask)}>Закончить</Btn></div>
 </>}
 {screen==='done'&&<><Header title="Выполнено" back={()=>go('today')}/><div className="done-center"><Mascot size={128} character={s.character} mood="happy"/><h1>Готово!</h1><h3>{doneTitle}</h3><p className="sub">Вот теперь можно и выдохнуть.</p></div><div className="bottom"><Btn onClick={()=>go('today')}>К плану дня</Btn></div></>}
 </main>
 {baseScreen&&s.focus&&focusTask&&<section className="miniplayer" aria-label="Свёрнутый фокус" inert={isNoticeOpen}>
  <button type="button" className="mini-summary" onClick={()=>setScreen('focus')} aria-label={'Открыть фокус: '+focusTask.title}><span className="mini-dot"/><span className="mini-copy"><b>{focusTask.title}</b><small>{formatTimer(left)}{left>0&&s.focus.end===null?' · На паузе':''}</small></span></button>
  <button type="button" className="mini-control mini-toggle" onClick={toggleFocus} disabled={left===0} aria-label={s.focus.end===null?'Продолжить фокус':'Поставить фокус на паузу'}><span aria-hidden className="mini-glyph">{s.focus.end===null?'\uE037':'\uE034'}</span></button>
  <button type="button" className="mini-control" onClick={()=>setScreen('focus')} aria-label="Развернуть фокус"><span aria-hidden className="mini-glyph">{'\uF1E1'}</span></button>
 </section>}
 <nav className="tabs" aria-label="Основная навигация" hidden={!baseScreen} inert={isNoticeOpen}><div>{(Object.keys(tabs) as Tab[]).map(t=><button key={t} aria-current={screen===t?'page':undefined} onClick={()=>{if(t==='today')setScheduleDay(day());go(t)}}><NavigationGlyph name={t}/>{tabs[t]}</button>)}</div><button className="fab" aria-label="Добавить задачу" onClick={()=>edit()}><Icon name="add" size={30}/></button></nav>
 {notice&&<div className="nudge-back" onClick={()=>setNotice(null)}><section ref={dialogRef} className="nudge" role="dialog" aria-modal="true" aria-label="Напоминание Кипи" onClick={e=>e.stopPropagation()}><button className="circle" aria-label="Закрыть напоминание" onClick={()=>setNotice(null)}><Icon name="close"/></button><Mascot size={90} character={notice.character} tone={notice.tone}/><small>{notice.task?'Напоминание':'Пример напоминания'}</small><h2>{notice.title}</h2><p>{notice.body}</p><Btn onClick={()=>{const task=s.tasks.find(t=>t.id===notice.task);setNotice(null);if(task){if(s.focus)setScreen('focus');else start(task)}}}>{notice.task?s.focus?s.focus.id===notice.task?'Открыть фокус':'Вернуться к текущему фокусу':'Начать':'Понятно'}</Btn>
 {notice.task&&s.focus?.id!==notice.task&&<Btn variant="tertiary" onClick={()=>{const task=notice.task;update(p=>({...p,tasks:p.tasks.map(t=>t.id===task?{...t,snooze:Date.now()+900000}:t)}));setNotice(null)}}>Напомнить через 15 минут</Btn>}</section></div>}
 </div>
}
createRoot(document.getElementById('root')!).render(<AuthGate mascot={<Mascot size={128} mood="happy"/>} render={(session,signOut,openLogin)=>{const scope=session?key+':user:'+session.user.id:key;return <App key={scope} scope={scope} email={session?.user.email} registrationName={session?.user.user_metadata?.display_name} signOut={signOut} openLogin={openLogin}/>}}/>);
if(import.meta.env.PROD&&'serviceWorker' in navigator&&location.protocol!=='file:')window.addEventListener('load',()=>{navigator.serviceWorker.register(import.meta.env.BASE_URL+'sw.js').catch(console.warn)});
