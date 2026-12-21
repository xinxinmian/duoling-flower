window.BayMorning=(()=>{
 const flowers=ClayShopData.FLOWERS;
 const fresh=()=>({stage:0,water:3,cleaned:[],leaves:0,open:false});
 function drawLeaf(c,t){
   c.save();c.translate(t.drawX+t.stemW*.5,t.drawY+t.stemH*.78);c.scale(t.stemH/100,t.stemH/100);
   c.shadowBlur=0;c.shadowOffsetY=0;
   const g=c.createLinearGradient(-21,-13,-12,1);g.addColorStop(0,'#b9c989');g.addColorStop(.6,'#79965c');g.addColorStop(1,'#567041');
   c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-7,-15,-19,-13,-29,-14);c.bezierCurveTo(-24,-3,-14,3,0,0);c.fill();
   c.lineWidth=.6;c.strokeStyle='#e1e3b4';c.setLineDash([1,.6]);c.beginPath();c.moveTo(0,0);c.lineTo(-26,-12);c.stroke();c.restore();
 }
 const steps=['拆开花束','整捆去刺','整捆摘叶','斜剪花茎','倒掉旧水','换上清水','让花醒来','花束归篮','准备迎客'];
 const shear=`<svg viewBox="0 0 160 86" aria-label="花艺剪"><g stroke-linejoin="round" stroke-width="3">
<g class="jaw"><path d="M48 57L78 40L153 17Q142 41 80 46L52 65Z" fill="#f5d58c" stroke="#bc883e"/><ellipse cx="30" cy="63" rx="24" ry="15" fill="none" stroke="#678eaa" stroke-width="10"/></g>
<g class="jaw"><path d="M48 29L78 46L153 69Q142 45 80 40L52 21Z" fill="#fff2c5" stroke="#ac793a"/><ellipse cx="30" cy="23" rx="24" ry="15" fill="none" stroke="#91b4cc" stroke-width="10"/></g>
<circle cx="79" cy="43" r="6" fill="#fff2bf" stroke="#ad7942"/></g></svg>`;
 let ac;
 function sound(opts,notes){
  if(opts.muted||!window.AudioContext)return;
  ac ||= new AudioContext();ac.resume();
  notes.forEach((f,i)=>{let a=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.115;a.frequency.value=f;
   a.connect(g).connect(ac.destination);g.gain.setValueAtTime(.085*(opts.sfxVol??.8),t);g.gain.exponentialRampToValueAtTime(.0001,t+.48);a.start(t);a.stop(t+.5)});
 }
 function run(p,opts,save,done,stock={}){
  const box=document.createElement('dialog');box.id='morning';box.setAttribute('aria-label','清晨备花');document.body.append(box);
  let tank,busy=false,drag,reminder;
  const qty=n=>stock[flowers[n].id]??(Object.keys(stock).length?0:6);
  const order=[6,0,1,2,3,4,5].filter(n=>qty(n)>0);
  // 练习只取一捆。旧存档已摆上桌的花仍按原数量处理。
  const single=p.stage<3&&!p.cleaned?.length||p.practice!=null;
  if(single&&order.length){
    p.practice=order.includes(p.practice)?p.practice:order.includes(p.kind)?p.kind:order[0];
    order.splice(0,order.length,p.practice);
    if(p.stage===2&&p.stripped){p.stage=3;p.stripped=false}
  }
  p.cleaned ||= [];
  p.scraps ||= [];
  function scatter(kind,count,animate=true){
   const start=p.scraps.length;
   const area=animate?get('.sweep-area'):null;
   for(let i=0;i<count;i++){
    const angle=(start+i)*2.4;
    const scrap={kind,x:10+Math.random()*45,y:17+Math.random()*53,a:Math.round(angle*57)};
    if(kind==='thorn'){scrap.x=[27,43,54][i];scrap.y=[43,61,30][i]}
    if(kind==='stem'){scrap.x=33+i*9;scrap.y=73+Math.random()*13}
    p.scraps.push(scrap);
    if(area){
     const node=piece(scrap);area.append(node);
     const dx=(50-scrap.x)*area.clientWidth/100,dy=((kind==='stem'?42:57)-scrap.y)*area.clientHeight/100;
     node.animate([{translate:dx+'px '+dy+'px',rotate:'0deg'},
       {translate:dx*.46+'px '+(dy*.5-area.clientHeight*.18)+'px',rotate:scrap.a*.55+'deg',offset:.42},
       {translate:'0 0',rotate:scrap.a+'deg'}],{duration:kind==='stem'?260:430,delay:35*i,fill:'backwards'});
    }
   }
  }
  function piece(v){
   const node=document.createElement('i');node.className='cut-piece '+v.kind;
   Object.assign(node.style,{left:v.x+'%',top:v.y+'%',rotate:v.a+'deg'});node.scrap=v;return node
  }
  if(!p.sweptClean&&!p.scraps.length&&p.stage>=4){scatter('stem',3,false);scatter('leaf',4,false)}
  function wipe(mat){
   const cloth=get('.wipe-cloth'),area=get('.sweep-area'),hint=get('.lesson');
   let last=null,changed=false;
   const update=()=>{get('header small').textContent=p.scraps.length?'开店前 · 还剩 '+p.scraps.length+' 处':'桌面已清理干净'};
   update();
   function move(e){
    if(!last||last.id!==e.pointerId)return;
    const r=area.getBoundingClientRect(),c=cloth.getBoundingClientRect();
    const x=Math.min(r.width,Math.max(0,e.clientX-r.left)),y=Math.min(r.height,Math.max(0,e.clientY-r.top));
    const dx=x-last.x,dy=y-last.y;
    cloth.style.left=x+'px';cloth.style.top=y+'px';
    if(Math.hypot(dx,dy)<1)return;
    for(const node of [...area.children]){
     const v=node.scrap;if(!v)continue;
     const u=v.x*r.width/100-last.x,w=v.y*r.height/100-last.y;
     const t=Math.max(0,Math.min(1,(u*dx+w*dy)/(dx*dx+dy*dy)));
     if(Math.hypot((u-t*dx)/(c.width*.62),(w-t*dy)/(c.height*.62))>1)continue;
     p.scraps.splice(p.scraps.indexOf(v),1);node.scrap=null;changed=true;
     node.animate([{opacity:1},{opacity:0,translate:dx*.25+'px '+dy*.25+'px',scale:.3}],170).onfinish=()=>node.remove();
    }
    last.x=x;last.y=y;update();
    if(!p.scraps.length){
     busy=true;last=null;p.sweptClean=true;save();learn('wipe');
     hint.textContent='抹布归位，可以翻牌迎客了';sound(opts,[659,830,988]);
     cloth.style.left=cloth.style.top='';box.classList.remove('wiping');box.classList.add('spotless');
     setTimeout(()=>{busy=false;render()},780);
    }
   }
   cloth.onpointerdown=e=>{
    if(last||busy||e.button!==0)return;
    const r=area.getBoundingClientRect(),c=cloth.getBoundingClientRect();
    last={id:e.pointerId,x:c.left+c.width/2-r.left,y:c.top+c.height/2-r.top};
    cloth.setPointerCapture(e.pointerId);box.classList.add('wiping');cloth.classList.remove('show-grip');
    hint.textContent='来回擦过碎叶、花刺和短茎';
   };
   cloth.onpointermove=move;
   cloth.onpointerup=e=>{move(e);release(e)};
   function release(e){
    if(!last||last.id!==e.pointerId)return;
    last=null;box.classList.remove('wiping');cloth.style.left=cloth.style.top='';
    if(changed){save();sound(opts,[580]);changed=false}
    hint.textContent='还有碎屑，拿起抹布擦过发亮的地方';
    area.classList.add('remaining');
   }
   cloth.onpointercancel=release;
   mat.onpointerdown=e=>{if(!cloth.contains(e.target))cloth.classList.add('show-grip')};
  }
  const remaining=()=>order.filter(n=>!p.cleaned.includes(n));
  const get=s=>box.querySelector(s);
  const img=(i,style='')=>`<img draggable="false" src="${flowers[i].img}" alt="${flowers[i].name}" style="${style}">`;
  p.returned ||= [];
  if(p.stage>=4&&p.stage<=6)p.stage=7;
  const sheaf=n=>Array.from({length:qty(n)},(_,k)=>{
   const total=qty(n),cols=Math.ceil(Math.sqrt(total*1.4)),rows=Math.ceil(total/cols);
   const row=Math.floor(k/cols),width=Math.min(cols,total-row*cols);
   const fan=(k%cols-(width-1)/2)*Math.min(21,64/cols);
   return img(n,'--fan:'+fan+'deg;--height:'+(100-30*row/Math.max(2,rows-1))+'%;--spread:'+Math.min(1,3/cols))
  }).join('');
  const packed=ids=>ids.map(j=>'<div class="stock-bundle" data-kind="'+j+'" aria-label="'+flowers[j].name+' '+qty(j)+' 枝">'+sheaf(j)+'<i></i></div>').join('');
  function returnBundles(){
   const msg=get('.lesson');
   box.querySelectorAll('.stock-bundle').forEach(node=>{
    const j=Number(node.dataset.kind),slot=tank.dots[j];
    const pos=order.indexOf(j);node.style.gridColumn=1+pos%4;node.style.gridRow=1+Math.floor(pos/4);
    let grip;
    const move=e=>{
     if(!grip||grip.id!==e.pointerId)return;
     const dx=e.clientX-grip.x,dy=e.clientY-grip.y;
     node.style.translate=dx+'px '+dy+'px';
     const positions=tank.dots.map(b=>b.getBoundingClientRect());
     const pad=18;
     const inside=(x,y)=>x>=Math.min(...positions.map(r=>r.left))-pad&&x<=Math.max(...positions.map(r=>r.right))+pad&&y>=Math.min(...positions.map(r=>r.top))-pad&&y<=Math.max(...positions.map(r=>r.bottom))+pad;
     grip.ok=Math.hypot(dx,dy)>18&&(inside(e.clientX,e.clientY)||inside(grip.cx+dx,grip.cy+dy));
     slot.classList.toggle('drop-ok',grip.ok);
    };
    node.onpointerdown=e=>{
     if(busy||drag||e.button!==0)return;
     if(!p.rinsed||p.rinseAt||p.water<3){msg.hidden=false;msg.textContent=p.rinseAt?'等圆钮变绿，就可以把花放回去':'先按花槽侧面的圆钮换水';return}
     const b=node.getBoundingClientRect();
     drag=grip={x:e.clientX,y:e.clientY,cx:b.left+b.width/2,cy:b.top+b.height/2,id:e.pointerId};
     node.setPointerCapture(e.pointerId);node.classList.add('carrying');slot.classList.add('receiving');
     msg.hidden=false;msg.textContent=flowers[j].name+' · '+qty(j)+' 枝，拖到花槽松手';
    };
    node.onpointermove=move;
    node.onpointerup=node.onpointercancel=e=>{
     if(!grip||grip.id!==e.pointerId)return;
     move(e);const ok=e.type==='pointerup'&&grip.ok;
     slot.classList.remove('drop-ok','receiving');drag=grip=null;
     if(!ok){node.classList.remove('carrying');node.style.translate='';msg.textContent='拖到右侧花槽，松手自动分格';return}
     busy=true;const b=node.getBoundingClientRect(),r=slot.getBoundingClientRect();
     const dx=r.left+r.width/2-b.left-b.width/2,dy=r.top+r.height/2-b.top-b.height/2;
     node.animate([{transform:'none'},{transform:'translate('+dx+'px,'+dy+'px) scale(.78)'}],{duration:220,easing:'ease-out',fill:'forwards'}).onfinish=()=>{
      p.returned.push(j);sound(opts,[494,659]);
      if(order.every(k=>p.returned.includes(k))){p.stage=8;learn(7)}
      save();busy=false;render();
     };
    }
   })
  }
  const tips=['向右拉开蝴蝶结 →','下拉橙柄钳，整捆去刺去叶','下拉橙柄钳，整捆去叶','沿虚线向右上剪 ↗','拿起花瓶，向左倾倒旧水','握住壶把，向左倾斜加水','把左边的花束拖到瓶口','花槽自动换水，水满后把花束移回','翻动右上角的小挂牌，开始营业'];
  let seen={};try{seen=JSON.parse(localStorage.getItem('bay.hands.v1')||'{}')||{}}catch{}
  const learn=key=>{seen[key]=(seen[key]||0)+1;try{localStorage.setItem('bay.hands.v1',JSON.stringify(seen))}catch{}};
  function render(){
   if(!box.isConnected)return;
   clearTimeout(reminder);tank?.dispose();drag=null;
   if(!order.length&&p.stage<8)p.stage=8;
   if(p.stage===1&&!order.includes(6))p.stage=2;
   if(p.stage===2&&!remaining().length)p.stage=3;
   if(p.stage===7&&order.every(k=>p.returned.includes(k)))p.stage=8;
   const s=p.stage,ready=s===2&&p.stripped;
   if(!remaining().includes(p.kind))p.kind=remaining()[0];
   const n=s===0?order[0]:s===1?6:p.kind,group=s===1||s===2;
   const key=ready?'carry':s,tip=ready?'钳子已归位，把花束移到左边托盘':tips[s];
   const washing=s===8&&p.scraps.length>0;
   const title=washing?'擦净工作台':group?flowers[n].name+' · '+qty(n)+' 枝':steps[s];
   const label=s===7?'已归位 '+p.returned.length+' / '+order.length+' 捆':ready?'收好这捆花':s===1?'整捆去刺':s===2?'整捆摘叶  '+(p.cleaned.length+1)+' / '+order.length:'清晨备花';
   box.dataset.stage=s;box.className='hands'+(washing?' wash-time':'')+(ready?' stripped':'');
   const companion=box.querySelector('#shop-cat-stage');
   if(companion)document.getElementById('lobby-view').append(companion);
   box.innerHTML=`<div class="awning"></div><div class="sign"><span class="shop-status">${s===8?'休息中':'营业前备花'}</span></div>
    <header><small>${label}</small><h2>${title}</h2><div class="lesson">${tip}</div></header>
    <div class="bench">
     ${s===2?'<aside class="supply"><div class="sorted-tray">'+packed(p.cleaned)+'</div><div class="crate">净花托盘</div></aside>':''}
     <div class="mat">
      <div class="sweep-area"></div>
      <div class="wipe-cloth" aria-label="清洁抹布" title="清洁抹布"><span>✿</span></div>
      <div class="pliers-rest" aria-hidden="true"><span>去刺 · 撸叶钳</span></div>
      <div class="stripper" title="去刺 · 撸叶钳"><i></i><b></b><em></em></div>
      ${s===3&&!single||s===7?'<div class="bundle-grid">'+packed(order.filter(j=>!p.returned.includes(j)))+'</div>':''}
      ${s<4?`
      ${s<3||s===3&&single?'<div class="bunch work sheaf">'+sheaf(s===3?p.practice:n)+'<i class="tie"></i></div>':''}
       ${s===0?'<div class="paper"></div><div class="knot">୨୧</div>':''}
       ${group&&!ready?'<div class="low-leaves"><i></i><i></i><i></i><i></i></div>':''}
       ${s===1?'<div class="rose-spines"><b></b><b></b><b></b></div>':''}
       ${s===3?'<div class="offcut"></div><div class="snip"><span>'+shear+'</span></div>':''}
       ${group||s===3?'<div class="motion-path" aria-hidden="true"></div>':''}`:
       ''}
     </div>
    </div>`;
   box.style.setProperty('--cut',1);
   box.classList.toggle('one-bundle',single);

   const needsWater=()=>!p.rinsed||p.water<3||!!p.rinseAt;
   function refresh(){
    if(s!==7)return;
    const need=needsWater(),msg=get('.lesson');
    get('.tank-controls').classList.toggle('point-water',need&&!p.rinseAt);
    box.classList.toggle('can-sort',!need);
    msg.hidden=!need&&(seen[7]||0)>=2;
    msg.textContent=p.rinseAt?'正在换水，等圆钮变绿':need?'按花槽上的圆点换水':'把花拖回右侧花槽 →';
   }
   tank=BayBasin.mount(box,p,{
    prep:true,auto:!!seen.water&&s>=3&&s<=7&&(!p.rinsed||p.water!==3),busy:()=>busy,
    visible:j=>!order.includes(j)||s===8||s===7&&p.returned.includes(j)?qty(j):s>=3||j===n||p.cleaned.includes(j)?0:qty(j),
    count:j=>!qty(j)?0:group&&p.cleaned.includes(j)?'✓':'',
    started(){sound(opts,[394]);save();refresh()},
    changed(){learn("water");sound(opts,[330,495,660]);save();refresh()},
    hint:t=>get('.lesson').textContent=t,
    pick(j){
     if(busy||!qty(j))return false;
     if(s===2&&!ready&&remaining().includes(j)&&j!==n){p.kind=j;save();render();sound(opts,[440,660])}

     return false;
    }
   });
   refresh();
   const area=get('.sweep-area');
   for(const scrap of p.scraps)area.append(piece(scrap));
   const tool=()=>washing?'cloth':s===1||s===2&&!ready?'thorn_stripper':s===3?'floral_shears':s===5?'jug':s===7?'pump':'';
   box.dataset.equipment=tool();
   FloristKit.mount(box,{active:tool,use:id=>{
    if(busy)return;
    const el=get(({cloth:'.wipe-cloth',thorn_stripper:'.stripper',floral_shears:'.snip span',jug:'.jug',pump:'.tank-pump'})[id]);
    if(!el)return;
    if(id==='pump'){el.click();return}
    get('.lesson').hidden=false;el.classList.add('show-grip');
    const a=get('.kit-handle').getBoundingClientRect(),b=el.getBoundingClientRect();
    el.animate([{translate:(a.left-b.left)+'px '+(a.top-b.top)+'px',scale:.44},{translate:'0 0',scale:1}],{duration:420,easing:'ease-out'});
    sound(opts,[520,660])
   }});
   ShopControls.mount(box);
   if(s!==8||washing)get('.sign').onpointerdown=()=>{
    const msg=get('.lesson');msg.hidden=false;
    msg.textContent=washing?'先用抹布擦净桌面，再翻牌迎客':tip;
    get('.held-object,.wipe-cloth')?.classList.add('show-grip');
   };
   if(s===7){returnBundles();return}
   if(washing){
    get('.lesson').textContent='用左下角抹布擦净桌面';
    if(!seen.wipe)get('.wipe-cloth').classList.add('show-grip');
    wipe(get('.mat'));return;
   }

   const target=get(ready?'.work':['.knot','.stripper','.stripper','.snip span','.mv','.jug','.supply','.blooms','.sign'][s]);
   const dir=ready?[-1,0]:[[1,0],[0,1],[0,1],[.8,-.8],[-1,0],[-1,0],[1,0],[1,0],[0,-1]][s];
   target.classList.add('held-object');target.style.setProperty('--hint-x',dir[0]*3+'vmin');target.style.setProperty('--hint-y',dir[1]*3+'vmin');
   target.setAttribute('aria-label',tip);
   const hint=()=>{if(s===7&&needsWater()){refresh();return}target.classList.add('show-grip');get('.lesson').hidden=false};
   if((seen[key]||0)<2)hint();else get('.lesson').hidden=true;
   refresh();
   const mat=get('.mat');
   if(group&&!ready){
    const rest=get('.pliers-rest');
    rest.onpointerdown=e=>target.onpointerdown(e);
    if(get('.lesson').hidden)reminder=setTimeout(()=>{
     if(!busy&&!drag&&target.isConnected)hint()
    },6000);
   }
   function complete(){
    if(busy||s===8&&p.scraps.length)return;busy=true;learn(key);

    if(s===3)setTimeout(()=>scatter('stem',3),360);
    box.classList.add('acting');target.classList.remove('show-grip');
    sound(opts,[[360,510],[900,610,440],[580,740],[1220,710],[330,265,220],[294,390,493,587],[520,660,790],[659,880],[988,1318,1568,1976]][s]);
    
    if(s===8)setTimeout(()=>get('.shop-status').textContent='营业中',230);
    setTimeout(()=>{
     if(group&&!ready&&single){p.cleaned.push(n);p.stripped=false;p.leaves+=2;p.stage=3}
     else if(s===2&&!ready){p.stripped=true;p.leaves+=2}
     else if(s===2){p.cleaned.push(n);p.stripped=false;p.kind=null;if(!remaining().length)p.stage=3}
     else if(s===8){clearTimeout(reminder);p.open=true;tank.dispose();save();box.close();box.remove();done();return}
     else if(s===3){p.stage=7;p.returned=[]}else p.stage++
     save();busy=false;render();
    },[470,620,ready?320:620,710,1500,1500,1100,950,1350][s]);
   }
   const follow=(x,y)=>{
     const d=drag;if(!d)return;
     const dx=x-d.x,dy=y-d.y;
     const dot=dx*dir[0]+dy*dir[1],distance=Math.max(0,Math.min(1,dot/d.goal));
     d.ok=distance>=.88;
     if(s===3){
       d.ok=d.ok&&dx>0&&dy<0;
       target.style.translate=distance*d.goal+'px 0';
       return;
     }
     if(ready){
      const groupEl=target;
      groupEl.style.translate=dx+'px '+dy+'px';
      const dest=get('.supply').getBoundingClientRect();
      const cx=d.cx+dx,cy=d.cy+dy;
      d.ok=cx<dest.right+innerWidth*.07&&dx<0;
      box.classList.toggle('near-drop',d.ok);
     }else if(s===4||s===5||s===8){
      target.style.rotate=(s===8?'x ':'')+(-distance*(s===4?65:42))+'deg'
     }else{
      target.style.translate=dir[0]*distance*d.goal+'px '+dir[1]*distance*d.goal+'px';

     }
     if(group&&!ready&&d.ok&&!d.swept){
      if(s===1)scatter('thorn',3);if(single||s===2)scatter('leaf',2);
      if(navigator.vibrate&&!opts.muted)navigator.vibrate(18);
      d.swept=true;box.classList.add('swept');sound(opts,[710,480,330]);get('.lesson').hidden=false;get('.lesson').textContent='松手，钳子会回到右侧工具槽';
     }
   };
   target.onpointerdown=e=>{
    if(busy||drag||e.button!==0)return;
    if(s===7&&needsWater()){hint();refresh();return}
    const r=target.getBoundingClientRect();
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,cx:r.left+r.width/2,cy:r.top+r.height/2,goal:Math.min(innerWidth*.09,innerHeight*(s===3?.066:.087))};
    clearTimeout(reminder);
    if(group&&!ready){
     get('.lesson').hidden=false;
     get('.lesson').textContent='沿花茎向下滑';
     box.classList.add('using-pliers');
    }
    target.setPointerCapture(e.pointerId);target.classList.remove('show-grip');box.classList.add('grabbing');
    sound(opts,[440]);
   };
   target.onpointermove=e=>{if(drag?.id===e.pointerId&&!drag.swept)follow(e.clientX,e.clientY)};
   target.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.swept)follow(e.clientX,e.clientY);
    const ok=drag.ok||drag.swept||s===8;drag=null;box.classList.remove('grabbing','using-pliers');get('.lesson').textContent=tip;refresh();
    if(!ok||!ready&&s!==3&&s!==6&&s!==7){target.style.translate='';target.style.rotate='';}
    if(ok)complete();
    else{hint();refresh()}
   };
   target.onpointercancel=()=>{if(!busy){if(drag?.swept)complete();else render()}};
   box.onkeydown=e=>{e.stopPropagation();if(e.key==='?'||e.key==='F1'){e.preventDefault();hint()}};
   mat.onpointerdown=e=>{if(!busy&&!drag&&!target.contains(e.target))hint()};
  }
  box.canLeave=()=>!busy;
  box.stopPrep=()=>{clearTimeout(reminder);tank?.dispose();save();box.close();box.remove()};
  box.oncancel=e=>e.preventDefault();render();box.showModal();
  ShopControls.intro(box);
 }
 return {fresh,run,drawLeaf}
})();
/* Grab a paper from the shelf, carry it into the bouquet and release to fold. */
window.BayPaperGrip=(tile,apply,play)=>{
 const studio=document.getElementById('studio-view');
 const src=tile.querySelector('img');src.draggable=false;
 let active=null,ghost,tip,ignore=false;
 tile.style.touchAction='none';
 const clear=()=>{ghost?.remove();tip?.remove();ghost=tip=active=null};
 tile.addEventListener('pointerdown',e=>{
  if(e.button!==0||active)return;
  ignore=false;active={id:e.pointerId,x:e.clientX,y:e.clientY};
  tile.setPointerCapture(e.pointerId);
 });
 tile.onpointermove=e=>{
  if(!active||e.pointerId!==active.id)return;
  const dx=e.clientX-active.x,dy=e.clientY-active.y;
  if(!ghost){
   if(Math.hypot(dx,dy)<8)return;
   ignore=true;
   if(Math.abs(dx)>Math.abs(dy)&&tile.parentElement.scrollWidth>tile.parentElement.clientWidth){
    tile.parentElement.scrollLeft-=dx;active.x=e.clientX;return
   }
   ghost=document.createElement('div');ghost.className='wrap-grip';
   ghost.innerHTML='<i></i><i></i><img alt="" src="'+src.getAttribute('src')+'">';
   studio.append(ghost);play();
   let learned=false;try{learned=localStorage.getItem('bay.wrap.learned')==='1'}catch{}
   if(!learned){
    tip=document.createElement('div');tip.className='wrap-tip';tip.textContent='把花纸拖到花茎处，松手收拢';studio.append(tip);
   }
  }
  ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
  active.near=Math.abs(e.clientX/innerWidth-.5)<.17&&e.clientY/innerHeight>.25&&e.clientY/innerHeight<.79;
  ghost.classList.toggle('folding',active.near);
 };
 tile.addEventListener('click',e=>{if(ignore&&e.detail){e.stopImmediatePropagation();e.preventDefault();ignore=false}},true);
 tile.onpointercancel=clear;
 tile.onpointerup=e=>{
  if(!active||e.pointerId!==active.id)return;
  if(active.near&&ghost){
   const paper=ghost;
   paper.classList.add('wrapped');tip?.remove();active=ghost=tip=null;
   apply();setTimeout(()=>paper.remove(),380);
   try{localStorage.setItem('bay.wrap.learned','1')}catch{}
  }else clear();
 };
};
