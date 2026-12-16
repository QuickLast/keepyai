import {useState,type CSSProperties} from 'react';
import {standardTaskColor,taskAccent,taskColorHasLowContrast,taskColorValid,taskPalette} from './task-color';
import './task-color.css';

export function TaskColorTrigger({value,expanded,toggle}:{value?:string;expanded:boolean;toggle:()=>void}){
 return <button className="te-color-trigger" type="button" aria-label="Цвет задачи" title="Цвет задачи" aria-expanded={expanded} onClick={toggle}>
  <span aria-hidden="true" style={taskAccent(value) as CSSProperties}/>
 </button>
}
export function TaskColorPicker({current,choose,cancel}:{current?:string;choose:(value?:string)=>void;cancel:()=>void}){
 const [value,setValue]=useState(current??standardTaskColor);
 const clean=value.trim().toUpperCase();
 const invalid=!taskColorValid(clean);
 const low=!invalid&&clean!==standardTaskColor&&taskColorHasLowContrast(clean);
 return <section className="te-color-panel" aria-label="Выбрать цвет">
  <h3>Цвет задачи</h3>
  <div className="te-color-swatches" role="group" aria-label="Палитра">{taskPalette.map(([name,color])=><button type="button" key={color} aria-label={name} aria-pressed={clean===color} title={name} onClick={()=>setValue(color)}>
   <i aria-hidden="true" style={taskAccent(color) as CSSProperties}/></button>)}</div>
  <div className="te-color-custom">
   <label>Свой цвет<input type="color" aria-label="Выбрать свой цвет" value={invalid?standardTaskColor:clean} onChange={event=>setValue(event.target.value.toUpperCase())}/></label>
   <label>HEX<input type="text" maxLength={7} autoComplete="off" spellCheck={false} aria-invalid={invalid} value={value} onChange={event=>setValue(event.target.value)} placeholder="#FF7800"/></label>
  </div>
  {invalid&&<p role="status">Введите цвет в формате #RRGGBB.</p>}
  {low&&<p className="te-color-warning" role="status">Этот цвет плохо виден на светлом фоне. Иконка, точка и полоска могут быть почти незаметны.</p>}
  <div className="te-color-actions">
   <button type="button" onClick={cancel}>Отмена</button>
   <button type="button" disabled={invalid} onClick={()=>choose(clean===standardTaskColor?undefined:clean)}>{low?'Всё равно использовать':'Применить цвет'}</button>
  </div>
 </section>
}
