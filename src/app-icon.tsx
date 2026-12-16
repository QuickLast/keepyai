import React from 'react';
const src=(name:string)=>import.meta.env.BASE_URL+name;

export function appIcon(){
 return {image:src('icon-192.png'),download:src('icon-512.png')};
}

export function AppIconSettings(){
 const preview=appIcon();
 return <>
  <h1 className="smaller">Иконка приложения</h1>
  <div className="card app-icon-preview"><img src={preview.image} alt="" width={74} height={74}/><div><h2>Белая маска</h2><p>Фирменная иконка Кипи.</p></div></div>
  <p className="local-note">На экране «Домой» iPhone остаётся иконка, с которой добавили приложение.</p>
  <a className="btn white app-icon-download" href={preview.download} download="KipiAI-icon.png">Скачать изображение</a>
 </>;
}
