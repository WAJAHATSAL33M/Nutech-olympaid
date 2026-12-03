'use strict';
(function(){
 if(typeof field!=='function'||typeof wizard!=='function'||typeof saveForm!=='function'||typeof dash!=='function')return;
 let directory={universities:[],ambassadors:[]}, mode='',pending=null,selectedAmbassador='',initialRef=new URLSearchParams(location.search).get('ref')||'';
 const oldField=field,oldWizard=wizard,oldSave=saveForm,oldStart=start,oldDash=dash,oldApply=ambassadorApply,oldPanel=ambassadorPanel;
 function options(select,values,selected){select.replaceChildren();for(const [value,label] of values){const op=document.createElement('option');op.value=value;op.textContent=label;op.selected=value===selected;select.append(op)}}
 function syncUniversities(){
  for(const wrap of document.querySelectorAll('[data-university-directory]')){
   const select=wrap.querySelector('select'),input=wrap.querySelector('input');const value=input.value.trim();const names=directory.universities.map(x=>x.name);
   const selected=select.value==='__other__'?'__other__':names.includes(value)?value:value?'__other__':'';
   options(select,[['','Select university'],...names.map(n=>[n,n]),['__other__','Other university — enter manually']],selected);
   select.onchange=()=>{if(select.value==='__other__'){input.value='';input.hidden=false;input.required=select.required;input.focus()}else{input.value=select.value;input.hidden=true;input.required=false}};
   input.hidden=selected!=='__other__';input.required=select.required&&selected==='__other__';
  }
 }
 function syncAmbassadors(){
  for(const select of document.querySelectorAll('[data-ambassador-directory]')){
   const current=selectedAmbassador;
   options(select,[['','No ambassador / not applicable'],...directory.ambassadors.map(a=>[a.code,a.name+' — '+a.university])],current);
   if(!directory.ambassadors.some(a=>a.code===current))select.value='';select.onchange=()=>{selectedAmbassador=select.value};
  }
 }
 async function refreshDirectory(){if(pending)return pending;pending=(async()=>{try{directory=await api('/directory.php');syncUniversities();syncAmbassadors();return true}catch(e){return false}finally{pending=null}})();return pending}
 function universityField(label,key,value,required){return '<label data-university-directory>'+esc(label)+(required?' *':'')+'<select name="universitySelection" '+(required?'required':'')+'><option value="">Select university</option><option value="__other__">Other university — enter manually</option></select><input name="'+esc(key)+'" type="text" maxlength="200" value="'+esc(value||'')+'" placeholder="Enter university name" '+(required?'required':'')+'><small class="field-hint">Choose an existing university or enter your own.</small></label>'}
 function ambassadorField(){return '<label>Campus ambassador (optional)<select name="ambassadorSelection" data-ambassador-directory><option value="">No ambassador / not applicable</option></select><input type="hidden" name="ambassador" value=""><small class="field-hint">Choose an approved campus ambassador.</small></label>'}
 field=function(label,key,value='',type='text',required=true){if(mode&&key==='university')return universityField(label,key,value,required);if(mode==='wizard'&&key==='ambassador')return ambassadorField();return oldField(label,key,value,type,required)};
 function renderWith(kind,fn,args){mode=kind;try{return fn(...args)}finally{mode=''}}
 wizard=function(...args){const r=renderWith(stage===1?'wizard':'',oldWizard,args);if(stage===1){syncUniversities();syncAmbassadors();refreshDirectory()}return r};
 ambassadorApply=function(...args){const r=renderWith('ambassador',oldApply,args);syncUniversities();refreshDirectory();return r};
 ambassadorPanel=function(...args){return renderWith('ambassador',oldPanel,args)};
 start=function(...args){selectedAmbassador='';if(!initialRef){referralCode='';referral=null;}return oldStart(...args)};
 saveForm=function(...args){if(stage===1){const form=document.querySelector('form'),select=form?.querySelector('[data-ambassador-directory]');if(select){selectedAmbassador=select.value;const match=directory.ambassadors.find(a=>a.code===selectedAmbassador);const hidden=form.elements.namedItem('ambassador');if(hidden)hidden.value=match?.name||'';if(!initialRef)referralCode=match?.code||'';}}return oldSave(...args)};
 function adminPanel(){if(section!=='Universities'||role!=='Super Admin')return;const main=document.querySelector('.dashboard .main');if(!main)return;const panel=document.createElement('section');panel.className='panel';panel.id='university-admin-directory';panel.innerHTML='<div class="eyebrow">DIRECTORY MANAGEMENT</div><h3>Add university</h3><p>New universities become selectable in participant and ambassador forms. Participants may still enter an unlisted university.</p><form><label>University name *<input name="name" required maxlength="200" placeholder="Official university name"></label><button type="submit">Add university</button></form><div data-university-list></div>';main.append(panel);
  const list=panel.querySelector('[data-university-list]');function draw(){list.replaceChildren();for(const item of directory.universities){const p=document.createElement('p');p.textContent=item.name;list.append(p)}}
  panel.querySelector('form').onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;try{await api('/directory.php',{action:'add',name:f.elements.namedItem('name').value});f.reset();await refreshDirectory();draw();toast('University added')}catch(err){toast(err.message)}finally{b.disabled=false}};
  refreshDirectory().then(()=>{if(panel.isConnected)draw()});
 }
 dash=function(...args){const r=oldDash(...args);if(section==='Ambassador management'){syncUniversities();refreshDirectory()}adminPanel();return r};
 // Keep the manual text option usable when a directory request fails.
 document.addEventListener('DOMContentLoaded',refreshDirectory,{once:true});
})();
