/* The two basket rims are drawn in different perspectives in the shop artwork.
   Plate coordinates are in the 1280 x 720 reference frame. */
window.StemRack=(()=>{
const pockets=[
 {offset:[760,100],paths:[
 'M78 140 Q79 115 106 111 Q118 86 154 83 Q166 62 196 65 Q229 49 258 68 Q294 36 334 60 Q364 54 388 74 Q427 67 444 108 L348 230 L327 259 Q295 239 263 253 Q220 203 182 207 L165 200 Q142 182 119 190 L99 174 Z',
 'M449 116 Q487 113 520 137 L525 244 Q483 237 436 268 Q393 243 348 270 L327 260Z',
 'M31 247 Q28 201 92 188 L104 210 L192 246 L129 320 Q92 287 67 299 Z',
 'M131 322 L194 244 Q264 288 390 322 Q444 330 464 328 Q488 344 455 391 Q425 387 395 415 Q359 399 324 408 L314 411 Q277 363 235 379 Q186 313 134 325Z'
 ],cells:[[0,264,171,120,0],[0,157,142,104,0],[0,350,126,107,0],[3,221,316,106,0],[1,451,200,118,0],[2,107,247,103,0],[3,345,352,101,0]]},
 {offset:[0,130],paths:[
 'M-9 53 Q25 39 74 72 Q130 43 177 92 Q255 75 256 143 L217 196 Q193 181 157 209 Q134 187 89 237 Q45 215 3 246 L-9 236Z',
 'M-8 296 Q115 273 243 198 Q309 218 288 258 L264 298 Q242 281 215 324 Q179 298 115 372 Q78 359 33 404 L-8 362Z'
 ],cells:[[0,75,170,91,0],[0,186,135,84,0],[0,21,105,62,0],[1,53,336,86,0],[1,139,293,81,0],[1,226,253,79,0],[0,122,113,75,0]]}
];
let serial=0;
function build(host,api){
 const NS='http://www.w3.org/2000/svg',svg=document.createElementNS(NS,'svg'),id='pocket'+(++serial);
 svg.setAttribute('aria-hidden','true');svg.classList.add('stem-rack');svg.setAttribute('preserveAspectRatio','none');
 host.querySelector('.tank-crop').after(svg);
 let channels=[];let model,active=[],vacant=[],counts=[],lastPose='';
 function draw(i,count){
   const [p,x,y,size]=model.cells[i],group=svg.querySelector('[data-kind="'+i+'"]');
   const positions=i===6&&model===pockets[0]?
     [[-.12,-.17,-5],[-.54,-.36,-14],[.61,.04,14],[-.43,.055,-11],[.28,-.075,6],[.02,.24,2]]:
     [[0,0,0],[.3,-.25,16],[0,-.37,2],[-.32,-.21,-16],[.29,.13,12],[-.18,.23,-4]];
   const slots=active[i],total=Math.max(6,...slots.map(v=>v+1)),cols=Math.ceil(Math.sqrt(total*1.25)),rows=Math.ceil(total/cols);
   group.replaceChildren();
   slots.map(k=>{
     const [dx,dy,a]=total<=6?positions[k]:[((k%cols+.5)/cols-.5)*.94,(Math.floor(k/cols)+.5)/rows-.65,((k%cols)/(cols-1)-.5)*27];
     return {k,dx,dy,a}
   }).sort((a,b)=>a.dy-b.dy).forEach(({k,dx,dy,a})=>{
     const fx=x+dx*size,fy=y+dy*size,w=size*(i<2?.59:.63)*Math.min(1,3/cols);
     const stem=document.createElementNS(NS,'g');stem.dataset.slot=k;
     stem.setAttribute('transform','translate('+fx+' '+fy+') rotate('+a+')');
     stem.innerHTML='<path d="M0 0 Q0 50 1 150" stroke="#86935c" stroke-width="'+Math.max(2,w*.1)+'"/><image preserveAspectRatio="none" href="'+ClayShopData.FLOWERS[i].img+'" x="'+(-w/2)+'" y="'+(-w*.51)+'" width="'+w+'" height="'+w*1.87+'"/>';
     group.append(stem)
   });
   counts[i]=count;
 }
 function layout(guest,compact,wide){
  const pose=[guest,compact,wide].join();if(pose===lastPose)return;lastPose=pose;
  model=pockets[guest?1:0];
  const [x,y]=model.offset;
  svg.setAttribute('viewBox',compact?'780.8 136.8 499.2 460.8':'0 0 1280 720');
  const trans=wide?'translate(549 152) scale(.49 .45)':'translate('+x+' '+y+')';
  svg.innerHTML=`<defs><linearGradient id="${id}shade" x2="0" y2="1"><stop stop-color="#f5ba98"/><stop offset=".28" stop-color="#e4a57c"/><stop offset=".72" stop-color="#b77d5c"/><stop offset="1" stop-color="#885439"/></linearGradient>
   <pattern id="${id}knit" width="7" height="8" patternUnits="userSpaceOnUse"><path d="M0 0L3 5L6 0" fill="none" stroke="#ffebc9" stroke-opacity=".11" stroke-width="1.5"/></pattern></defs>
   <g transform="${trans}">${model.paths.map((d,j)=>`<clipPath id="${id}c${j}"><path d="${d}"/></clipPath><g clip-path="url(#${id}c${j})"><path fill="url(#${id}shade)" d="${d}"/><path fill="url(#${id}knit)" d="${d}"/>${[2,6,1,0,5,4,3].filter(k=>model.cells[k][0]===j).map(k=>'<g data-kind="'+k+'"></g>').join('')}</g>`).join('')}</g>`;
  const ns='http://www.w3.org/2000/svg';
  channels=Array.from(svg.querySelectorAll('g[clip-path]'),(bin,j)=>{
   const bounds=bin.firstElementChild.getBBox();
   const layer=document.createElementNS(ns,'g');
   layer.setAttribute('transform','translate('+bounds.x+' '+bounds.y+') scale('+bounds.width/100+' '+bounds.height/100+')');
   layer.innerHTML='<g class="basin-depth"><path fill="#7dcac9" opacity=".63" d="M0 0H100V105H0Z"/><path fill="#c6f9f4" opacity=".65" d="M0 0Q22 -3 50 0T100 0V4Q75 7 50 4T0 4Z"/><path d="M0 0Q22 -3 50 0T100 0" fill="none" stroke="#fffdf3" stroke-width="1.3"/><path d="M8 8q10 -2 18 0m28 5q10 3 22 -1" stroke="#fff" stroke-width="1.2" opacity=".68" fill="none"/></g><path class="water-jet" d="M52 7V100" stroke="#bce9ef" opacity=".67" stroke-width="2.4"/><path class="fill-thread" d="M52 7V100" stroke="#e2ffff" stroke-linecap="round" stroke-width=".65" opacity=".84"/><g class="fill-nozzle"><rect x="42" y="4" width="20" height="8" rx="4" fill="#fff1d4"/><rect x="44" y="5" width="16" height="5" rx="2.5" fill="#87adbf"/></g>';
   bin.insertBefore(layer,bin.querySelector('[data-kind]'));
   return layer
  });
  counts.forEach((n,i)=>draw(i,n))
 }
 function update(i,n,chosen){
   if(counts[i]===n)return;
   const slots=active[i] ||= [];
   const holes=vacant[i] ||= [];
   if(n<slots.length&&slots.includes(chosen))holes.push(...slots.splice(slots.indexOf(chosen),1));
   while(slots.length>n)holes.push(slots.pop());
   while(slots.length<n){let k=holes.pop()??0;while(slots.includes(k))k++;slots.push(k)}
   draw(i,n)
 }
 function point(i,k){
   const g=svg.querySelector('[data-kind="'+i+'"] [data-slot="'+k+'"]');
   if(!g)return;
   const mat=g.getScreenCTM();return mat?[mat.e,mat.f]:null;
 }
 function near(i,x,y){
   const a=active[i];if(!a?.length)return {};
   let best=Infinity,selected;
   for(const k of a){const xy=point(i,k);if(!xy)continue;const d=Math.hypot(x-xy[0],y-xy[1]);const unit=svg.querySelector('[data-kind="'+i+'"] [data-slot="'+k+'"] image').getBoundingClientRect().width;const rank=d<unit*.32? -xy[1]:d;if(rank<best){selected={k,xy};best=rank}}
   return selected||{}
 }
 function depth(level){
  channels.forEach(layer=>{
   layer.firstElementChild.setAttribute('transform','translate(0 '+(102-level*49)+')');
   layer.querySelectorAll(".fill-thread,.water-jet").forEach(jet=>jet.setAttribute("d","M52 7V"+(102-level*49)))
  })
 }
 return {layout,update,near,depth,latest:i=>point(i,active[i]?.at(-1))}
}
return build
})();
