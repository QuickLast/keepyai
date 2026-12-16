import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,newTask,parse} from '../src/model.ts';
import {taskAccent,taskColorHasLowContrast,taskColorValid} from '../src/task-color.ts';
test('validates sRGB hex, contrast and backs up color without changing old tasks',()=>{
 const task={...newTask(),title:'Презентация',icon:'presentation' as const};
 const restore=(color?:unknown)=>parse(JSON.stringify({...blank,tasks:[{...task,color}]})).tasks[0];
 assert.deepEqual(restore(),task);assert.equal(restore('#7847BA').color,'#7847BA');
 for(const bad of ['fff','white','#1234','#aaa; color:red',[],null]){assert.equal(taskColorValid(bad),false);assert.throws(()=>restore(bad))}
 assert.equal(taskColorHasLowContrast('#FFFFFF'),true);assert.equal(taskColorHasLowContrast('#7847BA'),false);
 assert.deepEqual(taskAccent('#7847BA'),{'--task-accent':'#7847BA','--task-cta-text':'#FFFFFF'});
});
