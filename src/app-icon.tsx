import {useLayoutEffect,useState} from 'react';
const src=(name:string)=>import.meta.env.BASE_URL+name;

const icons=[
 {id:'base',title:'Белая маска',file:'icon-512.png',thumbnail:'icon-192.png'},
 {id:'wink',title:'Подмигивание',file:'launcher/wink.png'},
 {id:'belly',title:'Живот болит',file:'launcher/belly.png'},
 {id:'cold',title:'Холодно',file:'launcher/cold.png'}
] as const;
type IconId=typeof icons[number]['id'];
const original=icons[0];
function approved(id:unknown){return icons.find(icon=>icon.id===id)??original}
const appIcon=(id:unknown)=>{
 const icon=approved(id);
 return {
  ...icon,image:src(icon.id==='base'?original.thumbnail:icon.file),download:src(icon.file),
  apple:src(icon.id==='base'?'apple-touch-icon.png':icon.file),
  manifest:src(icon.id==='base'?'manifest.webmanifest':`manifest-${icon.id}.webmanifest`)
 }
};
function setLinks(icon:ReturnType<typeof appIcon>){
 for(const [rel,url] of Object.entries({icon:icon.image,'apple-touch-icon':icon.apple,manifest:icon.manifest})){
  const link=document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if(link&&link.getAttribute('href')!==url){link.setAttribute('href',url)}
 }
}
export function useAppIcon(scope:string){
 const key=scope+':launcher-approved-v1';
 const [id,setId]=useState<IconId>(()=>{try{return approved(localStorage.getItem(key)).id}catch{return 'base'}});
 const [saved,setSaved]=useState(true);
 const current=appIcon(id);
 useLayoutEffect(()=>{setLinks(appIcon(id));return()=>setLinks(appIcon('base'))},[id]);
 const choose=(id:IconId)=>{
  const next=approved(id).id;setId(next);
  try{localStorage.setItem(key,next);setSaved(true)}catch{setSaved(false)}
 };
 return {current,choose,saved};
}
export function AppIconSettings({selection}:{selection:ReturnType<typeof useAppIcon>}){
 const {current,choose,saved}=selection;
 return <>
  <h1 className="smaller">Иконка приложения</h1>
  <div className="card app-icon-preview"><img src={current.image} alt="" width={74} height={74}/><div><h2>{current.title}</h2><p>Текущая иконка</p></div></div>
  <div className="app-icon-grid approved-app-icons" aria-label="Выбрать иконку" role="group">
   {icons.map(icon=><button type="button" className="card" key={icon.id} aria-pressed={current.id===icon.id} onClick={()=>choose(icon.id)}>
    <img src={appIcon(icon.id).image} alt="" width={58} height={58}/><span>{icon.title}</span>
   </button>)}
  </div>
  {!saved&&<p role="status" className="local-note">Выбор виден сейчас, но не сохранился на этом устройстве.</p>}
  <p className="local-note">Выбор действует в приложении и может использоваться при новом добавлении на экран «Домой». Уже установленная иконка iPhone может не измениться. Проверь превью в меню Safari «На экран “Домой”».</p>
  <a className="btn white app-icon-download" href={current.download} download={`KipiAI-${current.id}.png`}>Скачать PNG</a>
 </>;
}
