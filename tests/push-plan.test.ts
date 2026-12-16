import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,newTask,day,clock} from '../src/model.ts';
import {planSystemPushes,scheduledPushes,taskStartMarker} from '../src/push-plan.ts';

const now=+new Date(2026,11,16,14,0);
const at=now+60_000*30;
const task={...newTask(),id:'one',title:'Private task title',date:day(new Date(at)),time:clock(new Date(at))};
const plan={...blank,tasks:[task]};
test('push plan contains stable opaque identity and start time but no task details',()=>{
 const first=scheduledPushes(plan,now);
 assert.equal(first.length,1);
 assert.equal(first[0].at,new Date(at).toISOString());
 assert.notEqual(first[0].body,'');
 assert.ok(!JSON.stringify(first).includes(task.title));
 assert.deepEqual(scheduledPushes(plan,now+500),first);
 assert.equal(scheduledPushes({...plan,character:'pug'},now)[0].id,first[0].id);
 assert.notEqual(scheduledPushes({...plan,character:'pug'},now)[0].body,first[0].body);
 assert.notEqual(scheduledPushes({...plan,privacy:true},now)[0].body,first[0].body);
});
test('opt out, quiet time, done, missing time, active focus and delivered markers are not scheduled',()=>{
 assert.deepEqual(scheduledPushes({...plan,notifications:false},now),[]);
 assert.deepEqual(scheduledPushes({...plan,quiet:true,quietStart:'14:05',quietEnd:'15:00'},now),[]);
 assert.deepEqual(scheduledPushes({...plan,tasks:[{...task,done:true}]},now),[]);
 assert.deepEqual(scheduledPushes({...plan,tasks:[{...task,time:''}]},now),[]);
 assert.deepEqual(scheduledPushes({...plan,focus:{id:'one',end:at,left:1000,total:1000}},now),[]);
 assert.deepEqual(scheduledPushes({...plan,seen:[taskStartMarker(task.id,at)]},now),[]);
});
test('lead and snooze time are mutually exclusive; old/too-distant work is not queued',()=>{
 const lead={...task,lead:5};
 assert.equal(scheduledPushes({...plan,tasks:[lead]},now)[0].at,new Date(at-300000).toISOString());
 const snooze={...lead,snooze:at+900000};
 assert.equal(scheduledPushes({...plan,tasks:[snooze]},now)[0].at,new Date(at+900000).toISOString());
 assert.notEqual(scheduledPushes({...plan,tasks:[snooze]},now)[0].id,scheduledPushes(plan,now)[0].id);
 assert.deepEqual(scheduledPushes(plan,at+61_000),[]);
 assert.deepEqual(scheduledPushes({...plan,tasks:[{...task,date:day(new Date(now+8*86400000))}]},now),[]);
});
test('only the nearest twenty notices are queued',()=>{
 const tasks=Array.from({length:29},(_,i)=>({...task,id:'row'+i,snooze:at+i*60000})).reverse();
 const items=scheduledPushes({...plan,tasks},now);
 assert.equal(items.length,20);
 assert.equal(items.at(-1)?.at,new Date(at+19*60000).toISOString());
});
test('persona changes the copy without a name prefix; task title stays on this device and is opt-in',()=>{
 const custom={...plan,character:'pug' as const,tasks:[{...task,lead:5}]};
 const sample=planSystemPushes(custom,now,true);
 const row=sample.reminders[0];
 assert.doesNotMatch(row.body,/^(Мопс|Сова|Солнце):/u);
 assert.ok(!JSON.stringify(sample.reminders).includes(task.title));
 assert.deepEqual(sample.context.items[row.id],{due:at,kind:'ahead',name:task.title});
 assert.equal(planSystemPushes(custom,now).context.items[row.id].name,undefined);
 const hidden=planSystemPushes({...custom,privacy:true},now,true);
 assert.doesNotMatch(JSON.stringify(hidden),/Мопс|Private task title/);
 assert.equal(hidden.context.hidden,true);
});

test('full task title stays local so the worker can retain only the title when copy is long',()=>{
 const title='Проверить правки в презентации, отправить клиенту и отметить готовность в таблице';
 const sample=planSystemPushes({...plan,tasks:[{...task,title}]},now,true);
 assert.equal(sample.context.items[sample.reminders[0].id].name,title);
 assert.ok(!JSON.stringify(sample.reminders).includes(title));
});

test('snooze context belongs only to its task marker and uses the selected persona',()=>{
 const snoozed={...task,snooze:now+900000};
 const separate={...task,id:'two',title:'Another private task'};
 const prepared={...plan,tasks:[snoozed,separate]};
 const owl=planSystemPushes({...prepared,character:'owl'},now,true);
 const pug=planSystemPushes({...prepared,character:'pug'},now,true);
 const [one,two]=owl.reminders;
 assert.equal(owl.context.items[one.id].kind,'snoozed');
 assert.equal(owl.context.items[two.id].kind,'start');
 assert.equal(pug.reminders[0].id,one.id);
 assert.notEqual(pug.reminders[0].body,one.body);
 assert.ok(!JSON.stringify(pug.reminders).includes(task.title));
 assert.ok(!JSON.stringify(pug.reminders).includes(separate.title));
 const next=planSystemPushes({...prepared,seen:[taskStartMarker(task.id,at,snoozed.snooze)]},now,true);
 assert.deepEqual(next.reminders.map(x=>x.id),[two.id]);
 assert.equal(next.context.items[one.id],undefined);
});
