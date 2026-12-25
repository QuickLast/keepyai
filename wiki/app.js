(() => {
'use strict';
const pages = window.KEEPY_DOCS || [];
const bySlug = Object.fromEntries(pages.map(p => [p.slug, p]));
const nav = document.getElementById('nav'), view = document.getElementById('view'), toc = document.getElementById('toc');
const sidebar = document.getElementById('sidebar'), menuButton = document.getElementById('menu-button'), backdrop = document.getElementById('menu-backdrop');
const dialog = document.getElementById('search-dialog'), query = document.getElementById('query'), results = document.getElementById('search-results');
const iconPaths = {
 home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m16 8-2 6-6 2 2-6z"/>',
 route:'<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M7 5h10a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h10"/>',
 brain:'<path d="M12 5a4 4 0 0 0-7 3 4 4 0 0 0-1 7 4 4 0 0 0 8 3m0-13a4 4 0 0 1 7 3 4 4 0 0 1 1 7 4 4 0 0 1-8 3zM12 5v13M8 9v2M16 9v2"/>',
 spark:'<path d="M5 4v16M4 5h16M8 9h12M8 14h10M8 19h8"/><path d="m16 2 3 3-3 3"/>',
 palette:'<path d="M12 3a9 9 0 1 0 0 18h2a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h3a5 5 0 0 0 0-10z"/><circle cx="7" cy="10" r=".7"/><circle cx="11" cy="7" r=".7"/><circle cx="16" cy="7" r=".7"/>',
 smile:'<circle cx="12" cy="12" r="9"/><path d="M8 14a4 4 0 0 0 8 0M8 9h.01M16 9h.01"/>',
 code:'<path d="m7 6-6 6 6 6m10-12 6 6-6 6m-3-15-4 18"/>',
 database:'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 4 16 4 16 0V5M4 12c0 4 16 4 16 0"/>',
 shield:'<path d="m12 3 8 3v6c0 5-3 8-8 10-5-2-8-5-8-10V6z"/><path d="m8 12 3 3 5-6"/>',
 book:'<path d="M4 3h7a3 3 0 0 1 3 3v15H7a3 3 0 0 1-3-3zM14 6a3 3 0 0 1 3-3h3v18h-6"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(iconPaths[name]||iconPaths.book)+'</svg>';
const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function link(p) {return '<a class="navlink" data-nav="'+p.slug+'" href="#'+p.slug+'"><span class="nav-icon">'+icon(p.icon)+'</span>'+esc(p.title)+'</a>'}
const groups = [...new Set(pages.map(p=>p.group))];
nav.innerHTML=link({slug:'home',title:'Обзор',icon:'home'})+groups.map(g=>'<div class="group"><div class="group-label">'+esc(g)+'</div>'+pages.filter(p=>p.group===g).map(link).join('')+'</div>').join('');
const closeMenu = () => {sidebar.classList.remove('open'); menuButton.setAttribute('aria-expanded','false'); backdrop.hidden=true};
menuButton.addEventListener('click',()=>{const open=!sidebar.classList.contains('open');sidebar.classList.toggle('open',open);menuButton.setAttribute('aria-expanded',String(open));backdrop.hidden=!open});
backdrop.addEventListener('click',closeMenu);
nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu()});
function home(){
 const featured=['strategy','roadmap','intelligence','onboarding','design','personas','engineering','contracts','release','decisions'];
 view.innerHTML='<div class="breadcrumb">Keepy Wiki <span> / </span> Обзор</div><section class="hero"><div><span class="tag orange">Стратегия 2026 · v1.0</span><h1>Рабочая база знаний Keepy.</h1><p>Документация проекта, правила работы и решения команды.</p><div class="hero-buttons"><a class="primary" href="#strategy">Читать стратегию</a><a class="secondary" href="#handbook">Вся база документом</a></div></div><img src="assets/sun-work.png" alt="Маскот Keepy с ноутбуком"></section><div class="focus-banner"><span class="focus-icon">'+icon('brain')+'</span><div><h3>Актуальные решения</h3><p>Открой дорожную карту и журнал решений.</p><a href="#decisions">Открыть решения</a></div></div><div class="section-label"><h2>Разделы базы знаний</h2><span>'+pages.length+' глав</span></div><div class="card-grid">'+featured.map(s=>bySlug[s]).filter(Boolean).map(p=>'<a class="navcard" href="#'+esc(p.slug)+'"><span class="cardicon">'+icon(p.icon)+'</span><h3>'+esc(p.title)+'</h3><p>'+esc(p.description)+'</p><span class="meta">'+esc(p.status)+' · '+p.minutes+' мин чтения</span></a>').join('')+'</div>';
 toc.innerHTML='<div class="toc-title">Начать здесь</div><a href="#strategy">Долгосрочная цель</a><a href="#roadmap">Ближайшие фокусы</a><a href="#intelligence">ИИ и аналитика</a><a href="#decisions">Решения на утверждение</a><div class="reading">Срез базы: 25.12.2026<br>Фактические данные проверены по рабочей версии 0.2.40.</div>';
}
let current='',observer;
function handbook(){
 view.innerHTML='<div class="breadcrumb"><a href="#home">База знаний</a> / Полный документ</div><div class="article-header"><h1>Вся база знаний</h1><p>Все главы в одном документе.</p><button id="print-all" class="primary">Сохранить в PDF</button></div>'+pages.map(p=>'<section class="handbook-section"><div class="article-header"><span class="tag '+esc(p.color)+'">'+esc(p.status)+'</span><h1>'+esc(p.title)+'</h1><p>'+esc(p.description)+'</p></div><div class="article-content">'+p.html.replace(/id="(s\d+)"/g,'id="'+p.slug+'-$1"')+'</div></section>').join('');
 toc.innerHTML='<div class="toc-title">Содержание</div>'+pages.map(p=>'<a href="#'+esc(p.slug)+'">'+esc(p.title)+'</a>').join('');
 document.getElementById('print-all').onclick=()=>window.print();document.title='Полный документ — Keepy Wiki';
}
function render(){
 let raw=location.hash.slice(1);const [slug,section]=raw.split('/');let p=bySlug[slug];let s=p?slug:slug==='handbook'?'handbook':'home';
 if(observer){observer.disconnect();observer=null}
 document.querySelectorAll('.navlink').forEach(l=>{const on=l.dataset.nav===s;l.classList.toggle('active',on);on?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current')});
 closeMenu();
 if(s==='home'){home();document.title='Keepy Wiki — база знаний'}else if(s==='handbook'){handbook()}
 else{
  const i=pages.indexOf(p),prev=pages[i-1],next=pages[i+1];
  view.innerHTML='<article class="article"><div class="breadcrumb"><a href="#home">База знаний</a><span> / </span><span>'+esc(p.group)+'</span><span> / </span><span>'+esc(p.title)+'</span></div><header class="article-header"><span class="tag '+esc(p.color)+'">'+esc(p.status)+'</span><h1>'+esc(p.title)+'</h1><p>'+esc(p.description)+'</p><div class="meta-row"><span class="tag">25.12.2026</span><span class="tag">'+p.minutes+' мин чтения</span></div></header><div class="article-content">'+p.html+'</div><div class="page-links">'+(prev?'<a href="#'+prev.slug+'"><span>Предыдущая глава</span>'+esc(prev.title)+'</a>':'<a href="#home"><span>Назад</span>Обзор</a>')+(next?'<a href="#'+next.slug+'"><span>Следующая глава</span>'+esc(next.title)+'</a>':'<a href="#home"><span>К началу</span>Обзор</a>')+'</div></article>';
  toc.innerHTML='<div class="toc-title">На этой странице</div>'+p.headings.map(h=>'<a class="l'+h.level+'" data-section="'+h.id+'" href="#'+s+'/'+h.id+'">'+esc(h.name)+'</a>').join('')+'<div class="reading">Обновлено: 25.12.2026</div>';
  if('IntersectionObserver' in window){observer=new IntersectionObserver(entries=>{for(const entry of entries){if(entry.isIntersecting){toc.querySelectorAll('[data-section]').forEach(x=>x.classList.toggle('active',x.dataset.section===entry.target.id))}}},{rootMargin:'-96px 0px -65% 0px'});view.querySelectorAll('.article-content h2,.article-content h3').forEach(x=>observer.observe(x))}
  document.title=p.title+' — Keepy Wiki';
 }
 if(section&&s!=='home')requestAnimationFrame(()=>document.getElementById(section)?.scrollIntoView({block:'start'}));
 else if(current!==s)window.scrollTo({top:0,behavior:'instant'});
 if(current!==s)document.getElementById('main').focus({preventScroll:true});
 current=s;
}
function snippet(text,term,tokens){const lower=text.toLowerCase().replace(/ё/g,'е');const index=term?Math.max(0,lower.indexOf(term)):0;const hit=index||Math.max(0,...tokens.map(t=>lower.indexOf(t)).filter(n=>n>=0));const start=Math.max(0,hit-55);const end=Math.min(text.length,start+230);return (start?'…':'')+text.slice(start,end)+(end<text.length?'…':'') }
function search(){
 const term=query.value.trim().toLowerCase().replace(/ё/g,'е'); const tokens=term.split(/\s+/).filter(Boolean);
 let hits=[];
 if(!tokens.length){hits=pages.slice(0,6).map(p=>({p,section:{id:'',name:p.title,text:p.description},score:1}))}
 else for(const p of pages){
  for(const section of [{id:'',name:p.title,text:p.description},...p.sections]){
   const hay=(p.title+' '+p.group+' '+section.name+' '+section.text).toLowerCase().replace(/ё/g,'е');
   if(tokens.every(t=>hay.includes(t))){const title=(p.title+' '+section.name).toLowerCase().replace(/ё/g,'е');const score=tokens.reduce((a,t)=>a+(title.includes(t)?10:1),0)+(hay.includes(term)?3:0);hits.push({p,section,score})}
  }
 }
 hits.sort((a,b)=>b.score-a.score);
 results.innerHTML=hits.length?hits.slice(0,15).map(({p,section})=>'<a class="result" href="#'+p.slug+(section.id?'/'+section.id:'')+'"><small>'+esc(p.group)+' · '+esc(p.title)+'</small><strong>'+esc(section.name)+'</strong><p>'+esc(snippet(section.text,term,tokens))+'</p></a>').join(''):'<p class="empty-results">Ничего не найдено. Попробуй другое слово или название главы.</p>';
}
function showSearch(){if(!dialog.open){dialog.showModal();query.value='';search();query.focus()}}
document.getElementById('search-trigger').addEventListener('click',showSearch);
document.getElementById('close-search').addEventListener('click',()=>dialog.close());
query.addEventListener('input',search);
results.addEventListener('click',e=>{if(e.target.closest('a')){dialog.close();if(e.target.closest('a').hash===location.hash)render()}});
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();showSearch()}if(e.key==='Escape')closeMenu();if(dialog.open&&e.target===query&&e.key==='Enter'){const a=results.querySelector('a');if(a){e.preventDefault();a.click()}}});
document.getElementById('print-button').addEventListener('click',()=>{if(current==='home')location.hash='handbook';else window.print()});
document.querySelector('.skip').addEventListener('click',e=>{e.preventDefault();document.getElementById('main').focus();document.getElementById('main').scrollIntoView({block:'start'});});
document.getElementById('download-md').addEventListener('click',()=>{const blob=new Blob(['# Keepy Wiki · База знаний\n\n'+pages.map(p=>'# '+p.title+'\n\n'+p.markdown).join('\n\n---\n\n')],{type:'text/markdown;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='keepy-knowledge-base.md';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
window.addEventListener('hashchange',render);
render();
})();
