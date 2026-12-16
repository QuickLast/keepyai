import React from 'react';
import type {TaskIcon} from './model';
const glyphs:Record<TaskIcon,string>={task:'\uE85D',presentation:'\uE24B',mail:'\uE158',workout:'\uEB43',read:'\uE865',home:'\uE88A'};
export function TaskGlyph({name='task',size=22}:{name?:TaskIcon;size?:number}){
 return <span aria-hidden="true" className="material-round task-glyph" style={{fontSize:size,width:size,height:size}}>{glyphs[name]??glyphs.task}</span>;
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
