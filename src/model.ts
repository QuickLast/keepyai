import {taskColorValid} from './task-color.ts';
export type Tone='gentle'|'direct'|'strict';
export type Character='sun'|'owl'|'pug';
export type TaskIcon='task'|'presentation'|'mail'|'workout'|'read'|'home';
export const priorityIds=['now','plan','delegate','later'] as const;
export type Priority=typeof priorityIds[number];
export type Task={id:string;priority?:Priority;color?:string;icon?:TaskIcon;title:string;date:string;time:string;minutes:number;lead:number|null;steps:{label:string;done:boolean}[];done:boolean;snooze?:number};
export type Focus={id:string;end:number|null;left:number;total:number;warned?:boolean;expired?:boolean};
export type Notice={id:string;task:string;at:number;title:string;body:string;character:Character;tone?:Tone};
export type State={version:1;tasks:Task[];focus:Focus|null;name:string;tone:Tone;character:Character;quiet:boolean;quietStart:string;quietEnd:string;privacy:boolean;notifications:boolean;seen:string[];recent:string[];history:Notice[]};
export const key='keepi-ai.v1';
export const blank:State={version:1,tasks:[],focus:null,name:'Гость',tone:'gentle',character:'sun',quiet:false,quietStart:'22:00',quietEnd:'08:00',privacy:false,notifications:true,seen:[],recent:[],history:[]};
export const clock=(d=new Date())=>[d.getHours(),d.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
export const day=(d=new Date())=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
export const minutesText=(num:number)=>num<60?num+' мин':Math.floor(num/60)+' ч'+(num%60?' '+num%60+' мин':'');
export const id=()=>crypto.randomUUID?.()??Math.random().toString(36).slice(2)+Date.now();
export const remaining=(f:Focus,now:number)=>Math.max(0,f.end===null?f.left:f.end-now);
export const formatTimer=(ms:number)=>{const s=Math.ceil(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
export const quietAt=(s:State,at:number)=>{if(!s.quiet||s.quietStart===s.quietEnd)return false;const t=clock(new Date(at));return s.quietStart<s.quietEnd?t>=s.quietStart&&t<s.quietEnd:t>=s.quietStart||t<s.quietEnd};
export const newTask=(date=day()):Task=>({id:id(),title:'',date,time:'',minutes:25,lead:0,steps:[],done:false});
const num=(n:unknown):n is number=>typeof n==='number'&&Number.isFinite(n);
const str=(n:unknown):n is string=>typeof n==='string';
const obj=(n:unknown):n is Record<string,any>=>typeof n==='object'&&n!==null&&!Array.isArray(n);
const bool=(n:unknown)=>typeof n==='boolean';
const time=(n:unknown)=>str(n)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(n);
const character=(n:unknown)=>['sun','owl','pug'].includes(String(n));
export function parse(raw:string):State {
 const s:unknown=JSON.parse(raw);
 if(!obj(s)||s.version!==1||!Array.isArray(s.tasks)||s.tasks.length>10000||!str(s.name)||s.name.length>80||!['gentle','direct','strict'].includes(s.tone)||!character(s.character)||!bool(s.quiet)||!bool(s.privacy)||!bool(s.notifications)||!time(s.quietStart)||!time(s.quietEnd)||!Array.isArray(s.seen)||!s.seen.every(str)||!Array.isArray(s.recent)||!s.recent.every(str)||!Array.isArray(s.history)||!s.history.every((n:unknown)=>obj(n)&&str(n.id)&&str(n.task)&&num(n.at)&&str(n.title)&&str(n.body)&&character(n.character)&&(n.tone===undefined||['gentle','direct','strict'].includes(n.tone))))throw Error('Неверный формат копии');
 const ids=new Set<string>();
 for(const t of s.tasks){if(!obj(t)||!str(t.id)||!t.id||ids.has(t.id)||(t.priority!==undefined&&!priorityIds.includes(t.priority))||(t.color!==undefined&&!taskColorValid(t.color))||!(t.icon===undefined||['task','presentation','mail','workout','read','home'].includes(t.icon))||!str(t.title)||!t.title.trim()||t.title.length>140||!str(t.date)||!(t.date===''||/^\d{4}-\d{2}-\d{2}$/.test(t.date)&&Number.isFinite(+new Date(t.date+'T00:00:00')))||!(t.time===''||time(t.time))||!Number.isInteger(t.minutes)||t.minutes<1||t.minutes>720||!(t.lead===null||Number.isInteger(t.lead)&&t.lead>=0&&t.lead<=1440)||!bool(t.done)||!Array.isArray(t.steps)||t.steps.length>40||!t.steps.every((x:unknown)=>obj(x)&&str(x.label)&&x.label.length<=140&&bool(x.done))||!(t.snooze===undefined||num(t.snooze)))throw Error('В копии есть некорректная задача');ids.add(t.id)}
 const f=s.focus;
 if(f!==null&&(!obj(f)||!ids.has(f.id)||s.tasks.find((t:Task)=>t.id===f.id)?.done||!(f.end===null||num(f.end))||!num(f.left)||!num(f.total)||f.left<0||f.total<=0||f.left>f.total))throw Error('В копии есть некорректный таймер');
 const state=s as State;
 return {...state,history:state.history.map(n=>n.id.startsWith('private.')?
  {...n,title:n.title==='KeepyAI'?'KipiAI':n.title,body:n.body.replace(/\bKeepyAI\b/g,'KipiAI')}:n)};
}
