import React from 'react';
import {useState} from 'react';
import {isTaskIcon,taskIconGroups,type TaskIcon} from './task-icon-catalog';
import './task-icon-svg.css';

export function TaskGlyph({name='task',size=22}:{name?:TaskIcon;size?:number}){
 return <span aria-hidden="true" className="task-glyph material-task-svg" data-task-icon={isTaskIcon(name)?name:'task'} style={{width:size,height:size}}/>;
}
const normalize=(value:string)=>value.toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
const aliases:Partial<Record<TaskIcon,string>>={read:'книга читать',workout:'спорт зал фитнес',food:'ресторан обед',study:'школа урок',video:'видео звонок',car:'авто автомобиль'};
export function TaskIconPicker({selected,choose}:{selected:TaskIcon;choose:(id:TaskIcon)=>void}){
 const [query,setQuery]=useState('');
 const search=normalize(query);
 const matches=taskIconGroups.map(group=>({...group,icons:group.icons.filter(([id,label])=>normalize(label+' '+id+' '+(aliases[id]??'')+' '+group.title).includes(search))}));
 return <div className="task-icon-picker" role="group" aria-label="Выбрать значок">
  <input className="ios-input" type="search" value={query} onChange={event=>setQuery(event.currentTarget.value)} placeholder="Поиск значка" aria-label="Поиск значка"/>
  {matches.map(group=>group.icons.length>0&&<section key={group.title} aria-label={group.title}>
   <h3>{group.title}</h3>
   <div className="te-icons">{group.icons.map(([id,label])=><button type="button" key={id} onClick={()=>choose(id)} aria-pressed={id===selected}><TaskGlyph name={id} size={22}/><span>{label}</span></button>)}</div>
  </section>)}
  {!matches.some(group=>group.icons.length)&&<p className="sub" role="status">Таких значков нет.</p>}
 </div>;
}
export function NavigationGlyph({name}:{name:'today'|'tasks'|'profile'}){
 return name==='today'?<span aria-hidden="true" className="solid-calendar">{'\uF783'}</span>:<span aria-hidden="true" className="material-round nav-glyph">{name==='tasks'?'\uE85D':'\uE851'}</span>;
}
export function inferTaskIcon(title:string):TaskIcon{
 if(/презент|слайд|отч[её]т|таблиц/i.test(title))return 'presentation';
 if(/письм|почт|email|e-mail/i.test(title))return 'mail';
 if(/тренир|заряд|спорт|бег|фитнес/i.test(title))return 'workout';
 if(/почитать|чтение|книг|читать/i.test(title))return 'read';
 if(/стирк|убор|квартир|домой/i.test(title))return 'home';
 return 'task';
}
