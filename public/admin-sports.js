'use strict';
(function(){
 const root=document.querySelector('#app');if(!root)return;
 const current=()=>typeof staffData!=='undefined'?staffData:null;
 function augment(){
  if(typeof section==='undefined'||section!=='Sports management'||current()?.user?.role!=='Super Admin')return;
  const all=current().sports||[];
  for(const form of root.querySelectorAll('form')){
   const fee=form.elements.namedItem('fee'),cap=form.elements.namedItem('capacity'),open=form.elements.namedItem('open');
   if(!fee||!cap||!open||form.querySelector('input[name="players"]'))continue;
   const heading=form.querySelector('h3')?.textContent||'';
   const sport=all.find(x=>heading.startsWith(x.name+' ·')||heading.trim()===x.name);if(!sport)continue;
   const label=document.createElement('label');label.textContent='Required players per team';
   const field=document.createElement('input');field.name='players';field.type='number';field.min='1';field.max='12';field.step='1';field.required=true;field.value=String(sport.players);label.append(field);
   (form.querySelector('.fields')||form).append(label);
   const hint=document.createElement('p');hint.style.fontSize='13px';hint.style.margin='10px 0';hint.textContent='Changes apply to new registrations only. Existing team rosters are not altered.';form.insertBefore(hint,form.querySelector('button')||null);
   // Capture before the original inline onsubmit handler.
   form.addEventListener('submit',async function(event){
    event.preventDefault();event.stopImmediatePropagation();
    const submit=form.querySelector('button');if(submit?.disabled)return;if(submit)submit.disabled=true;
    try{
     const response=await fetch('/sport-admin.php',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:sport.name,players:Number(field.value),capacity:Number(cap.value),fee:fee.value===''?null:Number(fee.value),open:open.checked})});
     const result=await response.json();if(!response.ok)throw Error(result.error||'Unable to save sport settings');
     if(typeof toast==='function')toast('Sport settings saved');if(typeof window.nutechRefreshSports==='function')await window.nutechRefreshSports();if(typeof refreshStaff==='function')await refreshStaff();
    }catch(e){if(typeof toast==='function')toast(e.message);else alert(e.message)}finally{if(submit)submit.disabled=false}
   },true);
  }
 }
 new MutationObserver(augment).observe(root,{childList:true,subtree:true});augment();
})();
