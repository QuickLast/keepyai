import React,{useCallback,useEffect,useState} from 'react';
import {useSwipeBack} from './swipe-back';
import {createClient,type Session} from '@supabase/supabase-js';
const url=String(import.meta.env.VITE_SUPABASE_URL??'').trim();
const publishable=String(import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY??'').trim();
const configured=Boolean(url||publishable);
const publicDemo=import.meta.env.VITE_KEEPY_PUBLIC_DEMO==='true';
const validUrl=(raw:string)=>{try {const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/' }catch{return false}};
export const cloud=validUrl(url)&&publishable.startsWith('sb_publishable_')?createClient(url,publishable,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null;
export function AuthGate({render,mascot}:{render:(session:Session|null,signOut?:()=>Promise<void>,openLogin?:()=>void)=>React.ReactNode;mascot:React.ReactNode}){
 const [session,setSession]=useState<Session|null>(null);
 const [loading,setLoading]=useState(Boolean(cloud)),[busy,setBusy]=useState(false),[register,setRegister]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[error,setError]=useState('');
 const [name,setName]=useState('');
 const [showLogin,setShowLogin]=useState(!publicDemo);
 const openLogin=()=>{setShowLogin(true);setError('');setRegister(false);setPassword('');setName('');};
 useEffect(()=>{
  if(!cloud)return;
  const {data:{subscription}}=cloud.auth.onAuthStateChange((_event,next)=>{
   setSession(next);setLoading(false);
  });
  return ()=>subscription.unsubscribe();
 },[]);
 const back=useCallback(()=>{
   setPassword('');setName('');setError('');
   if(register)setRegister(false);
   else if(publicDemo){setShowLogin(false);setEmail('')}
 },[register]);
 useSwipeBack(!!cloud&&!session&&!loading&&!busy&&showLogin&&(publicDemo||register),back,register?'register':'login');
 if(!configured)return render(null);
 if(!cloud&&publicDemo)return render(null);
 if(!cloud)return <main className="app"><h1>KeepyAI</h1><p role="alert">Настройки входа заполнены не полностью. Проверь адрес Supabase и publishable key.</p></main>;
 if(loading)return <main className="app"><h1>KeepyAI</h1><p role="status">Проверяем вход…</p></main>;
 if(session)return render(session,async()=>{
  const {error}=await cloud.auth.signOut({scope:'local'});
  if(error)throw error;
  setSession(null);setPassword('');setName('');setEmail('');setError('');setRegister(false);setShowLogin(true);
 });
 if(!showLogin)return render(null,undefined,openLogin);
 async function submit(e:React.FormEvent){
  e.preventDefault(); if(busy||!cloud)return;
  if(register&&!name.trim()){setError('Введите имя или псевдоним.');return}
  setBusy(true);setError('');const secret=password;setPassword('');
  try{
   const credentials={email:email.trim(),password:secret};
   const {data,error}=await (register?cloud.auth.signUp({...credentials,options:{data:{display_name:name.trim()}}}):cloud.auth.signInWithPassword(credentials));
   if(error){
    const labels:Record<string,string>={invalid_credentials:'Проверь почту и пароль.',user_already_exists:'Аккаунт уже существует. Попробуй войти.',email_not_confirmed:'Почта ещё не подтверждена.',weak_password:'Задай более надёжный пароль.',signup_disabled:'Регистрация в проекте отключена.',over_request_rate_limit:'Слишком много попыток. Попробуй позже.'};
    setError(labels[error.code??'']??'Не получилось связаться с сервисом входа. Проверь интернет и попробуй снова.');
   }else if(!data.session){setError('Аккаунт создан, но Supabase не выдал сессию. Проверь режим подтверждения почты.');}
   else setSession(data.session);
  }catch{setError('Не получилось связаться с сервисом входа. Проверь интернет и попробуй снова.');}
  finally{setBusy(false);}
 }
 return <main className="app auth"><div className="auth-mascot">{mascot}</div><h1>{register?'Создать аккаунт':'Войти в KeepyAI'}</h1>
 <p className="sub">Данные задач остаются на этом устройстве. Аккаунт разделяет дела на общем устройстве, но не синхронизирует их.</p>
 {publicDemo&&<p className="local-note">Публичный тест. Используй тестовый адрес и новый пароль, который нигде больше не используется. Почта не подтверждается.</p>}
 <form onSubmit={submit} className="auth-form">
  {register&&<label>Как к вам обращаться?<input name="display-name" autoComplete="nickname" placeholder="Ваше имя" required maxLength={80} value={name} onChange={e=>setName(e.target.value)}/></label>}
  <label>Почта<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
  <label>Пароль<input type="password" autoComplete={register?'new-password':'current-password'} required minLength={register?8:undefined} value={password} onChange={e=>setPassword(e.target.value)}/></label>
  {error&&<p role="alert">{error}</p>}
  <button className="btn primary" disabled={busy}>{busy?'Подожди…':register?'Зарегистрироваться':'Войти'}</button>
 </form>
 <button className="btn tertiary" disabled={busy} onClick={()=>{setRegister(!register);setError('');setPassword('');setName('')}}>{register?'У меня есть аккаунт':'Создать аккаунт'}</button>
 {publicDemo&&<button className="btn tertiary" disabled={busy} onClick={()=>{setShowLogin(false);setEmail('');setPassword('');setError('');setName('')}}>Продолжить без входа</button>}</main>;
}
