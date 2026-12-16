import {useEffect,useRef,useState,type PointerEvent} from 'react';
import {priorityIds,type Priority,type Task} from './model';
type Zone=Priority|'none';
type Point={x:number;y:number};
type DragSession={id:number;task:Task;start:Point;point:Point;active:boolean};
type DragPreview={taskId:string;title:string;point:Point;over:Zone|null};

function targetAt({x,y}:Point):Zone|null{
 const target=document.elementFromPoint(x,y)?.closest<HTMLElement>('[data-mx-target]')?.dataset.mxTarget;
 return target==='none'||priorityIds.includes(target as Priority)?target as Zone:null;
}
export function useMatrixDrag(move:(id:string,priority?:Priority)=>void){
 const current=useRef<DragSession|null>(null), raf=useRef(0);
 const suppressClick=useRef(false);
 const [preview,setPreview]=useState<DragPreview|null>(null);
 const render=()=>{
  const drag=current.current;
  if(drag?.active)setPreview({taskId:drag.task.id,title:drag.task.title,point:drag.point,over:targetAt(drag.point)});
 };
 const stop=()=>{
  current.current=null;window.cancelAnimationFrame(raf.current);setPreview(null);
 };
 useEffect(()=>()=>{window.cancelAnimationFrame(raf.current)},[]);
 const autoScroll=()=>{
  const drag=current.current;
  if(!drag?.active)return;
  // Let the rest of the matrix scroll normally. Auto-scroll only while holding its handle.
  const y=drag.point.y,h=window.innerHeight;
  const delta=y<72?-Math.ceil((72-y)/6):y>h-72?Math.ceil((y-h+72)/6):0;
  if(delta){
   const before=scrollY;window.scrollBy(0,delta);
   if(scrollY!==before)render();
  }
  raf.current=requestAnimationFrame(autoScroll);
 };
 const onPointerDown=(e:PointerEvent<HTMLButtonElement>,task:Task)=>{
  if(e.button!==0||!e.isPrimary||current.current)return;
  suppressClick.current=false;
  const point={x:e.clientX,y:e.clientY};
  current.current={id:e.pointerId,task,start:point,point,active:false};
  e.currentTarget.setPointerCapture(e.pointerId);
 };
 const onPointerMove=(e:PointerEvent<HTMLButtonElement>)=>{
  const drag=current.current;
  if(!drag||drag.id!==e.pointerId)return;
  drag.point={x:e.clientX,y:e.clientY};
  if(!drag.active&&Math.hypot(drag.point.x-drag.start.x,drag.point.y-drag.start.y)>=8){
   drag.active=true;suppressClick.current=true;
   raf.current=requestAnimationFrame(autoScroll);
  }
  if(drag.active){e.preventDefault();render()}
 };
 const onPointerUp=(e:PointerEvent<HTMLButtonElement>)=>{
  const drag=current.current;
  if(!drag||drag.id!==e.pointerId)return;
  const zone=drag.active?targetAt({x:e.clientX,y:e.clientY}):null;
  stop();
  if(zone&&zone!==(drag.task.priority??'none'))move(drag.task.id,zone==='none'?undefined:zone);
 };
 const onPointerCancel=(e:PointerEvent<HTMLButtonElement>)=>{if(current.current?.id===e.pointerId)stop()};
 return {preview,suppressClick,onPointerDown,onPointerMove,onPointerUp,onPointerCancel};
}
