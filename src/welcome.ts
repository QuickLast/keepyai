import {clock,day,newTask,type Character,type Task,type Tone} from './model.ts';
export const welcomeSample:Record<Character,Record<Tone,string>>={
 sun:{gentle:'Открой файл на минутку. Этого уже достаточно, чтобы начать.',direct:'Пора открыть файл. Начни с одного слайда.',strict:'Хватит откладывать. Открой файл и возьмись за один слайд.'},
 owl:{gentle:'Можно не делать всё сразу. Просто открой файл.',direct:'Открой файл и выбери один слайд, с которого начнёшь.',strict:'До плана мы всё обсудили. Теперь открой файл.'},
 pug:{gentle:'Я не ворчу. Просто открой файл, ладно?',direct:'Диван я посторожу. Ты открывай файл.',strict:'Файл сам себя не откроет. Работаем.'}
};
export function firstReminderTime(now=Date.now()){
 const suggested=new Date(Math.ceil((now+5*60_000)/60_000)*60_000);
 return {date:day(suggested),time:clock(suggested)};
}
export function firstReminderTask(title:string,date:string,time:string,now=Date.now()):Task|null{
 const due=new Date(date+'T'+time);
 if(!title.trim()||title.trim().length>140||!Number.isFinite(+due)||day(due)!==date||clock(due)!==time||+due<=now)return null;
 return {...newTask(date),title:title.trim(),time,lead:0};
}
