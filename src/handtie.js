/* Coordinates in the hand-tie workspace. All changes stay local until tied. */
(()=>{
const X=430,Y=440,rad=Math.PI/180,clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const slot=i=>[790+i%4*103,213+Math.floor(i/4)*198];
function model(initial,finish,sound){
 const stock=initial.slice(),stems=[],active=new Map();
 let yaw=0,notice='',until=0,closed=false;
 const warn=t=>{notice=t;until=performance.now()+1700};
 const last=()=>stems.at(-1),turn=()=>last()?yaw-last().yaw:0;
 const direction=()=>stems.length>1?Math.sign(stems[1].yaw-stems[0].yaw):0;
 const ready=()=>!last()||Math.abs(turn())>=22&&Math.abs(turn())<=145&&(!direction()||Math.sign(turn())===direction());
 const held=()=>[...active.values()].some(a=>a.kind==='grip');
 const lifted=()=>[...active.values()].find(a=>a.kind==='flower'||a.kind==='tie');
 function down(id,x,y,roll=0){
  if(closed||active.has(id))return;
  until=0;
  if(x<175&&y<85&&!lifted()){closed=true;finish(null);return}
  if(x>985&&y>616&&!lifted()){
   if(last()){stock[stems.pop().i]++;yaw=last()?.yaw||0}
   return;
  }
  const a={x,y,roll,startX:x,startYaw:yaw};
  if(Math.hypot(x-X,y-Y)<99&&!held())a.kind='grip';
  else if(!lifted()){
   if(x>721&&x<970&&y>610){
    if(stems.length<2)return warn('先搭好至少两枝，再取丝带');
    a.kind='tie';
   }else{
    const i=stock.findIndex((n,i)=>Math.abs(slot(i)[0]-x)<50&&Math.abs(slot(i)[1]-y)<92);
    if(i<0)return;
    if(stems.length>=9)return warn('手里已有九枝，取丝带扎束吧');
    if(!stock[i])return warn('这一格已经取空了');
    a.kind='flower';a.i=i;stock[i]--;
   }
  }
  if(a.kind)active.set(id,a);
 }
 function move(id,x,y,roll=0){
  const a=active.get(id);if(!a)return;
  a.x=x;a.y=y;
  if(a.kind==='grip'){
   const delta=Math.atan2(Math.sin(roll-a.roll),Math.cos(roll-a.roll));
   yaw=a.startYaw+(x-a.startX)*.54+delta/rad;
  }
 }
 function up(id,cancel=false){
  const a=active.get(id);active.delete(id);
  if(!a||closed||a.kind==='grip')return;
  if(a.kind==='flower')stock[a.i]++;
  if(cancel)return;
  if((id==='right'||id==='left')&&!held())return warn('一手捏住握点，另一手放花');
  const dx=a.x-X,dy=a.y-Y;
  if(Math.abs(dy)>67||dx< -74||dx>110)return warn('靠近中央的虚线握点再松手');
  if(a.kind==='tie'){
   closed=true;finish(stems.map(pose),stock);return;
  }


  if(stems.length&&!ready())return warn('转动握点 22° 到 145°，保持同一方向');
  const tilt=stems.length?clamp(.35+dx*.002,.22,.56):0;
  stems.push({i:a.i,yaw,tilt,height:clamp(1-dy*.003,.82,1.17)});
  stock[a.i]--;sound();
 }
 function pose(s){
  const t=(yaw-s.yaw)*rad;
  return {...s,angle:Math.atan(Math.tan(s.tilt)*Math.cos(t)),depth:Math.sin(t)*s.tilt,offset:-.13*Math.sin(t)};
 }
 function hint(xr){
  if(performance.now()<until)return notice;
  if(!last())return xr?'一手捏住握点，另一手取花放到握点':'从右边拿一枝花，拖到虚线握点';
  if(stems.length===9||lifted()?.kind==='tie')return '把丝带拉到握点';
  if(!ready())return xr?'转动手腕，再添一枝':'左右拖动握点旋转，再添一枝';
  return '从握点右侧斜搭，松手留枝';
 }
 return {stock,stems,active,down,move,up,pose,ready,held,lifted,turn,hint,warn,get yaw(){return yaw},get closed(){return closed}};
}
function open(initial,finish,sound,tieColor){
 const silk=window.ClayFloristCraft?.getRibbonColor?.(tieColor||'peach')||{base:'#ffb198',hi:'#ffd4bb',deep:'#ea8c74',edge:'#cd775c'};
 const dialog=document.createElement('dialog');
 dialog.id='handtie';
 dialog.innerHTML='<canvas width="1200" height="720" aria-label="螺旋手绑工作台"></canvas><button type="button">进入 PICO 双手模式</button>';
 document.body.append(dialog);
 const canvas=dialog.firstChild,ctx=canvas.getContext('2d'),xrBtn=dialog.lastChild;
 const flowers=ClayShopData.FLOWERS;
 const images=flowers.map(f=>{const img=new Image();img.src=window.bayImages?.[f.img]||f.img;return img});
 let xr=null,frame=0,starting=false;
 const cloth=document.createElement('canvas');cloth.width=cloth.height=12
 const thread=cloth.getContext('2d')
 thread.fillStyle='#fff1dc';thread.fillRect(0,0,12,12)
 thread.fillStyle=ShopLook.palette[3];thread.globalAlpha=.78;thread.fillRect(0,0,12,12)
 thread.fillStyle='#ffffff70';thread.fillRect(0,0,12,2);thread.fillRect(0,0,2,12)
 thread.fillStyle='#9f6c5022';thread.fillRect(0,3,12,1);thread.fillRect(3,0,1,12)
 const mat=ctx.createPattern(cloth,'repeat')
 const hands=new Map();
 const m=model(initial,(result,stock)=>{
  cancelAnimationFrame(frame);xr?.end().catch(()=>{});dialog.close();dialog.remove();
  if(result)finish(result,stock);
 },sound);
 const point=e=>{const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*1200/r.width,(e.clientY-r.top)*720/r.height]};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);m.down(e.pointerId,...point(e))};
 canvas.onpointermove=e=>m.move(e.pointerId,...point(e));
 canvas.onpointerup=e=>{m.move(e.pointerId,...point(e));m.up(e.pointerId)};
 canvas.onpointercancel=e=>m.up(e.pointerId,true);
 dialog.oncancel=e=>{e.preventDefault();for(const id of m.active.keys())m.up(id,true);m.down(0,0,0)};
 dialog.onkeydown=e=>e.stopPropagation();
 dialog.showModal();
 const text=(str,x,y,size=21,color='#62423b',weight=600)=>{
  ctx.font=weight+' '+size+'px "Microsoft YaHei",sans-serif';ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,x,y)
 };
 function box(x,y,w,h,r,fill,line){
  ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();
  if(line){ctx.lineWidth=2;ctx.strokeStyle=line;ctx.stroke()}
 }
 function flower(i,x,y,h,angle=0){
  const img=images[i];if(!img.naturalWidth)return;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const w=h*img.naturalWidth/img.naturalHeight;
  ctx.drawImage(img,-w*.5,-h,w,h);
  ctx.restore();
 }
 function bow(x,y){
  ctx.save();ctx.translate(x,y);
  for(const sign of [-1,1]){
   ctx.save();ctx.scale(sign,1);ctx.rotate(-.24);
   box(1,-14,45,29,10,silk.base,silk.edge);box(6,-8,32,15,7,silk.deep);ctx.restore()
  }
  box(-10,-14,20,28,7,silk.hi,silk.base);ctx.restore()
 }
 function draw(){
  ctx.clearRect(0,0,1200,720)
  const edge=ShopLook.palette[2],ink=ShopLook.palette[4]
  if(xr){ctx.fillStyle=ShopLook.palette[3];ctx.fillRect(0,0,1200,720)}
  box(23,21,145,52,26,'#fffaf2');text('‹  返回',96,47,19,ink)
  box(287,16,286,58,28,'#fffcf3');text('螺旋手绑   '+m.stems.length+' / 9',430,44,24,ink)
  ctx.save();ctx.shadowColor='#40272447';ctx.shadowBlur=22;ctx.shadowOffsetY=10
  box(40,195,630,477,48,mat,'#fffaf1')
  box(720,102,462,460,40,mat,'#fffaf1');ctx.restore()
  ctx.setLineDash([7,7]);box(51,206,608,455,40,'#fffcf45c',edge)
  box(731,113,440,438,30,'#ffffff15',edge);ctx.setLineDash([])
  for(let i=0;i<7;i++){
   const [x,y]=slot(i);
   box(x-47,y-86,94,176,24,'#fffaf3af','#fffaf3');
   if(m.stock[i])flower(i,x,y+40,115);
   text(flowers[i].name,x,y+67,15);text('×'+m.stock[i],x+28,y-72,15,'#547381');
  }
  
  box(738,614,225,74,30,'#fff6ea');bow(800,652);text('拉丝带',903,651,19);
  box(985,614,190,74,30,'#fff6ea');text('退回上一枝',1080,651,19);
  const parts=m.stems.map(m.pose).sort((a,b)=>a.depth-b.depth);
  for(const s of parts){
   ctx.save();ctx.translate(X+25*s.offset,Y);ctx.rotate(s.angle);
   box(-5,-22,10,123,4,'#84945d');flower(s.i,0,7,268*s.height*(1-.25*s.depth));
   ctx.restore();
  }
  const good=m.ready(),col=good?'#44796d':'#ad6445';
  ctx.setLineDash([6,6]);box(X-75,Y-48,180,96,47,'#ffffff46',col);ctx.setLineDash([]);
  box(X-59,Y-17,118,34,17,m.held()?'#fff8ed':'#fffcf1df','#efbc99');
  text(m.stems.length?'↶   '+Math.round(m.turn())+'°   ↷':'握点',X,Y,21,col);
  text(xr?'捏住转腕':'按住左右拖动',154,448,18,ink);
  text('转束',154,409,26,ink);
  text(m.hint(!!xr),360,620,19,col);
  const a=m.lifted();
  if(a?.kind==='flower')flower(a.i,a.x,a.y+18,246,m.stems.length?clamp((a.x-X)*.006,-.59,.59):0);
  if(a?.kind==='tie')bow(a.x,a.y);
  for(const [id,p] of hands){
   const r=p.pinch?10:17;box(p.x-r,p.y-r,2*r,2*r,r,id==='left'?'#6797b5cc':'#df7964cc','#fff');
  }
  canvas.dataset.count=parts.length;canvas.dataset.ready=good;canvas.dataset.stock=m.stock.join(',');
 }
 function loop(){if(m.closed||xr)return;draw();frame=requestAnimationFrame(loop)}
 loop();
 xrBtn.hidden=true;
 if(navigator.xr?.isSessionSupported)navigator.xr.isSessionSupported('immersive-vr').then(ok=>xrBtn.hidden=!ok).catch(()=>{});
 xrBtn.onclick=async()=>{
  if(starting||xr)return;starting=true;
  try{
   await BayXR.start(canvas,m,hands,draw,session=>{xr=session;cancelAnimationFrame(frame)},()=>{
    xr=null;hands.clear();for(const id of m.active.keys())m.up(id,true);loop()
   });
  }catch(e){m.warn('未能开启手部追踪，请检查浏览器和授权');console.warn(e.name)}
  finally{starting=false}
 };
}
window.HandTie={model,open};
})();
