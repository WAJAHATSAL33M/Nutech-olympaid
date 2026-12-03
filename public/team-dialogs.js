'use strict';
(function(){
 if(typeof dash!=='function'||typeof action!=='function'||typeof esc!=='function')return;
 const activeDialog=()=>document.querySelector('dialog.team-modal[open]');
 function modal({title,eyebrow='SPORTS HQ · ACTION REQUIRED',message='',body='',submit='Confirm',secondary='Cancel',danger=false,form=false,info=false}){
  return new Promise(resolve=>{
   if(activeDialog()){resolve(null);return}
   const d=document.createElement('dialog');d.className='team-modal';d.setAttribute('aria-label',title);
   d.innerHTML='<header class="tm-header"><div><small>'+esc(eyebrow)+'</small><h2>'+esc(title)+'</h2>'+(message?'<p>'+esc(message)+'</p>':'')+'</div><button type="button" class="tm-close" aria-label="Close">×</button></header><form class="tm-body">'+body+'<div class="tm-actions"><button type="button" class="secondary tm-cancel">'+esc(info?'Close':secondary)+'</button>'+(info?'':'<button type="submit" class="tm-confirm '+(danger?'tm-danger':'')+'">'+esc(submit)+' →</button>')+'</div></form>';
   document.body.append(d);let result=null;const f=d.querySelector('form');
   d.querySelector('.tm-close').onclick=()=>d.close();d.querySelector('.tm-cancel').onclick=()=>d.close();
   f.onsubmit=e=>{e.preventDefault();result=Object.fromEntries(new FormData(f));d.close()};
   d.addEventListener('close',()=>{d.remove();resolve(result)},{once:true});
   d.showModal();
  });
 }
 const confirmAction=(title,message,submit='Confirm',danger=false)=>modal({title,message,submit,danger});
 const snapshot=()=>{const r=staffData?.registrations.find(x=>x.id===selectedReg);return {r,p:r?.players.find(x=>x.id===selectedPlayer)}};
 async function selectParticipant(r,p){
  if(dirty&&await confirmAction('Discard unsaved changes?','Your current verification checks or serial number have not been saved.','Switch participant')===null)return;
  selectedReg=r;selectedPlayer=p;dash();document.querySelector('#desk-current')?.scrollIntoView({behavior:'smooth',block:'start'});
 }
 if(typeof deskSelect==='function')deskSelect=selectParticipant;
 if(typeof selectRosterPlayer==='function')selectRosterPlayer=function(id){return selectParticipant(selectedReg,id)};
 if(typeof openNameMatch==='function')openNameMatch=function(r,p){lookupMatch=p;return selectParticipant(r,p)};
 if(typeof paymentAction==='function')paymentAction=async function(status){
  const {r}=snapshot();if(!r)return;const remarks=document.querySelector('#remarks')?.value||'';
  if(await confirmAction(status+' payment?',r.team.name+' · '+r.sport+' · PKR '+r.fee,status==='Verified'?'Approve payment':status+' payment',status!=='Verified')!==null)await action({action:'payment',regId:r.id,status,remarks});
 };
 if(typeof verifyAction==='function')verifyAction=async function(e){
  e.preventDefault();const {r,p}=snapshot();if(!r||!p)return;const checks=[...e.target.querySelectorAll('input')].map(x=>x.checked);
  if(checks.length!==3||!checks.every(Boolean))return toast('Complete all three identity checks.');
  if(await confirmAction('Verify participant identity?',p.name+' · '+r.team.name+' · '+r.sport,'Mark verified')!==null)await action({action:'verify',regId:r.id,playerId:p.id,checks});
 };
 if(typeof issueAction==='function')issueAction=async function(e){
  e.preventDefault();const f=e.target,serial=f.elements.namedItem('serial').value.trim(),{r,p}=snapshot();
  if(!r||!p||!serial)return toast('Select an eligible player and enter the pass serial.');
  const answer=await modal({eyebrow:'DESK 02 · PASS ISSUANCE',title:'Confirm physical pass issuance',message:'Check the selected participant and serial number before recording issuance.',submit:'Issue pass',body:'<div class="tm-person"><strong>'+esc(p.name)+'</strong><span>'+esc(r.team.name+' · '+r.sport)+'</span><span>Pass serial: <b>'+esc(serial)+'</b></span></div>'});
  if(answer!==null)await action({action:'issue',regId:r.id,playerId:p.id,serial});
 };
 if(typeof resolveIssue==='function')resolveIssue=async function(id){
  const answer=await modal({eyebrow:'ISSUE MANAGEMENT',title:'Resolve verification issue',message:'Document the resolution before closing this issue.',submit:'Resolve issue',body:'<label>Resolution details *<textarea name="resolution" required maxlength="1000" placeholder="Explain how the issue was resolved."></textarea></label>'});
  if(answer&&answer.resolution.trim())await action({action:'resolve',id,resolution:answer.resolution.trim()});
 };
 if(typeof replacementDecision==='function')replacementDecision=async function(id,status){
  const answer=await confirmAction(status==='Approved'?'Approve player replacement?':'Reject player replacement?',status==='Approved'?'The existing participant will be replaced and identity verification will be reset.':'The replacement request will be rejected.',status==='Approved'?'Approve replacement':'Reject replacement',status!=='Approved');
  if(answer!==null)await action({action:'replacement',id,status});
 };
 if(typeof ambassadorStatus==='function')ambassadorStatus=async function(code,status){
  if(await confirmAction(status==='Active'?'Activate ambassador?':'Deactivate ambassador?',status==='Active'?'Their referral link will become available.':'Their referral link will no longer accept new referrals.',status==='Active'?'Activate':'Deactivate',status!=='Active')!==null)await action({action:'ambassador-status',code,status});
 };
 if(typeof toggleStaff==='function')toggleStaff=async function(username,active){
  if(await confirmAction(active?'Activate staff account?':'Deactivate staff account?',username+(active?' will be able to sign in.':' will lose access and existing sessions will be revoked.'),active?'Activate':'Deactivate',!active)!==null)await action({action:'staff-status',username,active});
 };
 if(typeof resetStaffPassword==='function')resetStaffPassword=async function(e){
  e.preventDefault();const f=e.target,username=f.elements.namedItem('username').value,password=f.elements.namedItem('password').value;
  if(await confirmAction('Reset staff password?',username+' will need to use the new password and all existing sessions will be revoked.','Reset password',true)!==null)await action({action:'staff-reset',username,password});
 };
 if(typeof refreshNow==='function')refreshNow=async function(){
  if(dirty&&await confirmAction('Refresh live records?','Unsaved form changes will be discarded.','Refresh records')===null)return;
  liveRefresh(true);
 };
 async function copyWithDialog(link,label){
  try{await navigator.clipboard.writeText(link);toast(label+' copied')}
  catch{await modal({title:label,eyebrow:'PRIVATE LINK',message:'Copy the link below. Keep private tracking links secure.',info:true,body:'<label>Link<input readonly value="'+esc(link)+'" onfocus="this.select()"></label>'})}
 }
 if(typeof copyTrack==='function')copyTrack=function(){if(!trackingKey)return toast('No tracking link yet');return copyWithDialog(trackLink(),'Tracking link')};
 if(typeof copyLink==='function')copyLink=function(link){return copyWithDialog(link,'Link')};
 // Branded roster dialog for both staff desks. The selected registration is already
 // in the role-filtered staff snapshot; no additional personal information is fetched.
 async function openDeskRoster(){
  const {r}=snapshot();if(!r)return toast('Select a registration first.');
  const total=r.players.length,verified=r.players.filter(p=>p.verified).length,issued=r.players.filter(p=>p.serial).length;
  const d=document.createElement('dialog');d.className='team-modal tm-roster';d.setAttribute('aria-label','Complete team roster');
  const rowHTML=r.players.map((p,i)=>{
   const state=typeof deskState==='function'?deskState(r,p):p.serial?'issued':p.verified?'ready':'pending';
   const labels={issued:'Pass issued',ready:'Verified / ready',pending:'Identity pending',blocked:'Blocked',payment:'Payment pending'};
   const picture=typeof validImage==='function'&&validImage(p.photo)?'<img src="'+esc(p.photo)+'" alt="" loading="lazy">':'<span class="tm-avatar">'+String(i+1).padStart(2,'0')+'</span>';
   return '<button type="button" class="tm-player-row" data-player-index="'+i+'">'+picture+'<span><strong>'+esc(p.name)+'</strong><small>'+esc(p.cnic||'Restricted')+'</small></span><span class="tag '+(['ready','issued'].includes(state)?'':'pending')+'">'+esc(labels[state]||state)+'</span><span class="tm-arrow">→</span></button>'
  }).join('');
  d.innerHTML='<header class="tm-header"><div><small>SPORTS HQ · COMPLETE TEAM</small><h2>'+esc(r.team.name)+'</h2><p>'+esc(r.team.university+' · '+r.sport+' · '+r.id)+'</p></div><button type="button" class="tm-close" aria-label="Close">×</button></header><div class="tm-body"><div class="tm-metrics"><div><small>Players</small><strong>'+total+'</strong></div><div><small>Verified</small><strong>'+verified+'/'+total+'</strong></div><div><small>Passes</small><strong>'+issued+'/'+total+'</strong></div></div><p>Payment: '+esc(r.payment)+'</p><h3>Select participant</h3><div class="tm-roster-list">'+(rowHTML||'<p>No players found.</p>')+'</div><div class="tm-actions"><button type="button" class="secondary tm-cancel">Close</button></div></div>';
  document.body.append(d);d.querySelector('.tm-close').onclick=()=>d.close();d.querySelector('.tm-cancel').onclick=()=>d.close();d.addEventListener('close',()=>d.remove(),{once:true});
  d.querySelectorAll('[data-player-index]').forEach(b=>b.onclick=()=>{const p=r.players[Number(b.dataset.playerIndex)];d.close();if(p)selectParticipant(r.id,p.id)});
  d.showModal();
 }
 const originalLookup=lookupTeam;lookupTeam=async function(e){const previous=lookupMatch;await originalLookup(e);if(section==='Player verification'&&lookupMatch&&lookupMatch!==previous&&!document.querySelector('dialog[open]'))openDeskRoster()};
 function addRosterButton(){
  if(!app.querySelector('.dashboard')||!['Player verification','Pass issuance'].includes(section))return;
  const panel=app.querySelector('#desk-current');if(!panel||panel.querySelector('.tm-open-roster'))return;
  const {r}=snapshot();if(!r)return;
  const b=document.createElement('button');b.type='button';b.className='light tm-open-roster';b.textContent='View complete team roster · '+r.players.length+' players';b.onclick=openDeskRoster;
  const roster=panel.querySelector('.quick-roster');if(roster)roster.before(b);else panel.prepend(b);
 }
 const oldDash=dash;dash=function(...args){const v=oldDash(...args);addRosterButton();return v};
 addRosterButton();
})();
