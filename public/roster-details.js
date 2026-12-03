'use strict';
(function(){
 const root=document.querySelector('#app');if(!root)return;
 const create=(tag,cls,text)=>{const node=document.createElement(tag);if(cls)node.className=cls;if(text!==undefined)node.textContent=String(text??'');return node};
 const add=(parent,tag,cls,text)=>{const node=create(tag,cls,text);parent.append(node);return node};
 const safeImage=url=>typeof url==='string'&&/^\/api\/evidence\?type=(player|receipt|replacement)&id=[A-Za-z0-9-]+$/.test(url);
 const details=(parent,label,value)=>{const d=add(parent,'div');add(d,'small','',label);add(d,'span','',value??'—')};
 const panel=(p,title)=>{const x=add(p,'section','roster-panel');add(x,'h3','',title);return x};
 const badge=(p,text,ok)=>add(p,'span','rs-badge'+(ok?'':' pending'),text);
 function image(parent,url,cls,alt){if(!safeImage(url))return false;const img=add(parent,'img',cls);img.src=url;img.alt=alt;img.loading='lazy';return true}
 function render(container,r,data){
  container.replaceChildren();
  const players=Array.isArray(r.players)?r.players:[],verified=players.filter(p=>p.verified).length,issued=players.filter(p=>p.serial).length;
  const sum=add(container,'div','roster-summary');for(const [k,v] of [['Total players',players.length],['Payment',r.payment||'Pending'],['Identity verified',verified+'/'+players.length],['Passes issued',issued+'/'+players.length]]){const card=add(sum,'div');add(card,'small','',k);add(card,'strong','',v)}
  const team=panel(container,'Team details'),g=add(team,'div','roster-detail-grid');
  details(g,'Team name',r.team?.name);details(g,'University',r.team?.university);details(g,'Sport',r.sport);details(g,'Registration ID',r.id);details(g,'Campus ambassador',r.team?.ambassador||'Not provided');details(g,'Registration fee','PKR '+Number(r.fee).toLocaleString());details(g,'Transaction ID',r.transaction);details(g,'Payment status',r.payment);if(r.paymentRemarks)details(g,'Finance remarks',r.paymentRemarks);
  if(safeImage(r.receipt)){add(team,'p','roster-note','Payment receipt');image(team,r.receipt,'roster-receipt','Payment receipt')}
  const roster=panel(container,'Complete team roster · '+players.length+' players');
  if(!players.length)add(roster,'p','roster-note','No player records found.');
  // Do not truncate, slice or paginate this detail view.
  players.forEach((p,i)=>{const row=add(roster,'div','roster-player');if(!image(row,p.photo,'roster-photo','Player photograph'))add(row,'div','roster-photo',String(i+1).padStart(2,'0'));const detail=add(row,'div');add(detail,'h4','',String(i+1).padStart(2,'0')+' · '+(p.name||'Player'));add(detail,'small','','CNIC: '+(p.cnic||'Restricted'));add(detail,'small','','Phone: '+(p.phone||'Restricted'));if(p.serial)add(detail,'small','','Pass serial: '+p.serial);const status=add(row,'div','roster-status');badge(status,p.verified?'Identity verified':'Identity pending',!!p.verified);badge(status,p.serial?'Pass issued':'Not issued',!!p.serial)});
  const issues=(data.issues||[]).filter(x=>x.regId===r.id);const ip=panel(container,'Issues · '+issues.length);if(!issues.length)add(ip,'p','roster-note','No issues recorded.');for(const i of issues){const div=add(ip,'p','');add(div,'strong','',i.category||'Issue');add(div,'span','', ' · '+(i.status||'Open'));if(i.description)add(div,'small','roster-note',' — '+i.description)}
  if(data.user?.role==='Super Admin'){const replacements=(data.replacements||[]).filter(x=>x.regId===r.id);const rp=panel(container,'Player replacements · '+replacements.length);if(!replacements.length)add(rp,'p','roster-note','No replacement requests.');for(const rr of replacements)add(rp,'p','', (rr.player?.name||'Replacement player')+' · '+(rr.status||'Pending')+' · '+(rr.reason||''))}
 }
 async function open(id,name){
  const modal=create('dialog','roster-dialog');modal.setAttribute('aria-label','Complete team details');const header=add(modal,'div','roster-header'),heading=add(header,'div');add(heading,'h2','',name);add(heading,'p','',id);const close=add(header,'button','','Close');close.type='button';close.addEventListener('click',()=>modal.close());const content=add(modal,'div','roster-container');add(content,'p','','Loading actual team records…');modal.addEventListener('close',()=>modal.remove(),{once:true});document.body.append(modal);modal.showModal();
  try{const res=await fetch('/api/staff',{cache:'no-store',credentials:'same-origin'});const data=await res.json();if(!res.ok)throw Error(data.error||'Unable to load team records');const r=data.registrations?.find(x=>x.id===id);if(!r)throw Error('Registration not found');if(modal.open)render(content,r,data)}catch(e){if(modal.open){content.replaceChildren();add(content,'p','',e.message)}}
 }
 function connect(){
  for(const table of root.querySelectorAll('table')){
   const headers=Array.from(table.querySelectorAll('thead th')).map(x=>x.textContent.trim().toLowerCase());
   const teamIndex=headers.findIndex(x=>['team','team name'].includes(x)),idIndex=headers.findIndex(x=>['registration id','id'].includes(x));
   if(teamIndex<0||idIndex<0||!headers.includes('sport')||!headers.includes('university'))continue;
   for(const row of table.querySelectorAll('tbody tr')){const cells=row.cells;if(!cells[teamIndex]||!cells[idIndex]||cells[teamIndex].querySelector('.team-roster-open'))continue;
    const id=cells[idIndex].textContent.trim(),name=cells[teamIndex].textContent.trim();if(!id||!name)continue;
    const b=create('button','team-roster-open',name);b.type='button';b.setAttribute('aria-label','View all players for '+name);b.addEventListener('click',()=>open(id,name));cells[teamIndex].replaceChildren(b);
   }
  }
 }
 // This replaces any older team-details link; include only roster-details.js.
 new MutationObserver(connect).observe(root,{childList:true,subtree:true});connect();
})();
