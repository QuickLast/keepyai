import {TaskColorPicker,TaskColorTrigger} from './task-color-picker';
import {taskAccent} from './task-color';
import type {CSSProperties} from 'react';
import {PriorityPicker} from './matrix';
import { useId, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import { day, id, minutesText } from './model';
import type { Task, TaskIcon } from './model';
import { TaskGlyph } from './task-icons';
import './task-editor.css';

type Phase=0|1|2;
type Props={draft:Task;phase:Phase;setPhase:(p:Phase)=>void;setDraft:(t:Task)=>void;tasks:Task[];onClose:()=>void;onSave:()=>void;onStart:()=>void;onToggleDone:()=>void;onDelete:()=>void;editing:boolean};

const icons:[TaskIcon,string][]=[['task','Дело'],['presentation','Презентация'],['mail','Почта'],['workout','Тренировка'],['read','Чтение'],['home','Дом']];
const dateFormatter=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long'});
const pad=(n:number)=>String(n).padStart(2,'0');
// iPadOS desktop mode reports a Mac UA but keeps its multi-touch hardware.
const usesNativeTime=()=>/iPhone|iPad|iPod/i.test(navigator.userAgent)||
 (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const modulo=(n:number,limit:number)=>(n%limit+limit)%limit;

function dateLabel(value:string){
 if(!value)return 'Без даты';
 const parsed=new Date(value+'T12:00:00');
 if(!Number.isFinite(+parsed))return value;
 return (value===day()?'Сегодня, ':'')+dateFormatter.format(parsed);
}

function TimeColumn({value,max,label,step,change}:{value:number;max:number;label:string;step:number;change:(n:number)=>void}){
 const [raw,setRaw]=useState<string|null>(null);
 const drag=useRef<{x:number;y:number}|null>(null);
 const clicked=useRef(false);
 const adjust=(by:number)=>{setRaw(null);change(modulo(value+by,max+1))};
 function key(e:KeyboardEvent<HTMLInputElement>){
  if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();adjust(e.key==='ArrowUp'?1:-1)}
  if(e.key==='Enter'||e.key==='Escape'){e.preventDefault();e.stopPropagation();e.currentTarget.blur()}
 }
 function pointerUp(e:PointerEvent<HTMLDivElement>){
  const first=drag.current;drag.current=null;
  if(!first||e.pointerType==='mouse')return;
  const delta=first.y-e.clientY;
  if(Math.abs(delta)>20&&Math.abs(delta)>Math.abs(first.x-e.clientX)){
   adjust(Math.sign(delta)*Math.max(1,Math.min(5,Math.round(Math.abs(delta)/36)))*step);
   clicked.current=true;
   window.setTimeout(()=>{clicked.current=false},400);
  }
 }
 return <div className="te-time-column" onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY}}} onPointerCancel={()=>{drag.current=null}} onPointerUp={pointerUp}>
  {[-2,-1,0,1,2].map(n=>n===0?<input key={n} role="spinbutton" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} inputMode="numeric" pattern="[0-9]*" maxLength={2} value={raw??pad(value)}
   onChange={e=>{const v=e.target.value.replace(/\D/g,'').slice(0,2);setRaw(v);if(v&&+v<=max)change(+v)}}
   onFocus={e=>e.currentTarget.select()} onBlur={()=>setRaw(null)} onKeyDown={key}/>
  :<button type="button" key={n} tabIndex={-1} aria-label={label+' '+pad(modulo(value+n*step,max+1))} onClick={()=>{if(!clicked.current)adjust(n*step)}}>{pad(modulo(value+n*step,max+1))}</button>)}
 </div>
}

