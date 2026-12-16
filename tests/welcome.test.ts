import {test} from 'node:test';
import assert from 'node:assert/strict';
import {firstReminderTime,firstReminderTask} from '../src/welcome.ts';
test('the first reminder defaults into the next day after a late setup',()=>{
 const now=+new Date(2026,11,16,23,58);
 const {date,time}=firstReminderTime(now);
 assert.equal(date,'2026-12-17');assert.equal(time,'00:03');
 const task=firstReminderTask('  Презентация ',date,time,now);
 assert.equal(task?.title,'Презентация');assert.equal(task?.lead,0);
 assert.equal(firstReminderTask('x','2026-12-16','23:57',now),null);
 assert.equal(firstReminderTask(' ',date,time,now),null);
});
