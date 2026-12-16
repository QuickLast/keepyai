import {remaining, type State} from './model.ts';

export const adjustments = [-5,-1,1,5] as const;
export type Adjustment = typeof adjustments[number];
const minute = 60_000;

/** Short sessions get time to start before the assistant checks in. */
export function checkAt(total:number) {
  return total <= 2*minute ? 30_000 : total <= 5*minute ? minute : 5*minute;
}
export function canAdjust(minutes:number, total:number, left:number, delta:Adjustment) {
  return minutes+delta >= 1 && minutes+delta <= 720 && total+delta*minute > 0 && left+delta*minute > 0;
}

/** Adjust the plan and running (or paused) session atomically, retaining elapsed time. */
export function adjustTime(state:State, delta:Adjustment, now:number):State {
  const f=state.focus;
  if (!f) return state;
  const task=state.tasks.find(t=>t.id===f.id);
  const oldLeft=Math.min(f.total,remaining(f,now));
  if (!task || !canAdjust(task.minutes,f.total,oldLeft,delta)) return state;
  const left=oldLeft+delta*minute, total=f.total+delta*minute;
  return {...state,
    tasks:state.tasks.map(t=>t.id===f.id?{...t,minutes:t.minutes+delta}:t),
    focus:{...f,total,left,end:f.end===null?null:now+left,
      // Never ask again immediately after a deliberate adjustment.
      warned:left<=checkAt(total)}
  };
}
