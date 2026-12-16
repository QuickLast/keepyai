import {useEffect,useRef} from 'react';

/** Mirror the visible back action without stealing wheel, chip or text gestures. */
export function useSwipeBack(enabled:boolean, goBack:()=>void, route:string) {
  const action=useRef(goBack);
  useEffect(()=>{action.current=goBack},[goBack]);
  useEffect(()=>{
    if(!enabled)return;
    const standalone=window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & {standalone?:boolean}).standalone);
    const ios=/iP(hone|ad|od)/.test(navigator.userAgent) ||
      (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    let start:{x:number;y:number;at:number;id:number}|undefined;
    const cancel=()=>{start=undefined};
    const begin=(e:TouchEvent)=>{
      cancel();
      if(e.touches.length!==1||e.defaultPrevented||window.getSelection()?.type==='Range')return;
      if(!(e.target instanceof Element)||e.target.closest('input,textarea,select,[contenteditable=true],.te-wheel,.te-chip-scroll,[role=slider]'))return;
      const t=e.touches[0];
      // The first few screen pixels in Safari belong to the native history gesture.
      if(t.clientX>Math.min(96,innerWidth*.27)||(!standalone&&ios&&t.clientX<22))return;
      start={x:t.clientX,y:t.clientY,at:e.timeStamp,id:t.identifier};
    };
    const move=(e:TouchEvent)=>{
      if(!start)return;
      const t=e.touches[0];
      if(e.touches.length!==1 || t.identifier!==start.id ||
        Math.abs(t.clientY-start.y)>36 || t.clientX<start.x-10)cancel();
    };
    const end=(e:TouchEvent)=>{
      const first=start;cancel();
      if(!first||e.touches.length||e.defaultPrevented||e.timeStamp-first.at>800)return;
      const t=e.changedTouches[0];
      if(!t||first.id!==t.identifier)return;
      const dx=t.clientX-first.x,dy=Math.abs(t.clientY-first.y);
      if(dx>=64 && dx>2*dy && dy<=36)action.current();
    };
    document.addEventListener('touchstart',begin,{passive:true});
    document.addEventListener('touchmove',move,{passive:true});
    document.addEventListener('touchend',end,{passive:true});
    document.addEventListener('touchcancel',cancel);
    return ()=>{
      document.removeEventListener('touchstart',begin);
      document.removeEventListener('touchmove',move);
      document.removeEventListener('touchend',end);
      document.removeEventListener('touchcancel',cancel);
    };
  },[enabled,route]);
}
