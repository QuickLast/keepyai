import {buildNudge as b} from '../src/nudges.ts'
import assert from 'node:assert/strict'
const rows=new Set, ids=new Set
let tests=0
for (const character of ['sun','owl','pug']) for(const tone of ['gentle','direct','strict']) for(const [event,step,count] of [['start','',5],['overdue','',4],['return','',3],['firstStep','Открыть файл',4],['firstStep','',2],['finish','',3]]) {
 const recentIds=[], c={character,tone,event,step,privacy:'full',title:'Презентация',recentIds}
 for(let i=0;i<count;i++) {
   let v=b({...c,seed:0});assert(!rows.has(v.body));assert(!ids.has(v.id));rows.add(v.body);ids.add(v.id);recentIds.push(v.id);assert.equal(v.title,c.title); if(step)assert(v.body.includes(step)); tests++
 }
 assert.equal(b({...c,seed:1}).id,recentIds[0]);tests++
 for (const privacy of [undefined,'hidden','name','unknown']) { const v=b({...c,privacy,step:'СЕКРЕТ',title:'СЕКРЕТ'});assert(!JSON.stringify(v).includes('СЕКРЕТ'));tests++ }
 const f=b({...c,seed:NaN,title:'😀'.repeat(100),step:'😀'.repeat(100)});assert(Array.from(f.title).length<=48);assert(Array.from(f.body).length<=130);tests++
}
console.log({unique:rows.size, tests, longest:[...rows].sort((a,b)=>b.length-a.length)[0]})
