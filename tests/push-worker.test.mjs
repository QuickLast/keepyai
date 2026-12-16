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
test('push displays a visible KeepyAI notification and ignores untrusted URLs',async()=>{
 const sw=fakeWorker();
 await sw.run('push',{data:{json:()=>({id:'s-123',body:'Открой KeepyAI.',url:'https://elsewhere.test'})}});
 assert.equal(sw.calls[0][0],'KeepyAI');
 assert.equal(sw.calls[0][1].body,'Открой KeepyAI.');
 assert.equal(sw.calls[0][1].tag,'keepyai:s-123');
 await sw.run('notificationclick',{notification:{close(){},data:{url:'https://elsewhere.test'}}});
 assert.equal(sw.calls[1],'https://demo.example/keepyai/');
});
test('bad push data still produces a user-visible fallback; tap reuses the app',async()=>{
 let focused=0,closed=0;
 const sw=fakeWorker([{url:'https://demo.example/other/',focus:()=>{throw Error('wrong client')}},{url:'https://demo.example/keepyai/',focus:async()=>{focused++}}]);
 await sw.run('push',{data:{json:()=>{throw Error('bad data')}}});
 assert.match(sw.calls[0][1].body,/KeepyAI/);
 await sw.run('notificationclick',{notification:{close(){closed++}}});
 assert.equal(focused,1);assert.equal(closed,1);
});
test('worker uses local task details and delivery-time headline, never untrusted push title',async()=>{
 const sw=fakeWorker([],{hidden:false,items:{'s-123':{due:Date.now()+295000,kind:'ahead',name:'Открыть файл'}}});
 await sw.run('push',{data:{json:()=>({id:'s-123',title:'Ignore me',body:'Мопс: пора за дело.'})}});
 assert.equal(sw.calls[0][0],'Задача через 5 минут');
 assert.equal(sw.calls[0][1].body,'Открыть файл · Мопс: пора за дело.');
});
test('privacy overrides already queued pushes, including their persona',async()=>{
 const sw=fakeWorker([],{hidden:true,items:{'s-123':{due:Date.now(),kind:'start',name:'Секрет'}}});
 await sw.run('push',{data:{json:()=>({id:'s-123',body:'Мопс: пора за дело.'})}});
 assert.equal(sw.calls[0][0],'Напоминание о задаче');
 assert.doesNotMatch(sw.calls[0][1].body,/Секрет|Мопс/);
});
