import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {taskIconGroups,isTaskIcon} from '../src/task-icon-catalog.ts';
import {blank,newTask,parse} from '../src/model.ts';

test('task catalog has 40 unique choices; SVGs are local and every legacy key survives',()=>{
 const ids=taskIconGroups.flatMap(group=>group.icons.map(([id])=>id));
 assert.equal(ids.length,40);
 assert.equal(new Set(ids).size,ids.length);
 for(const id of ids){
  assert.ok(isTaskIcon(id));
  assert.ok(existsSync(new URL('../src/task-icon-svg/'+id+'.svg',import.meta.url)));
  const task={...newTask(),title:'Проверка',icon:id};
  assert.equal(parse(JSON.stringify({...blank,tasks:[task]})).tasks[0].icon,id);
 }
 for(const legacy of ['task','presentation','mail','workout','read','home'])assert.ok(isTaskIcon(legacy));
 assert.equal(isTaskIcon('constructor'),false);
});
