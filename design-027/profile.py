# One entry for account settings. Preserve the profile sign-out and login actions.
edit('const x1={backup:', '''const x1={
 info:o.jsxs(o.Fragment,{children:[o.jsx("circle",{cx:12,cy:12,r:9}),o.jsx("path",{d:"M12 11v5M12 7.5v.2"})]}),
 account:o.jsx("path",{d:"M4 6h4m5 0h7M4 17h9m5 0h2M8 6a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M13 17a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0"}),
 mail:o.jsx("path",{d:"M3 9h4l12-5v16L7 15H3z M7 15l2 5h3l-2-4"}),
 backup:''')
edit(part(',o.jsxs("button",{className:"plain sub",onClick:()=>re("data")',']})]}),o.jsx(KeepyPlaymate')+']})','')
edit('o.jsx(an,{title:"Образы и голоса",icon:"profile"', 'o.jsx(an,{title:"Настройки аккаунта",icon:"account",onClick:()=>re("data")}),o.jsx(an,{title:"Образы и голоса",icon:"profile"')
edit('title:"О приложении",onClick','title:"О приложении",icon:"info",onClick')
edit(part('o.jsx("p",{className:"local-note",children:t?"Задачи хранятся только','c&&o.jsx(at,{onClick:c,children:"Войти в аккаунт"})'),'')
edit('children:kyGuest?"Скачай задачи и настройки перед сменой браузера или устройства.":"Скачай задачи и настройки в файл перед сменой браузера или устройства. Данные Pro выгружаются отдельно через Профиль → Keepy Pro."','children:"Задачи хранятся только в этом браузере. Скачай копию перед сменой браузера или устройства."+(kyGuest?" Гость и аккаунт используют разные списки.":" Данные Pro выгружаются отдельно через Профиль → Keepy Pro.")')
# General campaigns. Both entry point and editor require the original capability check.
edit('function __KeepyGeneralAdmin({scope,state})','function __KeepyGeneralAdmin({scope,state,entry})')
edit('if(!role)return null;','if(!role)return null;\n if(entry)return o.jsx("div",{className:"profile-list",children:o.jsx(an,{title:"Рассылки",icon:"mail",onClick:entry})});')
edit('r&&o.jsx(__KeepyGeneralAdmin,{scope:s,state:O})','r&&o.jsx(__KeepyGeneralAdmin,{scope:s,state:O,entry:()=>re("mailings")})')
edit('N==="about"&&o.jsxs','N==="mailings"&&r&&o.jsxs(o.Fragment,{children:[o.jsx(dt,{title:"Профиль",back:()=>Ve("profile")}),o.jsx("h1",{className:"smaller",children:"Рассылки"}),o.jsx(__KeepyGeneralAdmin,{scope:s,state:O})]}),N==="about"&&o.jsxs')
edit(part("return o.jsxs('details',{className:'card keepy-campaign keepy-campaign-entry keepy-general-admin'", "role==='needs_mfa'?o.jsx"),"return o.jsxs('div',{className:'card keepy-campaign keepy-campaign-entry keepy-general-admin',children:[")
# Render existing reminder groups inside the existing push screen, not a second copy.
old=part('o.jsx(an,{title:"Тихие часы",icon:"clock"','o.jsx(an,{title:"Вечерний итог"')
sub=part('sub:!pr?',',onClick:()=>xi("profile")',old)
edit(old,'o.jsx(an,{title:"Настройки уведомлений",icon:"bell",'+sub+',onClick:()=>xi("profile")}),')
edit(part('o.jsx(an,{title:"Системные пуши",sub:V?',']})', 'N==="notices"&&'),'o.jsx(an,{title:"Настройки уведомлений",icon:"bell",onClick:()=>xi("notices")})')
old=part('N==="reminderSettings"&&','N==="lockPush"&&')
groups=old[old.index('o.jsxs("div",{className:"ky-heading-pair"'):old.index('o.jsxs("div",{className:"bottom"')]
example=old[old.index('o.jsx(at,{onClick:()=>{const v=ft'):].split(']})]})')[0]
assert example.endswith('})')
edit(old,'')
groups=groups.replace('children:"Напоминания"','children:"Настройки уведомлений"').replace('className:"card settings",children:[','className:"card settings",children:[o.jsx("h2",{children:"Задачи и приватность"}),')
edit('o.jsx("h1",{className:"smaller",children:"Системные пуши"}),pr&&o.jsx("p",{className:"sub",children:"Если включить уведомления, они смогут приходить и при закрытом Keepy."}),',groups+example+',o.jsxs("div",{className:"ky-heading-pair ky-system",children:[o.jsx("h2",{children:"Системные пуши"}),pr&&o.jsx("p",{className:"sub",children:"Если включить уведомления, они смогут приходить и при закрытом Keepy."})]}),')
edit('na=v=>{ee(v),re("reminderSettings")}','na=v=>xi(v)')

