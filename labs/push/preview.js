const dialog=document.getElementById("modal");
const button=document.getElementById("preview");
const result=document.getElementById("result");
button.addEventListener("click",()=>{
 dialog.returnValue="cancel";
 result.textContent="";
 dialog.showModal();
});
dialog.addEventListener("close",()=>{
 result.textContent=dialog.returnValue==="confirm"
   ?"Подтверждение проверено. Это репетиция: пуш не отправлен."
   :"Действие отменено. Пуш не отправлен.";
});
