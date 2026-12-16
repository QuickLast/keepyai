import {useEffect,useRef,useState} from 'react';
import {day,type Task} from './model';
import {meaningfulDraft,readTaskDrafts,stashDraft,taskDraftKey,visibleDrafts,type TaskDraft} from './task-drafts-model';
type Pending={entry:TaskDraft;keep:boolean};
const delay=350;

export function useTaskDrafts(scope:string,today:string){
 const key=taskDraftKey(scope);
 const read=()=>{try{return readTaskDrafts(localStorage.getItem(key))}catch{return []}};
 const [entries,setEntries]=useState(read);
 const pending=useRef<Pending|null>(null),timer=useRef<number|undefined>(undefined);
 const clear=()=>{window.clearTimeout(timer.current);timer.current=undefined};
 const persist=(next:TaskDraft[],notify=true)=>{
  try{localStorage.setItem(key,JSON.stringify(next));if(notify)setEntries(next);return true}catch{return false}
 };
 const flush=(notify=true)=>{
  clear();
  const next=pending.current;
  if(!next)return true;
  const fresh=read();
  if(next.entry.day!==day()){pending.current=null;return persist(fresh,notify)}
  const ok=persist(next.keep?stashDraft(fresh,next.entry):fresh.filter(e=>e.task.id!==next.entry.task.id),notify);
  if(ok)pending.current=null;
  return ok;
 };
 const queue=(task:Task,saved:Task|undefined,phase:TaskDraft['phase'],immediate=false)=>{
  clear();
  pending.current={entry:{task,phase,edited:Date.now(),day:day()},keep:meaningfulDraft(task,saved)};
  if(immediate)return flush();
  timer.current=window.setTimeout(()=>flush(),delay);
  return true;
 };
 const remove=(id:string)=>{
  if(pending.current?.entry.task.id===id){pending.current=null;clear()}
  return persist(read().filter(entry=>entry.task.id!==id));
 };
 useEffect(()=>{
  const onExit=()=>{flush(false)};
  const onHide=()=>{if(document.visibilityState==='hidden')flush(false);else setEntries(read())};
  const onStorage=(e:StorageEvent)=>{if(e.key===key)setEntries(read())};
  window.addEventListener('pagehide',onExit);window.addEventListener('beforeunload',onExit);window.addEventListener('storage',onStorage);
  document.addEventListener('visibilitychange',onHide);
  return ()=>{
   window.removeEventListener('pagehide',onExit);window.removeEventListener('beforeunload',onExit);window.removeEventListener('storage',onStorage);
   document.removeEventListener('visibilitychange',onHide);flush(false);
  };
 },[key]);
 useEffect(()=>{const fresh=read();persist(fresh)},[today,key]);
 return {entries:visibleDrafts(entries,today),queue,remove,flush};
}
