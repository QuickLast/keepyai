import {createPortal} from 'react-dom';
import {useEffect,useRef,useState} from 'react';
import {priorityIds,type Task,type Priority} from './model';
import {useMatrixDrag} from './matrix-drag';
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
export function Matrix({tasks,edit,completeTask,moveTask}:{tasks:Task[];edit:(t:Task)=>void;completeTask:(t:Task)=>void;moveTask:(id:string,priority?:Priority)=>void}){
 // Keep just-completed rows visible until the user leaves, so a second tap undoes the check.
 const [initiallyDone]=useState(()=>new Set(tasks.filter(t=>t.done).map(t=>t.id)));
 const active=tasks.filter(t=>!t.done||!initiallyDone.has(t.id));
 const loose=active.filter(t=>!t.priority);
 const dialog=useRef<HTMLDialogElement>(null),[choice,setChoice]=useState<Task|null>(null),[status,setStatus]=useState('');
 const move=(id:string,priority?:Priority,restoreFocus=false)=>{
  const task=tasks.find(t=>t.id===id);
  if(!task||task.priority===priority)return;
  moveTask(id,priority);
  setStatus(task.title+' → '+(priority?names[priority][0]:'Без приоритета'));
  if(restoreFocus)requestAnimationFrame(()=>{
   const grips=document.querySelectorAll<HTMLButtonElement>('.mx-grip');
   [...grips].find(el=>el.dataset.mxTask===id)?.focus();
  });
 };
 const drag=useMatrixDrag(move);
 useEffect(()=>{
  if(!choice)return;
  const element=dialog.current;
  if(element&&!element.open)element.showModal();
 },[choice]);
 const choose=(priority?:Priority)=>{
  if(choice){dialog.current?.close();move(choice.id,priority,true)}
 };
 const over=(key:string)=>drag.preview?.over===key||undefined;
 const row=(t:Task)=><div className="mx-task" key={t.id} data-mx-dragging={drag.preview?.taskId===t.id||undefined}>
  <button className="mx-check" aria-label={(t.done?'Вернуть в работу: ':'Выполнить: ')+t.title} aria-pressed={t.done} onClick={()=>completeTask(t)}><i aria-hidden="true">{t.done?'✓':''}</i></button>
  <button className="mx-name" onClick={()=>edit(t)}><span>{t.title}</span></button>
  <button type="button" className="mx-grip" data-mx-task={t.id} aria-label={'Переместить задачу: '+t.title} aria-haspopup="dialog"
    onPointerDown={e=>drag.onPointerDown(e,t)} onPointerMove={drag.onPointerMove} onPointerUp={drag.onPointerUp} onPointerCancel={drag.onPointerCancel} onLostPointerCapture={drag.onPointerCancel}
    onClick={e=>{if(e.detail!==0&&drag.suppressClick.current){drag.suppressClick.current=false;return}setChoice(t)}}>
   <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">{[4,8,12].flatMap(y=>[6,10].map(x=><circle key={x+':'+y} cx={x} cy={y} r="1"/>))}</svg>
  </button>
 </div>;
 return <>
  <h1 className="smaller">Приоритеты</h1>
  <p className="sub">Потяни задачу за ручку или нажми на ручку, чтобы выбрать секцию. Галочка отмечает выполнение.</p>
  <div className="mx-grid">
   {priorityIds.map(id=>{
    const group=active.filter(t=>t.priority===id);
    return <section key={id} data-quadrant={id} data-mx-target={id} data-mx-over={over(id)} aria-label={names[id][0]}>
     <Caption id={id}/>
     {group.length?group.map(row):<span className="mx-empty">Нет задач</span>}
    </section>
   })}
  </div>
  <section className="mx-loose-zone" data-mx-target="none" data-mx-over={over('none')} aria-label="Без приоритета">
   <h3>Без приоритета · {loose.length}</h3>
   <div className="mx-loose">{loose.length?loose.map(row):<p className="sub">{active.length?'Сюда можно перенести задачу без приоритета.':'Добавь задачу и выбери приоритет в её настройках.'}</p>}</div>
  </section>
  <span className="motion-sr" role="status">{status}</span>
  {drag.preview&&createPortal(<div className="mx-drag-preview" aria-hidden="true" style={{left:drag.preview.point.x,top:drag.preview.point.y}}>{drag.preview.title}</div>,document.body)}
  <dialog ref={dialog} className="mx-move-dialog" aria-label="Переместить задачу" onClose={()=>setChoice(null)}>
   {choice&&<>
    <h3>Переместить задачу</h3><p className="sub">{choice.title}</p>
    <div className="mx-move-options">{priorityIds.map(id=><button type="button" key={id} data-quadrant={id} disabled={choice.priority===id} onClick={()=>choose(id)}>
     <Caption id={id}/>{choice.priority===id&&<small>Текущая секция</small>}</button>)}
     <button type="button" disabled={!choice.priority} onClick={()=>choose()}>Без приоритета</button>
    </div>
    <form method="dialog"><button className="btn tertiary">Отмена</button></form>
   </>}
  </dialog>
 </>
}
