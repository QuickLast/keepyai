import {quietAt,type State} from './model.ts';
import {buildNudge} from './nudges.ts';

export type PushReminder={id:string;at:string;body:string};
export const taskStartMarker=(taskId:string,due:number,snooze?:number)=>'start:'+taskId+':'+due+':'+(snooze??0);

function stableNumber(str:string){
 let hash=0;for(let i=0;i<str.length;i++)hash=(Math.imul(31,hash)+str.charCodeAt(i))|0;
 return hash>>>0;
}
export const systemPushId=(marker:string)=>'s-'+stableNumber(marker).toString(36)+'-'+stableNumber(marker.split('').reverse().join('')).toString(36);
export function scheduledPushes(s:State,now:number):PushReminder[]{
 if(!s.notifications)return [];
 const seen=new Set(s.seen);
 const result:PushReminder[]=[];
 for(const task of s.tasks){
  if(task.done||!task.date||!task.time||task.lead===null||task.id===s.focus?.id)continue;
  const due=+new Date(task.date+'T'+task.time);
  if(!Number.isFinite(due))continue;
  const at=task.snooze??due-task.lead*60000;
  if(at<now-60_000||at>now+7*86400000||quietAt(s,at))continue;
  const marker=taskStartMarker(task.id,due,task.snooze);
  if(seen.has(marker))continue;
  const n=buildNudge({event:'start',character:s.character,tone:s.tone,title:'',privacy:s.privacy?'hidden':'full',seed:stableNumber(marker)});
  // No task titles, subtasks, dates other than delivery time, or personal data in push text.
  result.push({id:systemPushId(marker),at:new Date(at).toISOString(),body:n.body});
 }
 return result.sort((a,b)=>a.at.localeCompare(b.at)||a.id.localeCompare(b.id)).slice(0,20);
}
