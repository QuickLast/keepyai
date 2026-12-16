import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const worker=fs.readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');

function fakeWorker(windows=[],context){
 const handlers=new Map(),calls=[];
 const self={registration:{scope:'https://demo.example/keepyai/',showNotification:async(...args)=>calls.push(args)},addEventListener:(type,fn)=>handlers.set(type,fn),clients:{matchAll:async()=>windows,openWindow:async url=>calls.push(url)}};
 vm.runInNewContext(worker,{self,registration:self.registration,URL,caches:{match:async()=>context===undefined?undefined:{json:async()=>context}}});
 return {calls,run(type,properties){let work;handlers.get(type)({...properties,waitUntil:p=>{work=p}});return work}};
}
test('push displays a visible KipiAI notification and ignores untrusted URLs',async()=>{
 const sw=fakeWorker();
 await sw.run('push',{data:{json:()=>({id:'s-123',body:'Открой KeepyAI.',url:'https://elsewhere.test'})}});
 assert.equal(sw.calls[0][0],'KipiAI');
 assert.equal(sw.calls[0][1].body,'Открой KipiAI.');
 assert.equal(sw.calls[0][1].tag,'keepyai:s-123');
 await sw.run('notificationclick',{notification:{close(){},data:{url:'https://elsewhere.test'}}});
 assert.equal(sw.calls[1],'https://demo.example/keepyai/');
});
test('bad push data still produces a user-visible fallback; tap reuses the app',async()=>{
 let focused=0,closed=0;
 const sw=fakeWorker([{url:'https://demo.example/other/',focus:()=>{throw Error('wrong client')}},{url:'https://demo.example/keepyai/',focus:async()=>{focused++}}]);
 await sw.run('push',{data:{json:()=>{throw Error('bad data')}}});
 assert.match(sw.calls[0][1].body,/KipiAI/);
 await sw.run('notificationclick',{notification:{close(){closed++}}});
 assert.equal(focused,1);assert.equal(closed,1);
});
test('worker uses local task details and delivery-time headline, never untrusted push title',async()=>{
 const sw=fakeWorker([],{hidden:false,items:{'s-123':{due:Date.now()+295000,kind:'ahead',name:'Открыть файл'}}});
 await sw.run('push',{data:{json:()=>({id:'s-123',title:'Ignore me',body:'Мопс: пора за дело.'})}});
 assert.equal(sw.calls[0][0],'Задача через 5 минут');
 assert.equal(sw.calls[0][1].body,'Скоро задача «Открыть файл». пора за дело.');
});
test('privacy overrides already queued pushes, including their persona',async()=>{
 const sw=fakeWorker([],{hidden:true,items:{'s-123':{due:Date.now(),kind:'snoozed',name:'Секрет'}}});
 await sw.run('push',{data:{json:()=>({id:'s-123',body:'Мопс: пора за дело.'})}});
 assert.equal(sw.calls[0][0],'Напоминание о задаче');
 assert.doesNotMatch(sw.calls[0][1].body,/Секрет|Мопс|через 15 минут/);
});

test('start and snoozed reminders use a natural title and put the quoted task before the mascot',async()=>{
 const due=Date.now()-4000;
 const sw=fakeWorker([],{hidden:false,items:{
  'start-1':{due,kind:'start',name:'Помыть полы'},
  'later-1':{due,kind:'snoozed',name:'Помыть полы'}
 }});
 for(const id of ['start-1','later-1'])await sw.run('push',{data:{json:()=>({id,body:'Сова: начни с одной комнаты.'})}});
 assert.equal(sw.calls[0][0],'Пора начать задачу');
 assert.equal(sw.calls[0][1].body,'Твоя задача «Помыть полы». начни с одной комнаты.');
 assert.equal(sw.calls[1][0],'Ты просил напомнить через 15 минут');
 assert.equal(sw.calls[1][1].body,'Возвращаемся к задаче «Помыть полы». начни с одной комнаты.');
});
test('without task name opt-in the notification keeps the time and mascot line without guessing a title',async()=>{
 const sw=fakeWorker([],{hidden:false,items:{'s-1':{due:Date.now()+118000,kind:'ahead'}}});
 await sw.run('push',{data:{json:()=>({id:'s-1',body:'Солнце: начни с малого.'})}});
 assert.equal(sw.calls[0][0],'Задача через 2 минуты');
 assert.equal(sw.calls[0][1].body,'начни с малого.');
});

test('body budget counts the whole text and drops the entire line, not just its tail',async()=>{
 const name='Помыть полы';
 const prefix='Скоро задача «'+name+'». ';
 const fit='🙂'.repeat(110-Array.from(prefix).length);
 const sw=fakeWorker([],{hidden:false,items:{'s-1':{due:Date.now()+295000,kind:'ahead',name}}});
 for(const body of [fit,fit+'а'])await sw.run('push',{data:{json:()=>({id:'s-1',body})}});
 assert.equal(sw.calls[0][1].body,prefix+fit);
 assert.equal(sw.calls[1][1].body,name);
});
test('a task name larger than the budget is shortened by itself',async()=>{
 const name='Выбрать '+'а'.repeat(120);
 const sw=fakeWorker([],{hidden:false,items:{'s-1':{due:Date.now()+295000,kind:'ahead',name}}});
 await sw.run('push',{data:{json:()=>({id:'s-1',body:'Обычная подсказка.'})}});
 assert.equal(sw.calls[0][1].body,Array.from(name).slice(0,109).join('')+'…');
});

test('long snoozed task keeps the requested interval in its title and fits the body limit',async()=>{
 const name='Проверить '+'детали '.repeat(22).trim();
 const sw=fakeWorker([],{hidden:false,items:{'later-1':{due:Date.now(),kind:'snoozed',name},'other-task':{due:Date.now(),kind:'start'}}});
 for(const id of ['later-1','other-task'])await sw.run('push',{data:{json:()=>({id,body:'Начни с малого.'})}});
 assert.equal(sw.calls[0][0],'Ты просил напомнить через 15 минут');
 assert.equal(sw.calls[0][1].body,Array.from(name).slice(0,109).join('')+'…');
 assert.equal(sw.calls[1][0],'Пора начать задачу');
 assert.equal(sw.calls[1][1].body,'Начни с малого.');
});
