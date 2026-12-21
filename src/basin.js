/* Shared controls over the stitched flower pockets. Coordinates follow the two camera plates. */
window.BayBasin=(()=>{
 const list=ClayShopData.FLOWERS;
 const right=[[.815,.39],[.716,.34],[.87,.297],[.768,.58],[.95,.439],[.68,.48],[.865,.647]];
 const left=[[.068,.414],[.15,.39],[.021,.32],[.045,.639],[.105,.606],[.177,.532],[.098,.317]];
 const $=s=>document.querySelector(s);
 function flight(node,i,back=false,origin=null,anchor=null){
   const r=node.getBoundingClientRect(),img=new Image();
   img.src=list[i].img;img.className='bloom-flight';
   (node.closest('dialog')||document.body).append(img);
   const [x,y]=anchor||[r.left+r.width/2,r.top+r.height/2];
   const dest=origin||[innerWidth*.5,innerHeight*.52];
   const frames=[[x,y,.35],[(x+dest[0])/2,Math.min(y,dest[1])*.64,.92],[...dest,.65]];
   img.animate((back?frames.reverse():frames).map(([x,y,s],k)=>({transform:'translate('+x+'px,'+y+'px) translate(-50%,-35%) rotate('+(k===1?-18:3)+'deg) scale('+s+')'})),{duration:550,easing:'ease-in-out'}).onfinish=()=>img.remove();
 }
 function mount(parent,p,api){
   const host=document.createElement('div');host.className='bay-tank';
   host.innerHTML='<div class="tank-crop"></div><div class="tank-controls"><button type="button" class="tank-pump" aria-label="为贝壳花槽换水"></button></div>';
   parent.append(host);
   const rack=StemRack(host,api);let chosen;
   const pump=host.querySelector('.tank-pump');
   const dots=list.map((f,i)=>{
    const b=document.createElement('button');b.type='button';b.className='tank-flower';b.setAttribute('aria-label','取出'+f.name);b.title=f.name;
    b.innerHTML='<span></span>';host.append(b);
    let start,hit;
    b.onpointerdown=e=>{start=[e.clientX,e.clientY];hit=rack.near(i,...start);b.setPointerCapture(e.pointerId)};
    b.onpointercancel=()=>start=null;
    b.onpointerup=e=>{if(!start)return;const d=Math.hypot(e.clientX-start[0],e.clientY-start[1]);start=null;
      if(d>12){b.dragged=true;setTimeout(()=>b.dragged=false,300);if(Math.abs(e.clientX-innerWidth*.5)<innerWidth*.25)take([e.clientX,e.clientY])}};
    function take(pos){chosen={i,k:hit?.k};if(api.pick(i)!==false)flight(b,i,false,pos,hit?.xy);chosen=hit=null}
    b.onclick=()=>{if(!b.dragged)take()};
    return b;
   });
   let timer=0,level=(p.water??3)/3;
   function layout(){
    const morning=!!api.prep, guest=!morning&&document.documentElement.dataset.view==='guest';
    const w=parent.clientWidth,h=parent.clientHeight;
    const wide=!morning&&document.documentElement.dataset.view==='wide';
    const compact=w/h<1.58||w/h>2.15;
    rack.layout(guest&&!compact,compact,wide&&!compact);rack.depth(level);host.classList.toggle('wide-rack',wide&&!compact);
    host.classList.toggle('compact',compact);host.classList.toggle('reverse',guest&&!compact);
    const width=morning||wide?w:Math.max(w,h*16/9),height=wide?Math.min(h,w*.75):morning?h:width*9/16;
    Object.assign(host.style,compact?{width:'',height:'',left:'',top:''}:{width:width+'px',height:height+'px',left:(w-width)*(guest?.36:.5)+'px',top:(h-height)*(wide?.32:.5)+'px'});
    dots.forEach((b,i)=>{
      let [x,y]=(guest&&!compact?left:right)[i];
      if(wide&&!compact){x=(549+(x*1280-760)*.49)/1280;y=(152+(y*720-100)*.45)/720}
      b.classList.toggle('small-pocket',i===2||i===6&&guest&&!compact);b.classList.toggle('rose-pocket',i===6&&!guest&&!wide&&!compact);
      b.style.left=(compact?(x-.61)/.39:x)*100+'%';b.style.top=(compact?(y-.19)/.64:y)*100+'%';
    });
   }
   function update(){
    showLevel();
    dots.forEach((b,i)=>{
      const value=api.count(i);
      const n=api.visible?api.visible(i):value;
      rack.update(i,n,chosen?.i===i?chosen.k:null);
      b.firstChild.textContent=value;b.disabled=value===0||value==='✓';b.classList.toggle('marked',value==='•');
    });
   }
   function showLevel(){
    const mode=host.dataset.flow;
    host.style.setProperty('--level',Math.round(level*100)+'%');
    rack.depth(level);
    pump.setAttribute('aria-busy',String(mode==='drain'||mode==='fill'));
    pump.setAttribute('aria-label',mode==='drain'?'正在排水':mode==='fill'?'正在注水':'为贝壳花槽换水');
   }
   function cycle(){
    if(timer||!host.isConnected||api.busy?.())return;
    if(!p.rinseAt){p.rinseAt=Date.now();p.rinseStart=level}
    const initial=p.rinseStart??level,drain=initial*1450;
    function frame(){
     if(!host.isConnected)return;
     const t=Math.max(0,Date.now()-p.rinseAt);
     host.dataset.flow=t<drain?'drain':'fill';
     level=t<drain?initial*(1-t/drain):Math.min(1,(t-drain)/2300);
     if(level===1&&t>=drain){
      timer=0;host.dataset.flow='ready';p.water=3;p.rinsed=true;
      delete p.rinseAt;delete p.rinseStart;showLevel();api.changed();return
     }
     showLevel();timer=setTimeout(frame,42)
    }
    frame()
   }
   pump.onclick=()=>{if(!timer&&!api.busy?.()){cycle();api.started?.()}};
   const observer=new ResizeObserver(layout);observer.observe(parent);
   addEventListener('camera-change',layout);layout();update();
   if(p.rinseAt||api.auto||(!api.prep&&level<1))cycle();
   return {update,dots,pump,flight:(i,back)=>flight(dots[i],i,back,null,rack.latest(i)),dispose(){clearTimeout(timer);observer.disconnect();removeEventListener('camera-change',layout);host.remove()}};
 }
 let studio,source;
 function sync(p,stock,save,hint,play){
   if(p!==source){studio?.dispose();source=p;
    studio=mount($('#studio-view'),p,{
      count:i=>stock()[list[i].id]||0,
      changed(){play();save()},hint,
      pick(i){
       const f=list[i],before=stock()[f.id];
       if(!before)return false;
       const slot=$('#flower-tray [data-fid="'+f.id+'"]');
       slot?.click();return stock()[f.id]<before;
      }
    });
   }
   studio.update();
 }
 function putBack(id){const i=list.findIndex(f=>f.id===id);if(i>=0&&studio)studio.flight(i,true)}
 return {mount,sync,putBack}
})();
