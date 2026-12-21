// Spatial flower stand. All anchors, grip points and the scan ray are table-local, in metres.
function spatialStand(api){
 const {T,V,Q,root,mesh,oval,box,bloom,plaque,tip,effect,edge,cream,forms,materials,textures,restore,done,sell,changed}=api;
 const origin=V(0,.093,.077),dock=V(.217,.048,.15),phone=V(.167,.065,-.118);
 const pad=V(-.155,.092,-.123),spool=V(-.215,.035,.154);
 const brass=0xdca461,green=0x599280;
 const bunch=new T.Group(),gun=new T.Group(),ribbon=new T.Group(),code=new T.Group();
 root.add(bunch,gun,ribbon,code);
 const silk=api.goldSilk?0xe99e5a:edge;
 const ring=(p,r,w,c,x,y,z)=>{const a=mesh(p,new T.TorusGeometry(r,w,10,40),c,x,y,z);a.rotation.x=Math.PI/2;return a};
 function mark(p,k){p.traverse(m=>m.userData.action=k)}
 const base=mesh(root,new T.CylinderGeometry(.062,.067,.014,40),edge,0,.009,.077);
 ring(root,.058,.002,cream,0,.016,.077);
 for(let i=0;i<10;i++){
  const a=i*Math.PI/5;
  oval(root,cream,.049*Math.sin(a),.016,.077+.049*Math.cos(a),.003,.003,.003)
 }
 const handle=ring(root,.041,.009,brass,0,.09,.077);
 const posts=[-1,1].map(i=>oval(root,cream,i*.041,.05,.077,.007,.047,.007));
 mark(base,'turn');mark(handle,'turn');
 plaque(0,.2,.17,'转动花托');
 for(const i of [-1,1]){
  oval(ribbon,cream,0,i*.022,0,.035,.005,.035);
  oval(ribbon,silk,0,i*.01,0,.031,.014,.031);
 }
 ribbon.position.copy(spool);mark(ribbon,'tie');plaque(spool.x,.226,.13,'丝带');
 const undo=oval(root,cream,-.157,.012,.035,.036,.012,.035);
 ring(root,.022,.003,brass,-.157,.024,.035);mark(undo,'undo');plaque(-.157,.094,.12,'退一枝');
 const gold=ring(root,.066,.004,brass,pad.x,.006,pad.z);gold.visible=false;
 box(code,0x484451,0,0,0,.087,.014,.128);code.position.copy(phone);
 box(code,cream,0,.008,0,.079,.004,.117);
 const tex=document.createElement('canvas');tex.width=tex.height=192;
 const ctx=tex.getContext('2d');ctx.fillStyle='#d25883';
 for(let y=-10;y<=10;y++)for(let x=-10;x<=10;x++){
  const a=x/9,b=-y/9;
  if((a*a+b*b-1)**3<a*a*b**3&&((x*x+y*13+x*y)%5||Math.abs(x)>7))ctx.fillRect(92+x*8,92+y*8,7,7)
 }
 for(const [x,y] of [[39,44],[113,44],[76,91]])for(const [n,c] of [[0,'white'],[3,'#d25883'],[8,'white'],[12,'#d25883']]){
  ctx.fillStyle=c;ctx.fillRect(x+n,y+n,40-2*n,40-2*n)
 }
 const map=new T.CanvasTexture(tex);textures.add(map);map.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map,transparent:true});materials.add(mat);
 mesh(code,new T.PlaneGeometry(.079,.079),mat,0,.011,0).rotation.x=-Math.PI/2;
 gun.position.copy(dock);oval(gun,edge,0,0,0,.026,.023,.046);
 box(gun,cream,0,0,.043,.026,.026,.055);box(gun,0x413846,0,0,-.041,.037,.016,.007);
 const beam=box(gun,0xff526e,0,0,-.12,.002,.002,.15);beam.visible=false;mark(gun,'scan');
 const rack=oval(root,cream,dock.x,.01,dock.z,.048,.009,.06);mark(rack,'scan');
 const bow=new T.Group();bunch.add(bow);
 for(const i of [-1,1]){
  oval(bow,silk,i*.025,0,.029,.028,.016,.01).rotation.z=i*.35;
  box(bow,silk,i*.017,-.026,.029,.014,.05,.004).rotation.z=i*.36
 }
 oval(bow,brass,0,0,.034,.012,.012,.01);
 let stems=[],yaw=0,tied=false,given=false,paid=false,mode=restore?.mode||'natural';
 const vase=new T.Group();bunch.add(vase);
 const profile=[[0,-.083],[.031,-.083],[.039,-.076],[.04,-.065],[.029,-.044],[.025,-.023],[.034,-.005],[.035,.001],[.032,.003],[.03,-.002],[.022,-.024],[.026,-.043],[.035,-.069],[0,-.077]];
 const lathe=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64);
 const vertices=lathe.attributes.position;
 for(let j=0;j<vertices.count;j++){
  const x=vertices.getX(j),z=vertices.getZ(j),y=vertices.getY(j),angle=Math.atan2(x,z)*10;
  const rib=1+.059*Math.sin(angle+45*y);
  vertices.setXYZ(j,x*rib,y+Math.max(0,1+y*70)*.003*Math.sin(angle),z*rib)
 }
 lathe.computeVertexNormals();const glaze=new T.MeshStandardMaterial({color:0xb0d1b4,roughness:.22,side:T.DoubleSide});materials.add(glaze);
 mesh(vase,lathe,glaze,0,0,0);ring(vase,.026,.002,brass,0,-.023,0);
 // Fabric cone and folded rim stay attached when the player lifts the flowers.
 const paper=new T.Group();bunch.add(paper);
 for(let layer=0;layer<2;layer++){
  const cloth=new T.CylinderGeometry(.086+layer*.006,.013,1,72,8,true),attr=cloth.attributes.position;
  for(let i=0;i<attr.count;i++){
   const u=attr.getY(i)+.5,x=attr.getX(i),z=attr.getZ(i),a=Math.atan2(x,z);
   const fold=1+.044*Math.sin(a*12+layer*.72);
   attr.setXYZ(i,x*fold,.004+u*(.084-.034*Math.cos(a)+.006*Math.cos(a*8+layer)-layer*.012),z*fold)
  }
  cloth.computeVertexNormals();
  const m=new T.MeshStandardMaterial({color:layer?edge:cream,side:T.DoubleSide,roughness:1});
  materials.add(m);mesh(paper,cloth,m,0,0,0)
 }
 const holds=new Map(),parts=new T.Group();bunch.add(parts);
 
 const read=()=>({stems,yaw,tied,given,mode});
 function setMode(next){if(stems.length>1||tied)return false;mode=next;redraw();return true}
 function say(text){api.label(text)}
 function redraw(){
  parts.clear();bunch.position.copy(given?pad:origin);bunch.rotation.set(0,yaw,0);
  buildFloralModel({T,V,oval,bloom,parts,stems});
  vase.visible=mode==='vase';handle.visible=mode!=='vase';posts.forEach(p=>p.visible=handle.visible);
  paper.visible=bow.visible=tied&&!vase.visible;code.visible=given;gold.visible=(tied||vase.visible&&stems.length>=2)&&!given&&sell;
  gun.visible=rack.visible=given;ribbon.visible=!tied&&!vase.visible;mark(bunch,'turn');
  say(given?'拿扫码枪对准粉色心形码，稳住片刻':vase.visible?(stems.length>=2?'继续插花，或拿起花瓶递到左前方金圈':'取花放入薄荷瓶，松手的位置决定朝向'):tied?(sell?'拿起花束，递到左前方金圈':'拿起欣赏，松手放回花托'):stems.length>=2?'继续搭花，或把丝带拉到花托':stems.length?(mode==='spiral'?'握住金圈转一下，再放花':'转动花托，或直接搭下一枝'):'从后排取花，放入中央金圈');
  changed()
 }
 if(restore){({stems,yaw,tied,given}=restore);if(!sell)given=false}
 redraw();
 function add(o,p){
  if(tied||paid||stems.length>=9||o.kind!=='flower'||o.len<.085||Math.hypot(p.x,p.z-origin.z)>.083||p.y>.254)return false;
  if(mode==='spiral'&&stems.length){
   const turn=yaw-stems.at(-1).yaw,first=stems.length>1?stems[1].yaw-stems[0].yaw:turn;
   if(Math.abs(turn)<.38||Math.abs(turn)>2.54||turn*first<=0){
    say('先同向转动金圈，再把这枝花放回花托');return false
   }
  }
  let a=yaw+(mode==='spiral'?0:Math.atan2(p.z-origin.z,Math.abs(p.x)<.006?.006:p.x));
  const h=Math.min(o.len*.75,Math.max(.055,.15+Math.min(.04,p.y-.085)*.45-stems.length*.005));
  const radius=!stems.length?0:Math.min(stems.length<6?.065:.107,o.len*.54);
  for(let i=0;i<22&&stems.some(s=>Math.hypot(Math.cos(a)*radius-Math.cos(s.a)*s.radius,Math.sin(a)*radius-Math.sin(s.a)*s.radius,h-s.h)<.052);i++)a+=.41;
  if(stems.some(s=>Math.hypot(Math.cos(a)*radius-Math.cos(s.a)*s.radius,Math.sin(a)*radius-Math.sin(s.a)*s.radius,h-s.h)<.048)){
    say('这里有点挤，试着抬高或降低花枝');return false
  }
  stems.push({i:o.i,len:o.len,leaves:o.leaves,a,h,radius,yaw});
  effect(580);redraw();return true
 }
 function pick(id,p,q,key){
  if(paid||holds.has(id))return false;
  if(!key){
   if(!tied&&!vase.visible&&p.distanceTo(spool)<.052)key='tie';
   else if(p.distanceTo(undo.position)<.04)key='undo';
   else if(given&&p.distanceTo(dock)<.071)key='scan';
   else if(!given&&p.distanceTo(origin)<.065)key='turn'
  }
  if(!key||[...holds.values()].some(v=>v.key===key))return false;
  if(key==='undo'){
   if(holds.size)return true;
   if(tied){given=tied=false}else if(stems.length){api.returnStem(stems.pop());yaw=stems.at(-1)?.yaw||0}
   redraw();return true
  }
  if(key==='turn'&&given||key==='scan'&&!given||key==='tie'&&tied)return true;
  holds.set(id,{key,start:p.clone(),q:q.clone(),yaw,at:p.clone(),since:0});
  effect(420);return true
 }
 function move(id,p,q){
  const a=holds.get(id);if(!a||paid)return;
  const delta=q.clone().multiply(a.q.clone().invert());a.at.copy(p);
  if(a.key==='turn'){
   if(tied||vase.visible&&stems.length>=2){bunch.position.copy(p);bunch.quaternion.copy(delta).multiply(Q().setFromAxisAngle(V(0,1,0),yaw))}
   else{yaw=a.yaw+(p.x-a.start.x)*10+new T.Euler().setFromQuaternion(delta,'YXZ').y;bunch.rotation.y=yaw}
  }
  if(a.key==='tie')ribbon.position.copy(p);
  if(a.key==='scan'){
   gun.position.copy(p);
   gun.quaternion.copy(delta);
   if(id==='mouse')gun.rotation.x=-Math.PI/2;
   const dir=V(0,0,-1).applyQuaternion(gun.quaternion);
   const t=(phone.y+.011-p.y)/dir.y;
   const on=dir.y<-.24&&t>.05&&t<.36&&p.clone().addScaledVector(dir,t).distanceTo(phone)<.038;
   beam.visible=true;beam.material=api.mat(on?0x4dffa5:0xff526e);
   const len=on?t:.145;beam.scale.z=len-.04;beam.position.z=-(len+.04)*.5;
   if(!on)a.since=0;
   else if(!a.since)a.since=performance.now();
   else if(performance.now()-a.since>340){
    paid=true;effect(1320);say('已扫码 · 正在收款');done(read())
   }
  }
 }
 function drop(id,cancel){
  const a=holds.get(id);if(!a)return false;
  holds.delete(id);if(paid)return true;
  if(a.key==='turn'&&(tied||vase.visible&&stems.length>=2)&&!cancel&&sell&&a.at.distanceTo(pad)<.115)tied=given=true;
  if(a.key==='tie'&&!cancel&&a.at.distanceTo(origin)<.114&&stems.length>=2){tied=true;effect(815)}
  ribbon.position.copy(spool);gun.position.copy(dock);gun.rotation.set(0,0,0);beam.visible=false;
  redraw();return true
 }
 return {pick,move,drop,holds,add,read,setMode,bunch,get paid(){return paid},get ready(){return tied},get scan(){return given},get yaw(){return yaw}}
}

function buildFloralModel({T,V,oval,bloom,parts,stems}){
  stems.forEach((s,j)=>{
   const stem=new T.Group();parts.add(stem);
   const h=s.h;
   const radial=V(Math.cos(s.a),0,Math.sin(s.a));
   const top=radial.clone().multiplyScalar(s.radius);top.y=h;
   const axis=top.clone().normalize(),foot=axis.clone().multiplyScalar(-Math.min(.08,Math.max(.008,s.len-top.length)));
   const centre=top.clone().add(foot).multiplyScalar(.5);
   const stalk=oval(stem,0x708850,...centre.toArray(),.0037,foot.distanceTo(top)*.5,.0037);
   stalk.quaternion.setFromUnitVectors(V(0,1,0),axis);
   const head=bloom(stem,s.i,0);head.position.copy(top);head.rotation.x=.28;
   for(const l of s.leaves) {
    const pos=top.clone().multiplyScalar(.55).addScaledVector(radial,.023*l.side);
    oval(stem,0x91a469,...pos.toArray(),.027,.006,.012).rotation.set(0,-s.a,.55*l.side)
   }
  });
}
