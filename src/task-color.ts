export const standardTaskColor='#FF7800';
export const taskPalette=[
 ['Оранжевый',standardTaskColor],['Красный','#C23F4A'],['Фиолетовый','#7847BA'],['Синий','#2563C5'],
 ['Бирюзовый','#137D83'],['Зелёный','#337B52'],['Розовый','#BC4778'],['Серый','#6B6472']
] as const;
export const taskColorPattern=/^#[0-9a-f]{6}$/i;
export function taskColorValid(value:unknown):value is string {
 return typeof value==='string'&&taskColorPattern.test(value);
}
function luminance(hex:string){
 const linear=[1,3,5].map(i=>{const n=parseInt(hex.slice(i,i+2),16)/255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4});
 return .2126*linear[0]+.7152*linear[1]+.0722*linear[2];
}
export function taskColorHasLowContrast(value:string){
 if(!taskColorValid(value))return false;
 const foreground=luminance(value);
 return ['#FFFFFF','#F8F7F2'].some(bg=>{
  const background=luminance(bg);
  return (Math.max(foreground,background)+.05)/(Math.min(foreground,background)+.05)<3;
 });
}
export function taskAccent(color?:string){
 return taskColorValid(color)?{'--task-accent':color,'--task-cta-text':luminance(color)>.30?'#1B1B1C':'#FFFFFF'}:undefined;
}
