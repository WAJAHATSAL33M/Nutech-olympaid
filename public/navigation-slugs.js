'use strict';
(function(){
 const root=document.querySelector('#app');if(!root)return;
 const registerSteps=['sport-selection','team-information','players','payment'];
 const slug=s=>String(s).toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 let pending=location.hash.startsWith('#/')?location.hash:null,trackBoot=location.hash.startsWith('#track='),applying=false,lastPath=null,staffTarget=null;
 function currentPath(){
  if(root.querySelector('.dashboard')&&typeof section!=='undefined')return '#/staff/'+slug(section);
  if(root.querySelector('.login'))return '#/staff/login';
  if(root.querySelector('.stepper')&&typeof stage!=='undefined')return '#/register/'+(registerSteps[stage]||registerSteps[0]);
  const title=root.querySelector('main h1,main h2')?.textContent?.trim()||'';
  if(title==='Represent your campus.'||title==='Application received')return '#/ambassador/apply';
  if(title==='Registration received!')return '#/registration-confirmation';
  if(title==='Registration tracking'||title==='Track registration')return location.hash.startsWith('#track=')?location.hash:'#/track-registration';
  if(title==='Player replacement request')return '#/player-replacement';
  if(root.querySelector('.hero'))return '#/home';
  return null;
 }
 function findSection(path){let names=typeof sections!=='undefined'?[...sections,'Account']:[];return names.find(n=>slug(n)===path)}
 function route(hash){
  if(hash.startsWith('#track=')){if(typeof regId!=='undefined'&&typeof trackingKey!=='undefined'&&typeof track==='function'){let [id,key]=hash.slice(7).split(':');regId=decodeURIComponent(id||'');trackingKey=key||'';track()}return}
  const parts=hash.replace(/^#\//,'').split('/');
  if(parts[0]==='staff'){
   if(parts[1]==='login'){if(typeof login==='function')login();return}
   const dest=findSection(parts[1]);if(typeof staffData!=='undefined'&&staffData?.user&&typeof go==='function'){if(dest)go(dest);return}
   staffTarget=dest||'Overview';if(typeof login==='function')login();return;
  }
  if(parts[0]==='ambassador'){ambassadorApply();return}
  if(parts[0]==='register'){
   // A later step requires an in-memory registration started from this tab.
   // Direct links without an active draft always start at sport selection.
   if(root.querySelector('.stepper')&&typeof stage!=='undefined'&&typeof wizard==='function'){
    let target=registerSteps.indexOf(parts[1]);if(target>=0&&target<=stage){if(typeof saveForm==='function')saveForm();stage=target;wizard();return}
   }
   if(typeof start==='function')start();return;
  }
  if(parts[0]==='track-registration'){if(typeof track==='function')track();return}
  if(parts[0]==='player-replacement'&&typeof currentTrack!=='undefined'&&currentTrack&&typeof replacement==='function'){replacement();return}
  if(typeof home==='function')home();
 }
 function sync(){
  if(applying)return;let path=currentPath();if(!path)return;if(trackBoot&&root.querySelector('.hero'))return;trackBoot=false;
  if(pending&&root.querySelector('.hero')){const next=pending;pending=null;applying=true;try{route(next)}finally{applying=false}path=currentPath()||path}
  if(staffTarget&&root.querySelector('.dashboard')&&typeof go==='function'){const dest=staffTarget;staffTarget=null;applying=true;try{go(dest)}finally{applying=false}path=currentPath()||path}
  if(location.hash.startsWith('#track=')&&path==='#/track-registration'){lastPath=location.hash;return}
  if(path!==lastPath){const first=lastPath===null;lastPath=path;if(location.hash!==path){history[first?'replaceState':'pushState'](null,'',path)}}
 }
 window.addEventListener('popstate',()=>{applying=true;try{route(location.hash||'#/home')}finally{applying=false;lastPath=currentPath()||null;if(lastPath&&location.hash!==lastPath)history.replaceState(null,'',lastPath)}});
 new MutationObserver(sync).observe(root,{childList:true,subtree:true});sync();
})();
