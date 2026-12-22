// Keep reaction history in memory. Never write to the task or preference store.
const ky27LastMotion=new Map();
function ky27Gesture(button,who){
 const el=button.matches('.k24-character')?button.firstElementChild:button;
 if(!el)return;
 el.kyGesture?.cancel();
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!el.animate)return;
 const tone=button.dataset.tone||'direct';
 const prev=ky27LastMotion.get(who);
 const choices=[0,1,2,3].filter(i=>i!==prev);
 const kind=choices[Math.floor(Math.random()*choices.length)];
 ky27LastMotion.set(who,kind);
 const weight=({sun:1,owl:.84,pug:1.1,ugolyok:1.06,kremen:.72,shoroh:1.14,tochka:.92})[who]||1;
 const turn=weight*({gentle:6,direct:4,strict:3}[tone]||4);
 const centered=button.closest('.character-showcase,.tone-now');
 const lift=centered?0:weight*3;
 const poses=[
  'rotate('+(-turn)+'deg) scale(1.02)',
  'rotate('+turn+'deg) scale(1.02)',
  'translateY('+(-lift)+'px) scale(.98,1.05)',
  'scale(1.045,.955)'
 ];
 const motion=el.animate([{transform:'none'},{transform:poses[kind],offset:.44},{transform:'none'}],
  {duration:({gentle:325,direct:270,strict:210})[tone]||270,easing:'cubic-bezier(.18,.7,.28,1)'});
 el.kyGesture=motion;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const stop=()=>{if(reduce.matches)motion.cancel()};
 reduce.addEventListener?.('change',stop);
 motion.onfinish=motion.oncancel=()=>{reduce.removeEventListener?.('change',stop);if(el.kyGesture===motion)delete el.kyGesture};
}
