import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,newTask,parse,remaining,type State} from '../src/model.ts';
import {adjustTime,checkAt} from '../src/focus-time.ts';

const fixture=(minutes:number,paused=false):State=>{
  const task={...newTask(),title:'Утренняя прогулка',minutes};
  return {...blank,tasks:[task],focus:{id:task.id,total:minutes*60000,left:minutes*60000,end:paused?null:minutes*60000}};
};

test('focus adjust preserves elapsed time and persists through backup',()=>{
  let state=fixture(15);
  for (const n of [-5,-1,1,5] as const) {
    const next=adjustTime(state,n,4500);
    assert.equal(next.tasks[0].minutes,state.tasks[0].minutes+n);
    assert.equal(remaining(next.focus!,4500),remaining(state.focus!,4500)+n*60000);
    assert.equal(next.focus!.total,next.tasks[0].minutes*60000);
    state=parse(JSON.stringify(next));
  }
  assert.equal(state.tasks[0].minutes,15);
});
test('focus prevents invalid and partial adjustments, including expired and paused',()=>{
  const short=fixture(5),max=fixture(720),paused=fixture(6,true);
  assert.equal(adjustTime(short,-5,1),short);
  assert.equal(adjustTime(short,-1,4*60000),short);
  assert.equal(adjustTime(max,1,1),max);
  const added=adjustTime(short,1,700000);
  assert.equal(added.focus!.end,760000);
  const cut=adjustTime(paused,-5,7200000);
  assert.equal(cut.focus!.end,null);
  assert.equal(cut.focus!.left,60000);
});
test('short session check-ins wait until 30 or 60 seconds remain',()=>{
  assert.deepEqual([1,2,3,4,5,6,25].map(n=>checkAt(n*60000)),[30000,30000,60000,60000,60000,300000,300000]);
  const soon=adjustTime(fixture(5),1,260000);
  assert.equal(soon.focus!.warned,true);
  assert.equal(adjustTime(soon,5,260000).focus!.warned,false);
});
