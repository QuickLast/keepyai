import {useState} from 'react';
import {AppleSwitch} from './apple-switch';

export const morningHours=(now:number)=>{const hour=new Date(now).getHours();return hour>=5 && hour<12};
export function morningEnabled(scope:string) {
  try{return localStorage.getItem(scope+':morning-command')==='1'}catch{return false}
}
export function MorningCommand({scope,enabled,onChange}:{scope:string;enabled:boolean;onChange:(enabled:boolean)=>void}){
  const [feedback,setFeedback]=useState('');
  const link=new URL(location.pathname,location.origin);
  link.searchParams.set('command','morning');
  return <>
    <h1 className="smaller">Команды Siri</h1>
    <p className="sub">Скажи «Siri, мой план», чтобы открыть список дел на сегодня.</p>
    <ol className="card shortcut-guide">
      <li>В приложении «Команды» создай команду «Мой план».</li>
      <li>Добавь действие «Открыть URL» и вставь ссылку ниже.</li>
      <li>Сохрани команду и включи показ плана здесь.</li>
    </ol>
    <label className="shortcut-link">Ссылка для команды<input className="ios-input" readOnly value={link.href} onFocus={e=>e.target.select()}/></label>
    <button className="btn white" type="button" onClick={async()=>{
      try{await navigator.clipboard.writeText(link.href);setFeedback('Ссылка скопирована.')}
      catch{setFeedback('Нажми на ссылку выше и скопируй её вручную.')}
    }}>Скопировать ссылку</button>
    <div className="card settings"><AppleSwitch label="Команда настроена" checked={enabled} hint="С 05:00 до 12:00 на главной будет виден утренний план." onChange={next=>{
      try{localStorage.setItem(scope+':morning-command',next?'1':'0');onChange(next);setFeedback('')}
      catch{setFeedback('Не удалось сохранить настройку. Разреши хранение данных в браузере.')}
    }}/></div>
    {feedback&&<p role="status">{feedback}</p>}
    <p className="local-note">Ссылка открывается в браузере. Задачи видны там, где ты их создал. Настройки «Команд» KeepyAI не проверяет.</p>
  </>;
}
