'use strict';
(function(){
 const root=document.querySelector('#app');
 if(!root)return;
 const icons={'Cricket':'🏏','Futsal':'⚽','Volleyball':'🏐','Basketball':'🏀','Arm Wrestling':'💪','Tug of War':'🪢','Snooker Singles':'🎱','Snooker Doubles':'🎱','Badminton Singles':'🏸','Badminton Doubles':'🏸','Ludo':'🎲','Table Tennis Singles':'🏓','Table Tennis Doubles':'🏓','Robot War':'🤖'};
 const order=Object.keys(icons);
 // The authoritative list, roster count, fee and availability come from MySQL.
 async function sync(){
  if(typeof sports==='undefined'||!Array.isArray(sports))return;
  try{
   const response=await fetch('/api/config',{cache:'no-store',credentials:'same-origin'});
   if(!response.ok)throw new Error('Unable to load sports configuration');
   const data=await response.json();
   if(!Array.isArray(data.sports)||!data.sports.length)return;
   const list=data.sports.filter(s=>s.name!=='Snooker'||s.open).sort((a,b)=>(order.indexOf(a.name)<0?999:order.indexOf(a.name))-(order.indexOf(b.name)<0?999:order.indexOf(b.name)));
   const items=list.map(s=>{const a=[icons[s.name]||'🏆',s.name,Number(s.players),s.fee===null?null:Number(s.fee)];a.open=!!s.open;return a});
   const selected=typeof chosen==='number'?sports[chosen]?.[1]:null;
   sports.splice(0,sports.length,...items);
   if(typeof chosen==='number'&&selected){let index=sports.findIndex(s=>s[1]===selected);chosen=Math.max(0,index)}
   if(root.querySelector('.hero')&&typeof home==='function')home();
   else if(typeof stage!=='undefined'&&stage===0&&root.querySelector('.stepper')&&typeof wizard==='function')wizard();
  }catch(error){console.warn('Sports update:',error.message);}
 }
 function updateDisplay(){
  if(typeof sports==='undefined'||!Array.isArray(sports))return;
  const cards=root.querySelectorAll('button.sport');
  cards.forEach((card,i)=>{const s=sports[i];if(!s)return;if(s.open===false){card.disabled=true;card.setAttribute('aria-disabled','true');const meta=card.querySelector('.fee');if(meta&&meta.textContent!=='Coming soon')meta.textContent='Coming soon'}});
  const count=sports.length;
  const countNum=root.querySelector('.stats strong');if(countNum&&countNum.textContent!==String(count))countNum.textContent=String(count);
  for(const b of root.querySelectorAll('.heading .tag')){if(/\d+ categories/i.test(b.textContent)){const expected='✦ '+count+' categories';if(b.textContent!==expected)b.textContent=expected}}
  const description=root.querySelector('.hero p');if(description&&description.textContent.includes('Twelve sports.'))description.textContent=description.textContent.replace('Twelve sports.',count+' sports.');
 }
 new MutationObserver(updateDisplay).observe(root,{childList:true,subtree:true});
 window.nutechRefreshSports=async()=>{await sync();updateDisplay()};
 window.nutechRefreshSports();
})();
