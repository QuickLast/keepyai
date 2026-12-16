import {blank,day,parse,type Task} from './model.ts';
export type TaskDraft={task:Task;day:string;edited:number;phase:0|1|2};
export const taskDraftKey=(scope:string)=>scope+':drafts-v1';
export const visibleDrafts=(entries:TaskDraft[],today=day())=>entries.filter(entry=>entry.day===today);
export function meaningfulDraft(draft:Task,saved?:Task){
 if(!saved)return draft.title.trim().length>0;
 const fields=(t:Task)=>[t.title,t.icon,t.color,t.priority,t.date,t.time,t.minutes,t.lead,t.steps.map(s=>[s.label,s.done])];
 return JSON.stringify(fields(draft))!==JSON.stringify(fields(saved));
}
export function stashDraft(entries:TaskDraft[],next:TaskDraft,today=day()){
 return next.day!==today?visibleDrafts(entries,today):[next,...visibleDrafts(entries,today).filter(entry=>entry.task.id!==next.task.id)];
}
export function readTaskDrafts(raw:string|null,today=day()):TaskDraft[] {
 if(!raw)return [];
 let data:unknown;
 try{data=JSON.parse(raw)}catch{return []}
 if(!Array.isArray(data))return [];
 const entries=new Map<string,TaskDraft>();
 for(const record of data){
  if(!record||record.day!==today||!Number.isFinite(record.edited)||!([0,1,2].includes(record.phase))||!record.task)continue;
  const {title,minutes}=record.task;
  if(typeof title!=='string'||title.length>140||!Number.isInteger(minutes)||minutes<0||minutes>720)continue;
  try{
   // Drafts can be partially filled. Validate every stored field except the
   // two known unfinished states using the same validator as a saved task.
   const checked=parse(JSON.stringify({...blank,tasks:[{...record.task,title:title.trim()||'Черновик',minutes:Math.max(minutes,1)}]})).tasks[0];
   const older=entries.get(checked.id);
   if(!older||older.edited<record.edited)entries.set(checked.id,{task:{...checked,title,minutes},day:today,edited:record.edited,phase:record.phase});
  }catch{continue}
 }
 return [...entries.values()].sort((a,b)=>b.edited-a.edited);
}