export function TaskEditor({draft,phase,setPhase,setDraft,tasks,onClose,onSave,onStart,onToggleDone,onDelete,editing}:Props){
 const [open,setOpen]=useState<'icons'|'color'|'date'|'time'|'duration'|'lead'|'priority'|'step'|null>(null);
 const [step,setStep]=useState('');
 const uid=useId();
 const update=(patch:Partial<Task>)=>setDraft({...draft,...patch});
 const toggle=(v:NonNullable<typeof open>)=>setOpen(open===v?null:v);
 const go=(v:Phase)=>{setOpen(null);setPhase(v)};
 const stepDate=(n:number)=>{const a=new Date();a.setDate(a.getDate()+n);return day(a)};
 const options=[0,1,2,3].map(stepDate);
 const search=draft.title.trim().toLocaleLowerCase('ru-RU');
 const seen=new Set<string>();
 const recent=[...tasks].reverse().filter(t=>t.id!==draft.id).filter(t=>{const key=t.title.toLocaleLowerCase('ru-RU').trim();if(seen.has(key))return false;seen.add(key);return !search||key.includes(search)}).slice(0,4);
 const copy=(t:Task)=>{
  const {snooze:_discard,...rest}=t;
  setDraft({...rest,id:id(),done:false,steps:t.steps.map(x=>({...x,done:false}))});go(2);
 };
 const nativeTime=usesNativeTime();
 const [hours=0,mins=0]=draft.time.split(':').map(Number);
 const setTime=(h:number,m:number)=>update({time:pad(h)+':'+pad(m)});
 const planned=!!(draft.date&&draft.time);
 const valid=!!draft.title.trim()&&draft.minutes>=1&&draft.minutes<=720;
 const addStep=()=>{
  const label=step.trim();
  if(!label||draft.steps.length>=40)return;
  update({steps:[...draft.steps,{label,done:false}]});setStep('');
 };
 const next=()=>{if(!draft.title.trim())return;go(editing?2:1)};
 const closeIcon=!editing&&phase===0;
 const back=()=>{if(editing){if(phase===2)onClose();else go(2)}else if(phase===0)onClose();else go((phase-1) as Phase)};
 const action=phase===0?'Дальше':phase===1?'Дальше':editing?'Сохранить':'Создать задачу';
 const heading=phase===1?'Когда?':editing?'Редактировать задачу':'Новая задача';
 const reminder=(n:number|null)=>n===null?'Не напоминать':n===0?'В момент начала':'За '+minutesText(n);
 return <section className={'te te--'+phase} style={taskAccent(draft.color) as CSSProperties} aria-labelledby={uid} key={phase}>
  <header className="te-header">
   <button type="button" className="te-circle" aria-label={closeIcon?'Закрыть':'Назад'} onClick={back}>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d={closeIcon?'M6 6l12 12M18 6 6 18':'m14 5-7 7 7 7'}/></svg>
   </button>
   <h2 id={uid}>{heading}</h2><span aria-hidden="true"/>
  </header>
  {phase===0&&<>
   <form className="te-title" onSubmit={e=>{e.preventDefault();next()}}>
    <button className="te-glyph-btn" type="button" aria-label="Значок задачи" aria-expanded={open==='icons'} onClick={()=>toggle('icons')}><TaskGlyph name={draft.icon} size={24}/></button>
    <input aria-label="Название задачи" placeholder="Название задачи" maxLength={140} autoFocus value={draft.title} onChange={e=>update({title:e.target.value})} enterKeyHint="next"/>
    <TaskColorTrigger value={draft.color} expanded={open==='color'} toggle={()=>toggle('color')}/>
   </form>
   {open==='color'&&<TaskColorPicker current={draft.color} choose={color=>{update({color});setOpen(null)}} cancel={()=>setOpen(null)}/>}
   {open==='icons'&&<div className="te-icons" role="group" aria-label="Выбрать значок">{icons.map(([name,label])=><button type="button" key={name} onClick={()=>{update({icon:name});setOpen(null)}} aria-pressed={(draft.icon??'task')===name}><TaskGlyph name={name} size={22}/><span>{label}</span></button>)}</div>}
   {recent.length>0&&<div className="te-recent"><div className="te-card"><p>Недавние задачи</p>{recent.map(t=><button type="button" className="te-recent-row" key={t.id} style={taskAccent(t.color) as CSSProperties} onClick={()=>copy(t)}><TaskGlyph name={t.icon} size={19}/><span>{t.title}</span><b aria-hidden="true">›</b></button>)}</div><p className="te-copy-note">Откроется копия со всеми настройками.</p></div>}
  </>}
  {phase>0&&<button type="button" className="te-title te-summary" onClick={()=>go(0)} aria-label={'Название задачи: '+draft.title}><TaskGlyph name={draft.icon} size={23}/><span>{draft.title}</span></button>}
  {phase===1&&<>
   <div className="te-group"><h3>День</h3><div className="te-chip-scroll" role="group" aria-label="День">{options.map(d=><button type="button" key={d} aria-pressed={draft.date===d} onClick={()=>update({date:d})}>{dateLabel(d)}</button>)}<button type="button" aria-expanded={open==='date'} onClick={()=>toggle('date')}>Другой день</button><button type="button" aria-pressed={!draft.date} onClick={()=>update({date:'',time:''})}>Без даты</button></div>
   {open==='date'&&<label className="te-inline"><span>Дата</span><input type="date" value={draft.date} onChange={e=>update({date:e.target.value,...(e.target.value?{}:{time:''})})}/></label>}</div>
   <div className="te-group"><div className="te-label"><h3>Начало</h3>{!nativeTime&&<span>24 ч</span>}</div>
   {draft.date?(nativeTime?<><label className="te-inline te-native-time"><span>{draft.time?'Время':'Выбрать время'}</span><input type="time" aria-label="Начало" value={draft.time} step={60} onChange={e=>update({time:e.currentTarget.value})}/></label>
   <div className="te-utilities"><span>{draft.time?'':'Время не выбрано'}</span>{draft.time&&<button type="button" onClick={()=>update({time:''})}>Сбросить</button>}</div></>:<><div className="te-wheel" role="group" aria-label="Начало"><div className="te-selection" aria-hidden="true"/><TimeColumn value={hours} max={23} label="Часы" step={1} change={h=>setTime(h,mins)}/><b aria-hidden="true">:</b><TimeColumn value={mins} max={59} label="Минуты" step={5} change={m=>setTime(hours,m)}/></div>
   <div className="te-utilities"><span>{!draft.time?'Время не выбрано':''}</span><button type="button" aria-expanded={open==='time'} onClick={()=>toggle('time')}>Ввести время</button>{draft.time&&<button type="button" onClick={()=>update({time:''})}>Сбросить</button>}</div>
   {open==='time'&&<label className="te-inline"><span>Начало</span><input type="time" aria-label="Начало" value={draft.time} onChange={e=>update({time:e.target.value})}/></label>}</>):<p className="te-note">Без даты задача попадёт во входящие.</p>}</div>
   <div className="te-group"><div className="te-label"><h3>Длительность</h3><span>Обязательно</span></div>
    <div className="te-chip-scroll" role="group" aria-label="Длительность">{[15,30,45,60].map(n=><button type="button" key={n} aria-pressed={draft.minutes===n} onClick={()=>update({minutes:n})}>{minutesText(n)}</button>)}<button type="button" aria-expanded={open==='duration'} onClick={()=>toggle('duration')}>Своя</button></div>
    {open==='duration'&&<label className="te-inline"><span>Минуты</span><input type="number" aria-label="Длительность" min={1} max={720} step={1} inputMode="numeric" value={draft.minutes||''} onChange={e=>update({minutes:Math.min(720,Math.max(0,Math.floor(+e.target.value)))})}/></label>}
   </div>
  </>}
  {phase===2&&<>
   <div className="te-card te-review">
    {([['Дата',dateLabel(draft.date),'calendar'],['Начало',draft.time||'Без времени','clock'],['Длительность',minutesText(draft.minutes),'clock']] as const).map(([label,value,glyph])=><button type="button" key={label} className="te-review-row" aria-label={label+': '+value} onClick={()=>go(1)}><TeIcon name={glyph}/><span>{label}</span><small>{value}</small><b aria-hidden="true">›</b></button>)}
    <PriorityPicker value={draft.priority} expanded={open==='priority'} toggle={()=>toggle('priority')} choose={priority=>{update({priority});setOpen(null)}}/>
    <label className="te-review-row" title={planned?undefined:'Сначала выбери дату и время'}><TeIcon name="bell"/><span>Напомнить</span><select aria-label="Напомнить" value={planned?draft.lead??'off':'off'} disabled={!planned} onChange={e=>update({lead:e.target.value==='off'?null:+e.target.value})}>{[0,5,15,30,60].map(n=><option key={n} value={n}>{reminder(n)}</option>)}{draft.lead!==null&&![0,5,15,30,60].includes(draft.lead)&&<option value={draft.lead}>{reminder(draft.lead)}</option>}<option value="off">Не напоминать</option></select><b aria-hidden="true">›</b></label>{!planned&&<p className="te-notice-hint">Укажи время начала, чтобы включить напоминание.</p>}
   </div>
   <div className="te-group te-subtasks"><h3>Подзадачи</h3>
    {!!draft.steps.length&&<div className="te-card">{draft.steps.map((x,i)=><div className="te-step" key={i}><label><input type="checkbox" checked={x.done} onChange={()=>update({steps:draft.steps.map((a,j)=>j===i?{...a,done:!a.done}:a)})}/><span>{x.label}</span></label><button type="button" aria-label={'Удалить '+x.label} onClick={()=>update({steps:draft.steps.filter((_,j)=>i!==j)})}>×</button></div>)}</div>}
    {open==='step'?<form className="te-add" onSubmit={e=>{e.preventDefault();addStep()}}><input autoFocus aria-label="Новая подзадача" maxLength={140} value={step} onChange={e=>setStep(e.target.value)} placeholder="Новая подзадача" enterKeyHint="done"/><button type="submit" aria-label="Добавить подзадачу" disabled={!step.trim()||draft.steps.length>=40}><TeIcon name="plus"/></button></form>
    :<button className="te-add-trigger" type="button" onClick={()=>setOpen('step')} disabled={draft.steps.length>=40}><TeIcon name="plus"/>Добавить подзадачу</button>}
   </div>
  </>}
  <footer className="te-footer"><button type="button" className="te-primary" disabled={phase===0?!draft.title.trim():!valid} onClick={()=>phase===0?next():phase===1?go(2):onSave()}>{action}</button>
   {phase===2&&editing&&<div className="te-edit-actions">{!draft.done&&<button type="button" disabled={!valid} onClick={onStart}>Начать фокус</button>}<button type="button" onClick={onToggleDone}>{draft.done?'Вернуть в работу':'Отметить выполненной'}</button><button type="button" className="te-danger" onClick={onDelete}>Удалить</button></div>}
  </footer>
 </section>;
}

function TeIcon({name}:{name:'calendar'|'clock'|'bell'|'plus'}){
 return <svg className="te-icon" aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d={{calendar:'M4 5h16v15H4zM7 3v4m10-4v4M4 10h16M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1',clock:'M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',bell:'M18 9a6 6 0 1 0-12 0c0 5-2 6-2 7h16c0-1-2-2-2-7m-8 10a2 2 0 0 0 4 0M12 2V1',plus:'M12 4v16M4 12h16'}[name]}/></svg>
}
