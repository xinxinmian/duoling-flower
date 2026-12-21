(()=>{
 const cat=document.getElementById('shop-cat-stage');
 const sprite=document.createElement('span');
 sprite.className='malt-pose';cat.append(sprite);
 cat.classList.add('roaming');
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 // In the story, let the same kitten pad in and settle on her paws.
 document.addEventListener('malt-story',event=>{
  const actor=event.target;
  if(reduce.matches||actor.classList.contains('malt-arrived'))return;
  actor.classList.add('malt-arrived');
  const paw=sprite.cloneNode();paw.style.setProperty('--dir',1);actor.append(paw);
  let n=0;
  const step=()=>{
   const f=n++%4;paw.style.backgroundPosition=(f%3)*50+'% '+(f<3?0:100)+'%';
  };
  step();
  const anim=setInterval(()=>{
   if(!actor.isConnected||n===12){clearInterval(anim);paw.remove();return}
   step();
  },130);
 });
})();
