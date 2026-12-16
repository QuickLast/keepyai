import React,{useState} from 'react';
import {cloud} from './auth';
import './account.css';

// Older guest and account snapshots contained a placeholder as an actual name.
export function profileName(stored:string,registrationName:unknown,authenticated:boolean){
 const local=stored.trim();
 const registered=typeof registrationName==='string'?registrationName.trim().slice(0,80):'';
 if(authenticated&&registered)return registered;
 if(local&&!['Пользователь','Пользоваель'].includes(local)&&(!authenticated||local!=='Гость'))return local;
 return authenticated?'':'Гость';
}

export function AccountDetails({name,email,authenticated,onSave}:{name:string;email?:string;authenticated:boolean;onSave:(name:string)=>void}){
 const [draft,setDraft]=useState(name),[busy,setBusy]=useState(false),[error,setError]=useState('');
 async function submit(event:React.FormEvent){
  event.preventDefault();
  if(busy)return;
  const next=draft.trim();
  if(!next){setError('Введите имя или псевдоним.');return}
  if(authenticated&&name!==next){
   if(!cloud||!navigator.onLine){setError('Для смены имени нужен интернет.');return}
   setBusy(true);setError('');
   try{
    const result=await cloud.auth.updateUser({data:{display_name:next}});
    if(result.error)throw result.error;
   }catch{setError('Не удалось сохранить имя. Проверьте подключение и попробуйте ещё раз.');return}
   finally{setBusy(false)}
  }
  onSave(next);
 }
 return <>
  <h1 className="smaller">Аккаунт и данные</h1>
  <form className="account-form" onSubmit={submit}>
   <div className="card account-details">
    <label>Имя<input className="ios-input" name="display-name" autoComplete="nickname" aria-label="Имя" placeholder="Ваше имя" maxLength={80} required readOnly={busy} value={draft} onChange={event=>{setDraft(event.target.value);setError('')}}/></label>
    <div><b>Почта</b><p>{email||(authenticated?'Не указана':'Без входа')}</p></div>
   </div>
   <p className="local-note">Задачи и настройки хранятся только в этом браузере.</p>
   {error&&<p role="alert">{error}</p>}
   <div className="bottom"><button type="submit" className="btn primary" disabled={busy}>{busy?'Сохраняем…':'Сохранить'}</button></div>
  </form>
 </>;
}
