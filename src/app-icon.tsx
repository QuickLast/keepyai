import React from 'react';
import type {Character} from './model';
const personas=['sun','owl','pug'] as const;
const scenes=['breakfast','work','tv','sleep'] as const;
const looks=['classic','soft','bold'] as const;
const labels={sun:{classic:'Классика',soft:'Серьёзный',bold:'Улыбка'},owl:{classic:'Классика',soft:'Довольная',bold:'Строгая'},pug:{classic:'Классика',soft:'С соской',bold:'В каске'}} as const;
const names={sun:'Солнце',owl:'Сова',pug:'Мопс'} as const;
type Scene=typeof scenes[number];
type Badge=`${Character}-${typeof looks[number]}`;
export type AppIconChoice='auto'|'classic'|Badge;
const allBadges=personas.flatMap(c=>looks.map(look=>`${c}-${look}` as Badge));
const src=(name:string)=>import.meta.env.BASE_URL+name;

export function localScene(hour:number):Scene{
 return hour<6||hour>=23?'sleep':hour<11?'breakfast':hour<18?'work':'tv';
}
export function readAppIcon(scope:string):AppIconChoice{
 try{
  const c=localStorage.getItem(scope+':app-icon') as AppIconChoice|null;
  if(c==='classic'||(c&&allBadges.includes(c as Badge)))return c;
  const legacy=personas.find(who=>scenes.some(scene=>c===`${who}-${scene}`));
  if(legacy)return `${legacy}-classic`;
 }catch{}
 return 'auto';
}
export function appIcon(choice:AppIconChoice,character:Character){
 const badge=choice==='auto'?`${character}-classic`:choice==='classic'?'sun-classic':choice;
 return {image:src(`launcher/${badge}.svg`),download:src(`launcher/${badge}.png`)};
}
export function AppIconSettings({choice,character,choose}:{choice:AppIconChoice;character:Character;choose:(choice:AppIconChoice)=>void}){
 const preview=appIcon(choice,character);
 return <>
  <h1 className="smaller">Иконка приложения</h1>
  <div className="card app-icon-preview"><img src={preview.image} alt="" width={74} height={74}/><div><h2>{choice==='auto'?names[character]:choice==='classic'?'Солнце':'Любимая иконка'}</h2><p>{choice==='auto'?'Иконка меняется вместе с персонажем.':'Этот вариант закреплён.'}</p></div></div>
  <p className="local-note">Выбор виден внутри KipiAI и на вкладке браузера. На экране «Домой» iPhone остаётся иконка, с которой добавили приложение.</p>
  <div className="app-icon-modes" role="group" aria-label="Режим иконки">
    <button className="card" onClick={()=>choose('auto')} aria-pressed={choice==='auto'}><strong>Вместе с персонажем</strong><small>Показывать его лицо</small></button>
    <button className="card" onClick={()=>choose('classic')} aria-pressed={choice==='classic'}><strong>Фирменная</strong><small>Классическое Солнце</small></button>
  </div>
  <h3>Выбрать выражение</h3>
  {personas.map(c=><section className="app-icon-collection" key={c} aria-label={names[c]}>
    <h4>{names[c]}</h4><div className="app-icon-grid">
    {looks.map(look=>{const badge=`${c}-${look}` as Badge;
      return <button type="button" className="card" key={look} aria-pressed={choice===badge} aria-label={names[c]+' · '+labels[c][look]} onClick={()=>choose(badge)}><img src={appIcon(badge,character).image} alt="" loading="lazy" width={58} height={58}/><small>{labels[c][look]}</small></button>;
    })}</div></section>)}
  <a className="btn white app-icon-download" href={preview.download} download="KipiAI-icon.png">Скачать изображение</a>
 </>;
}
