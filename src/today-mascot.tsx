import {localScene} from './app-icon';
import type {Character} from './model';
import './today-mascot.css';

export function TodayMascot({character,now,large=false}:{character:Character;now:number;large?:boolean}){
 const scene=localScene(new Date(now).getHours());
 const size=large?152:108;
 return <img className={'today-mascot'+(large?' today-mascot--large':'')} src={import.meta.env.BASE_URL+'scenes/today/'+character+'-'+scene+'.svg'} width={size} height={size} alt="" draggable={false}/>;
}
