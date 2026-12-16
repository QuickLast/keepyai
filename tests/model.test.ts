import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,newTask,parse,remaining,formatTimer,quietAt,type Focus} from '../src/model.ts';
test('focus uses absolute deadline and preserves paused time',()=>{
 const f:Focus={id:'a',end:66000,left:60000,total:60000};
 assert.equal(remaining(f,60000),6000);assert.equal(remaining(f,99000),0);
 assert.equal(remaining({...f,end:null,left:6000},99000),6000);
 assert.equal(formatTimer(6001),'0:07');
});
test('quiet hours go over midnight',()=>{
 const s={...blank,quiet:true};
 for(const [h,want] of [[22,true],[1,true],[7,true],[8,false],[21,false]] as const)assert.equal(quietAt(s,+new Date(2027,0,1,h)),want);
});
test('backup validation refuses malformed data without mutating current state',()=>{
 const t={...newTask(),title:'Проверка',time:'09:45'};
 assert.deepEqual(parse(JSON.stringify({...blank,tasks:[t]})).tasks,[t]);
 for(const malformed of [{...blank,tasks:[t,t]},{...blank,tasks:[{...t,minutes:-1}]},{...blank,focus:{id:'missing',end:0,left:1,total:1}},{...blank,character:'unknown'}])assert.throws(()=>parse(JSON.stringify(malformed)));
 assert.deepEqual(blank.tasks,[]);
});
test('task icons are optional for old backups and preserved for new tasks',()=>{
 const old={...newTask(),title:'Презентация'};
 assert.equal(parse(JSON.stringify({...blank,tasks:[old]})).tasks[0].icon,undefined);
 assert.equal(parse(JSON.stringify({...blank,tasks:[{...old,icon:'presentation'}]})).tasks[0].icon,'presentation');
 assert.throws(()=>parse(JSON.stringify({...blank,tasks:[{...old,icon:'unknown'}]})));
});
