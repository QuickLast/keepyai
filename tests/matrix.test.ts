import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,newTask,parse,priorityIds} from '../src/model.ts';
test('priority survives backup round trips and is optional on old tasks',()=>{
 const task={...newTask(),title:'Пример'};
 const restore=(priority?:unknown)=>parse(JSON.stringify({...blank,tasks:[{...task,priority}]})).tasks[0];
 assert.deepEqual(restore(),task);
 for(const id of priorityIds) assert.equal(restore(id).priority,id);
 for(const invalid of ['other',true,1,null,[]]) assert.throws(()=>restore(invalid));
});
