'use strict';
// OPTIONAL V6 catalogue extension. Load immediately after arena.js.
(function(){
  if(typeof eventGroups==='undefined'||typeof arenaIcons==='undefined'){
    console.warn('Art & Painting: arena.js must load before art-painting.js');
    return;
  }
  const arts=['Abstract Painting','Whimsical Art','Nature Art','Self-Awareness Painting','Black and White Painting','Heritage Painting','Live / Moment Painting'];
  const allArts=['Art Competition',...arts];
  for(const name of Object.keys(eventGroups)){
    if(name!=='Art & Painting')eventGroups[name]=eventGroups[name].filter(event=>!allArts.includes(event));
  }
  eventGroups['Art & Painting']=allArts;
  Object.assign(arenaIcons,{'Abstract Painting':'🎨','Whimsical Art':'✨','Nature Art':'🌿','Self-Awareness Painting':'🪞','Black and White Painting':'🖌️','Heritage Painting':'🏛️','Live / Moment Painting':'🖼️','Art Competition':'🎨'});
})();
