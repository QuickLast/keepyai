import {useState} from 'react';
import {priorityIds,type Task,type Priority} from './model';
import './matrix.css';

const names={
 now:['Сделать','Важно и срочно'],
 plan:['Запланировать','Важно, не срочно'],
 delegate:['Поручить','Срочно, не важно'],
 later:['Отложить','Не важно, не срочно']
};
function MatrixIcon(){
 return <span aria-hidden="true" className="mx-icon">{priorityIds.map(id=><i key={id} data-quadrant={id}/>)}</span>
}
export function MatrixLink({tasks,open}:{tasks:Task[];open:()=>void}){
 return <button className="card row mx-link" onClick={open}><MatrixIcon/><span className="row-label">Матрица приоритетов</span><small>{tasks.filter(t=>!t.done&&t.priority).length}</small><span aria-hidden="true">›</span></button>
}
function Caption({id}:{id:Priority}){
 return <span className="mx-heading"><strong>{names[id][0]}</strong><small>{names[id][1]}</small></span>
}
export function PriorityPicker({value,expanded,toggle,choose}:{value?:Priority;expanded:boolean;toggle:()=>void;choose:(id?:Priority)=>void}){
 return <>
  <button type="button" className="te-review-row mx-toggle" aria-expanded={expanded} onClick={toggle}><MatrixIcon/><span>Приоритет</span><small>{value?names[value][0]:'Не выбран'}</small><b aria-hidden="true">›</b></button>
  {expanded&&<div className="mx-grid mx-picker" role="group" aria-label="Выбрать приоритет">
   {priorityIds.map(id=><button type="button" key={id} data-quadrant={id} aria-pressed={value===id} onClick={()=>choose(id)}><Caption id={id}/></button>)}
   <button type="button" className="mx-clear" aria-pressed={!value} onClick={()=>choose()}>Без приоритета</button>
  </div>}
 </>
}
export function Matrix({tasks,edit,completeTask}:{tasks:Task[];edit:(t:Task)=>void;completeTask:(t:Task)=>void}){
 // Keep just-completed rows visible until the user leaves, so a second tap undoes the check.
 const [initiallyDone]=useState(()=>new Set(tasks.filter(t=>t.done).map(t=>t.id)));
 const active=tasks.filter(t=>!t.done||!initiallyDone.has(t.id));
 const loose=active.filter(t=>!t.priority);
 const row=(t:Task)=><div className="mx-task" key={t.id}>
  <button className="mx-check" aria-label={(t.done?'Вернуть в работу: ':'Выполнить: ')+t.title} aria-pressed={t.done} onClick={()=>completeTask(t)}><i aria-hidden="true">{t.done?'✓':''}</i></button>
  <button className="mx-name" onClick={()=>edit(t)}><span>{t.title}</span></button>
 </div>;
 return <>
  <h1 className="smaller">Приоритеты</h1>
  <p className="sub">Отмечай сделанное. Ещё раз — отменить.</p>
  <div className="mx-grid">
   {priorityIds.map(id=>{
    const group=active.filter(t=>t.priority===id);
    return <section key={id} data-quadrant={id} aria-label={names[id][0]}>
     <Caption id={id}/>
     {group.length?group.map(row):<span className="mx-empty">Нет задач</span>}
    </section>
   })}
  </div>
  <h3>Без приоритета · {loose.length}</h3>
  <div className="mx-loose">{loose.length?loose.map(row):<p className="sub">{active.length?'Все задачи распределены.':'Добавь задачу и выбери приоритет в её настройках.'}</p>}</div>
 </>
}
