import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newTask} from '../src/model.ts';
import {meaningfulDraft,readTaskDrafts,stashDraft,taskDraftKey,visibleDrafts,type TaskDraft} from '../src/task-drafts-model.ts';
test('drafts stay scoped, keep incomplete fields, replace by id and expire on local day',()=>{
 const today='2026-12-17',yesterday='2026-12-16';
 const task={...newTask(today),title:'Заполнить',minutes:0};
 const entry:TaskDraft={task,phase:2,day:today,edited:100};
 assert.notEqual(taskDraftKey('guest'),taskDraftKey('account:guest'));
 assert.equal(meaningfulDraft(newTask(today)),false);
 assert.equal(meaningfulDraft({...task,done:true},task),false);
 assert.equal(meaningfulDraft({...task,title:''},task),true);
 assert.equal(meaningfulDraft(task),true);
 const newer={...entry,edited:200,task:{...task,title:'Уточнить'}};
 assert.deepEqual(stashDraft([entry],newer,today),[newer]);
 assert.deepEqual(visibleDrafts([entry],yesterday),[]);
 assert.deepEqual(readTaskDrafts(JSON.stringify([{...entry,day:yesterday},entry,newer]),today),[newer]);
 assert.deepEqual(readTaskDrafts(JSON.stringify([{phase:2,day:today,edited:1,task:{...task,color:'"><script>'}}]),today),[]);
});
