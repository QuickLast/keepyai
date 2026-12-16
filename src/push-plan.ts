import {quietAt,type State} from './model.ts';
import {buildNudge} from './nudges.ts';

export type PushReminder={id:string;at:string;body:string};
export type PushContext={hidden:boolean;items:Record<string,{due:number;kind:'start'|'ahead'|'snoozed';name?:string}>};
const who={sun:'Солнце',owl:'Сова',pug:'Мопс'} as const;
export const systemPushBody=(s:State,body:string)=>s.privacy?'Открой KeepyAI, чтобы посмотреть задачу.':who[s.character]+': '+body;
export const taskStartMarker=(taskId:string,due:number,snooze?:number)=>'start:'+taskId+':'+due+':'+(snooze??0);

function stableNumber(str:string){
 let hash=0;for(let i=0;i<str.length;i++)hash=(Math.imul(31,hash)+str.charCodeAt(i))|0;
 return hash>>>0;
}
export const systemPushId=(marker:string)=>'s-'+stableNumber(marker).toString(36)+'-'+stableNumber(marker.split('').reverse().join('')).toString(36);
export function planSystemPushes(s:State,now:number,showNames=false):{reminders:PushReminder[];context:PushContext}{
 const context:PushContext={hidden:s.privacy,items:{}};
 if(!s.notifications)return {reminders:[],context};
 const seen=new Set(s.seen);
 const result:Array<{reminder:PushReminder;item:PushContext['items'][string]}>=[];
 for(const task of s.tasks){
  if(task.done||!task.date||!task.time||task.lead===null||task.id===s.focus?.id)continue;
  const due=+new Date(task.date+'T'+task.time);
  if(!Number.isFinite(due))continue;
  const at=task.snooze??due-task.lead*60000;
  if(at<now-60_000||at>now+7*86400000||quietAt(s,at))continue;
  const marker=taskStartMarker(task.id,due,task.snooze);
  if(seen.has(marker))continue;
  const n=buildNudge({event:'start',character:s.character,tone:s.tone,title:'',privacy:s.privacy?'hidden':'full',seed:stableNumber(marker)});
  const reminder={id:systemPushId(marker),at:new Date(at).toISOString(),body:systemPushBody(s,n.body)};
  const kind=task.snooze!==undefined?'snoozed':at<due?'ahead':'start';
  const trimmed=task.title.replace(/[\s\u0000-\u001f\u007f]+/g,' ').trim();
  const chars=Array.from(trimmed);
  const name=chars.length>50?chars.slice(0,49).join('')+'…':trimmed;
  result.push({reminder,item:{due,kind,...(name&&showNames&&!s.privacy?{name}:{})}});
 }
 const selected=result.sort((a,b)=>a.reminder.at.localeCompare(b.reminder.at)||a.reminder.id.localeCompare(b.reminder.id)).slice(0,20);
 for(const {reminder,item} of selected)context.items[reminder.id]=item;
 return {reminders:selected.map(x=>x.reminder),context};
}
export function scheduledPushes(s:State,now:number):PushReminder[]{return planSystemPushes(s,now).reminders}
