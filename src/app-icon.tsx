import React from 'react';
import type {Character} from './model';
const personas=['sun','owl','pug'] as const;
const scenes=['breakfast','work','tv','sleep'] as const;
const sceneNames={breakfast:'Завтрак',work:'Работа',tv:'Телевизор',sleep:'Сон'} as const;
const names={sun:'Солнце',owl:'Сова',pug:'Мопс'} as const;
type Scene=typeof scenes[number];
type Badge=`${Character}-${Scene}`;
export type AppIconChoice='auto'|'classic'|Badge;
const allBadges=personas.flatMap(c=>scenes.map(scene=>`${c}-${scene}` as Badge));
const src=(name:string)=>import.meta.env.BASE_URL+name;
export function localScene(hour:number):Scene{
 return hour<6||hour>=23?'sleep':hour<11?'breakfast':hour<18?'work':'tv';
}
export function readAppIcon(scope:string):AppIconChoice{
 try{
  const c=localStorage.getItem(scope+':app-icon') as AppIconChoice|null;
  if(c==='classic'||(c&&allBadges.includes(c as Badge)))return c;
 }catch{}
 return 'auto';
}
export function appIcon(choice:AppIconChoice,character:Character,now:number){
 const badge=choice==='auto'?`${character}-${localScene(new Date(now).getHours())}` as Badge:choice;
 return {image:src(badge==='classic'?'icon-192.png':`scenes/${badge}.svg`),download:src(badge==='classic'?'icon-192.png':`scenes/${badge}.png`)};
}
export function AppIconSettings({choice,character,now,choose}:{choice:AppIconChoice;character:Character;now:number;choose:(choice:AppIconChoice)=>void}){
 const preview=appIcon(choice,character,now);
 return <>
  <h1 className="smaller">Иконка приложения</h1>
  <div className="card app-icon-preview"><img src={preview.image} alt="" width={74} height={74}/><div><h2>{choice==='auto'?'День Кипи':choice==='classic'?'Классическая':'Любимая сцена'}</h2><p>{choice==='auto'?'Сцена меняется по местному времени.':'Иконка остаётся такой, пока ты её не сменишь.'}</p></div></div>
  <p className="local-note">Выбор виден внутри KipiAI и на вкладке браузера. Иконка уже установленного приложения на экране «Домой» не изменится.</p>
  <div className="app-icon-modes" role="group" aria-label="Режим иконки">
    <button className="card" onClick={()=>choose('auto')} aria-pressed={choice==='auto'}><strong>Вместе с персонажем</strong><small>Утро, день, вечер и ночь</small></button>
    <button className="card" onClick={()=>choose('classic')} aria-pressed={choice==='classic'}><strong>Классическая</strong><small>Оригинальная иконка</small></button>
  </div>
  <h3>Выбрать одну сцену</h3>
  {personas.map(c=><section className="app-icon-collection" key={c} aria-label={names[c]}>
    <h4>{names[c]}</h4><div className="app-icon-grid">
    {scenes.map(scene=>{const badge=`${c}-${scene}` as Badge;
      return <button type="button" className="card" key={scene} aria-pressed={choice===badge} aria-label={names[c]+' · '+sceneNames[scene]} onClick={()=>choose(badge)}><img src={appIcon(badge,character,now).image} alt="" loading="lazy" width={52} height={52}/><small>{sceneNames[scene]}</small></button>;
    })}</div></section>)}
  <a className="btn white app-icon-download" href={preview.download} download="KipiAI-icon.png">Скачать изображение</a>
 </>;
}
