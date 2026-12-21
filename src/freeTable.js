/* Continuous tabletop. Distances are metres, time is seconds. */
window.FreeFlorist=(()=>{
 const T=THREE,C=CANNON,V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion(),clamp=T.MathUtils.clamp;
 const up=V(0,1,0),types=ClayShopData.FLOWERS,colors=[0xffe5b5,0xff9471,0xf992ab,0xfffaf0,0x90a6ed,0xe76a58,0xc84063];
 function open(state,finish,save,stage,lesson,order){
  if(document.querySelector('#free-table'))return;
  const ui=document.createElement('dialog');ui.id='free-table';
  ui.innerHTML='<canvas aria-label="可以自由拿取、抛放和修剪的花台"></canvas><header><strong>自由花台</strong><span></span><select class="counter-side" aria-label="花台视角"><option value="first">花艺师视角</option><option value="guest">顾客视角</option></select><button class="ar" hidden>进入房间 · MR</button><button class="tutorial">备花练习</button><button class="leave"></button></header><output></output>';
  const $=s=>ui.querySelector(s),canvas=$('canvas'),hint=$('output');
  $('.leave').textContent=stage==='morning'?'直接营业':'回到花店';
  $('.tutorial').hidden=!lesson;
  let renderer,stand,settling=false;
  const room=stage==='order';
  let height=Number(localStorage.getItem('bayHeight'))||0;
  const lift=document.createElement('select');lift.setAttribute('aria-label','空间台面高度');
  for(const [n,title] of [[0,'标准'],[.1,'升高 10cm'],[-.1,'降低 10cm']])lift.add(new Option(title,n,false,height===n));
  lift.onchange=()=>{height=Number(lift.value);localStorage.setItem('bayHeight',height)};
  $('.ar').before(lift);lift.hidden=true;
  if(room){$('strong').textContent='花束工坊';$('.leave').textContent='暂存返回'}
  try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}catch{if(lesson)lesson();else alert('当前环境未提供 WebGL，无法打开空间花台');return}
  document.body.append(ui);ui.showModal();
  const cameraXR=new T.PerspectiveCamera(70,1,.02,12);
  const scene=new T.Scene(),root=new T.Group(),cam=new T.OrthographicCamera(-.6,.6,.38,-.38,.01,6);
  scene.add(root);cam.position.set(0,1.64,1.04);cam.lookAt(0,.035,-.025);
  const world=new C.World();world.gravity.set(0,-5.6,0);world.allowSleep=true;world.solver.iterations=9;
  world.defaultContactMaterial.friction=.55;world.defaultContactMaterial.restitution=.15;
  const lamp=new T.DirectionalLight(0xffedde,2.15);lamp.position.set(-1,2,1);
  scene.add(new T.HemisphereLight(0xfffaf2,0xffdbd1,1.52),lamp);
  const cache=new Map(),forms=new Set(),materials=new Set(),textures=new Set();
  function mat(color){
   if(!cache.has(color)){const material=new T.MeshStandardMaterial({color,roughness:.81});cache.set(color,material);materials.add(material)}
   return cache.get(color)
  }
  function mesh(parent,geo,color,x,y,z){
   const obj=new T.Mesh(geo,color?.isMaterial?color:mat(color));forms.add(geo);obj.position.set(x,y,z);parent.add(obj);return obj
  }
  const ball=new T.SphereGeometry(1,12,8),block=new T.BoxGeometry(1,1,1);
  function oval(parent,c,x,y,z,a,b,d){const o=mesh(parent,ball,c,x,y,z);o.scale.set(a,b,d);return o}
  function box(parent,c,x,y,z,a,b,d){const o=mesh(parent,block,c,x,y,z);o.scale.set(a,b,d);return o}
  const tone=ShopLook.palette,edge=tone[2],cream=tone[3],fittings=state.business?.fittings||{};
  if(fittings.light){
   const glow=new T.PointLight(0xffbe76,.125,.74);glow.position.set(.477,.223,-.107);root.add(glow);
   oval(root,edge,.477,.012,-.107,.042,.012,.042);
   oval(root,0xc79653,.477,.105,-.107,.004,.11,.004);
   const star=new T.Shape();
   for(let i=0;i<10;i++){
    const a=i*Math.PI/5,k=i%2?.024:.05;
    star[i?'lineTo':'moveTo'](Math.sin(a)*k,Math.cos(a)*k)
   }
   const bulb=new T.MeshStandardMaterial({color:0xffd06b,emissive:0xffac38,emissiveIntensity:.75});materials.add(bulb);
   mesh(root,new T.ExtrudeGeometry(star,{depth:.009,bevelSize:.003,bevelThickness:.003,bevelSegments:2}),bulb,.477,.201,-.11).rotation.x=-.6
  }
  const surface=new T.Group();surface.visible=false;root.add(surface);
  box(surface,0xc9a17b,0,-.024,0,1.08,.04,.68);
  // Woven mat with a stitched perimeter and edge shading.
  const weave=document.createElement('canvas');weave.width=1536;weave.height=960;
  const c=weave.getContext('2d'),base=c.createLinearGradient(0,0,600,940);
  base.addColorStop(0,'#fcf4e7');base.addColorStop(1,cream);
  c.fillStyle=base;c.fillRect(0,0,1536,960);
  for(let i=0;i<1536;i+=4){
   c.fillStyle='rgba(131,72,30,.06)';c.fillRect(i,0,1,960);c.fillRect(0,i,1536,1);
   c.fillStyle='#ffffff66';c.fillRect(i+1,0,1,960);c.fillRect(0,i+1,1536,1);
  }
  c.strokeStyle=edge;c.lineWidth=3;c.setLineDash([12,7]);c.beginPath();c.roundRect(25,25,1486,910,35);c.stroke();
  c.fillStyle='#432a2345';c.filter='blur(15px)';c.fillRect(1,0,1534,206);
  c.filter='none';c.setLineDash([]);c.globalAlpha=.55;
  for(let x=32;x<1510;x+=28){
   c.fillStyle='#fff9ed';c.beginPath();c.arc(x,939,16,0,Math.PI*2);c.fill();
   c.strokeStyle=edge;c.lineWidth=2;c.beginPath();c.arc(x,940,10,0,Math.PI);c.stroke()
  }
  for(const x of [89,1440]){
   c.fillStyle='#fffcf2';for(let i=0;i<5;i++){c.beginPath();c.arc(x+Math.sin(i*1.257)*15,855+Math.cos(i*1.257)*15,10,0,Math.PI*2);c.fill()}
   c.fillStyle='#d6994f';c.beginPath();c.arc(x,855,8,0,Math.PI*2);c.fill()
  }
  const textile=new T.CanvasTexture(weave);textile.colorSpace=T.SRGBColorSpace;textures.add(textile);
  const felt=new T.MeshStandardMaterial({map:textile,roughness:1});materials.add(felt);
  box(surface,felt,0,-.003,0,1.06,.006,.66);
  const shade=document.createElement('canvas');shade.width=shade.height=96;
  const ink=shade.getContext('2d'),grad=ink.createRadialGradient(48,48,2,48,48,48);
  grad.addColorStop(0,'rgba(49,24,13,.45)');grad.addColorStop(.6,'rgba(49,24,13,.22)');grad.addColorStop(1,'rgba(49,24,13,0)');
  ink.fillStyle=grad;ink.fillRect(0,0,96,96);
  const alpha=new T.CanvasTexture(shade);textures.add(alpha);
  const shadowMat=new T.MeshBasicMaterial({map:alpha,transparent:true,depthWrite:false});materials.add(shadowMat);
  const flat=new T.PlaneGeometry(1,1);flat.rotateX(-Math.PI/2);
  function shadow(g,x,z,w,d){
   const o=mesh(g,flat,shadowMat,x,.001,z);o.scale.set(w,1,d);return o
  }
  const cursor=mesh(root,new T.RingGeometry(.009,.011,24),0xffffff,0,0,0);
  cursor.rotation.x=-Math.PI/2;cursor.visible=false;
  for(const z of [-.325,.325])box(surface,edge,0,0,z,1.07,.007,.009);
  for(const x of [-.53,.53])box(surface,edge,x,0,0,.01,.007,.66);
  function obstacle(x,y,z,a,b,d){
   const body=new C.Body({mass:0,shape:new C.Box(new C.Vec3(a/2,b/2,d/2))});body.position.set(x,y,z);world.addBody(body)
  }
  obstacle(0,-.024,0,1.08,.048,.68);
  obstacle(0,.024,-.27,1.06,.048,.116);
  
  function plaque(x,z,width,text){
   const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;textures.add(map);
   const m=new T.MeshBasicMaterial({map,transparent:true});materials.add(m);
   const label=mesh(surface,new T.PlaneGeometry(width,width*96/512),m,x,.002,z);label.rotation.x=-Math.PI/2;
   ctx.fillStyle=['moon','velvet'].includes(tone[0])?'#fff4db':tone[4];ctx.font='600 56px Microsoft YaHei,sans-serif';ctx.textAlign='center';ctx.fillText(text,256,70);return label;
  }
  plaque(-.401,.306,.192,'碎叶 · 回收');plaque(.37,.306,.19,'花艺剪');
  box(surface,edge,-.416,.001,.21,.177,.002,.139);
  box(surface,0xfff5df,-.416,.002,.21,.161,.002,.126);
  const sphere=(r)=>new C.Sphere(r);
  const owned=[],slots=[],grips=new Map(),hands=new Map();
  const params={};let dirty=0,dead=false,xr=null,anchor=false,last=0,tipTime=0,closedUntil=0;
  function tip(t){hint.textContent=t;tipTime=performance.now();hint.hidden=false}
  function apiMuted(){return document.querySelector('#btn-mute')?.getAttribute('aria-pressed')==='true'||state.muted||order?.muted}
  function effect(hz){
   if(apiMuted()||!window.AudioContext)return;
   const a=params.audio ||= new AudioContext(),o=a.createOscillator(),g=a.createGain();
   o.frequency.value=hz;o.type='triangle';g.gain.value=.06;g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+.135);o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+.14)
  }
  // One merged mesh per flower head, shared by every stem of its variety.
  const headForms=[];
  const yarn=document.createElement('canvas');yarn.width=yarn.height=128
  const fibre=yarn.getContext('2d')
  fibre.fillStyle='#fff';fibre.fillRect(0,0,128,128)
  for(let x=0;x<128;x+=8)for(let y=0;y<128;y+=8){
   fibre.strokeStyle='#b09b8d88';fibre.lineWidth=1.6;fibre.beginPath();fibre.moveTo(x,y);fibre.lineTo(x+4,y+6);fibre.lineTo(x+8,y);fibre.stroke()
  }
  const knit=new T.CanvasTexture(yarn);textures.add(knit)
  function bloom(parent,i,z){
   if(!headForms[i]){
    const positions=[],normals=[],rgb=[],uv=[],indices=[],g=new T.BufferGeometry();
    function petal(c,x,y,z,a,b,d,r,t){
     const transform=new T.Matrix4().compose(V(x,y,z),Q().setFromEuler(new T.Euler(t,r,0,'YXZ')),V(a,b,d));
     const normal=new T.Matrix3().getNormalMatrix(transform),color=new T.Color(c);
     const base=ball.index;
     const offset=positions.length/3;
     for(let k=0;k<base.count;k++)indices.push(offset+base.getX(k));
     for(let n=0;n<ball.attributes.position.count;n++){
      const p=V().fromBufferAttribute(ball.attributes.position,n).applyMatrix4(transform);
      const v=V().fromBufferAttribute(ball.attributes.normal,n).applyNormalMatrix(normal);
      uv.push(ball.attributes.uv.getX(n),ball.attributes.uv.getY(n));positions.push(p.x,p.y,p.z);normals.push(v.x,v.y,v.z);rgb.push(color.r,color.g,color.b)
     }
    }
    const layers=i===6?4:i<2?2:1;
    for(let l=0;l<layers;l++){
     const count=(i===6?9-l*2:i===3?12:i<2?6:5);
     for(let n=0;n<count;n++){
      const a=n*2*Math.PI/count+l*.55,d=(i<2 ? .012:.019)-l*.006;
      const pink=new T.Color(colors[i]).lerp(new T.Color(0xffecd8),l*.1+.035*(n%3));
      if(i===6)petal(pink,Math.sin(a)*d,l*.006,Math.cos(a)*d,.014-l*.002,.015-l*.001,.006,a+.37,.42-l*.19);
      else petal(pink,Math.sin(a)*d,l*.007,Math.cos(a)*d,i===3?.005:.012,i<2?.023:.008,i<2?.009:.017-l*.003,a,i<2?-.3:-.25-l*.35);
     }
    }
    petal(i<2||i===6?colors[i]:0xffb53d,0,.01,0,.01,.011,.01,0,0);
    for(const [key,arr] of [['position',positions],['normal',normals],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3));
    g.setIndex(indices);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const m=new T.MeshStandardMaterial({map:knit,bumpMap:knit,bumpScale:.00034,vertexColors:true,roughness:1});materials.add(m);headForms[i]=[g,m]
   }
   return mesh(parent,...headForms[i],0,0,z);
  }
  function leaf(parent,x,z,side){
   const group=new T.Group();parent.add(group);group.position.set(x,0,z);group.rotation.y=side*.52;
   oval(group,side===1?0x779c66:0x8ca96c,0,0,0,.033,.005,.014);
   box(group,0xc9d49a,0,.005,0,.052,.0015,.0015);
   return group
  }
  function make(spec,pos,rot=Q()){
   const g=new T.Group(),kind=spec.kind,b=new C.Body({mass:kind==='tool' ? .09:kind==='leaf' ? .004:.026});
   const o={...spec,g,b,shade:new T.Group()};root.add(o.shade);g.position.copy(pos);g.quaternion.copy(rot);root.add(g);
   b.position.copy(pos);b.quaternion.copy(rot);b.linearDamping=.34;b.angularDamping=.75;b.sleepSpeedLimit=.07;b.sleepTimeLimit=.48;
   function shape(s,x=0,y=0,z=0){b.addShape(s,new C.Vec3(x,y,z))}
   if(kind==='bowl'){
    // Open compound collider: no invisible lid. The rim catches loose pieces.
    const r=.072,h=.061;
    mesh(g,new T.CylinderGeometry(r,r,.008,32),cream,0,-h/2,0);
    for(let n=0;n<16;n++){
     const a=n*Math.PI/8,x=Math.sin(a)*r,z=Math.cos(a)*r;
     const v=oval(g,n%2?cream:0xffe0c2,x,0,z,.017,.035,.007);
     v.rotation.y=a;
     const rot=new C.Quaternion();rot.setFromAxisAngle(new C.Vec3(0,1,0),a);
     b.addShape(new C.Box(new C.Vec3(.015,h/2,.004)),new C.Vec3(x,0,z),rot);
     b.addShape(new C.Box(new C.Vec3(.014,.004,.015)),new C.Vec3(x*.8,-h/2,z*.8),rot);
    }
    shape(new C.Box(new C.Vec3(.049,.004,.049)),0,-h/2,0);
    const lip=mesh(g,new T.TorusGeometry(r,.004,8,40),0xc89550,0,h*.5,0);lip.rotation.x=Math.PI/2;
    shadow(o.shade,0,0,.2,.2)
   }else if(kind==='tool'){
    o.jaws=[];
    for(const side of [-1,1]){
     const jaw=new T.Group();jaw.position.z=-.027;g.add(jaw);
     if(fittings.shears)for(let j=0;j<10;j++)oval(jaw,0xffefd8,side*.01+.022*Math.sin(j*.628),.005,.065+.028*Math.cos(j*.628),.004,.004,.004);
     const ring=mesh(jaw,new T.TorusGeometry(.022,.0055,9,28),fittings.shears?0xd49a48:edge,side*.01,0,.065);
     ring.rotation.x=Math.PI/2;ring.scale.y=1.3;
     box(jaw,0xd59944,side*.004,0,.019,.008,.009,.047);
     const blade=box(jaw,0xffce76,0,side*.002,-.054,.012,.004,.108);
     blade.geometry=block;o.jaws.push({jaw,side});jaw.rotation.y=side*.235
    }
    oval(g,0xfff5d4,0,.008,-.027,.009,.006,.009);
    shape(new C.Box(new C.Vec3(.04,.008,.095)),0,0,-.027)
   }else if(kind==='leaf'){
    leaf(g,0,0,spec.side);shape(new C.Box(new C.Vec3(.028,.004,.012)))
   }else if(kind==='head'){
    bloom(g,spec.i,0);shape(sphere(.026))
   }else{
    const half=spec.len/2;
    oval(g,0x65824b,0,0,0,.004,.004,half);
    shape(new C.Box(new C.Vec3(.004,.005,half)));
    if(kind==='flower'){bloom(g,spec.i,-half);shape(sphere(.022),0,0,-half)}
    for(const l of spec.leaves)leaf(g,l.side*.027,l.z,l.side)
   }
   if(o.len)shadow(o.shade,0,0,.029,o.len*1.38);
   if(kind==='flower'||kind==='head')shadow(o.shade,0,-(o.len||0)/2,.101,.09);
   if(kind==='leaf')shadow(o.shade,0,0,.078,.041);
   if(kind==='tool'){shadow(o.shade,0,.04,.12,.106);shadow(o.shade,0,-.05,.062,.17)}
   g.traverse(m=>m.userData.item=o);world.addBody(b);owned.push(o);return o
  }
  function remove(o){
   world.removeBody(o.b);root.remove(o.g,o.shade);owned.splice(owned.indexOf(o),1)
  }
  const full=i=>({kind:'flower',i,len:.248,leaves:[{side:1,z:-.022},{side:-1,z:.04}]});
  const tray=document.createElement('div');tray.className='plush-stems';ui.append(tray);
  const bins=types.map((f,i)=>{
   const bin=document.createElement('div');bin.className='plush-bin';bin.title=f.name+' · 拖到桌面';
   bin.onpointerdown=e=>{
    if(xr||mouseId!==null||!state.stock[f.id])return;
    e.preventDefault();target(e);
    const p=plane(.082),o=take(i,p);if(!o)return;
    mouseId=e.pointerId;canvas.setPointerCapture(mouseId);grab('mouse',o,p);
    const g=grips.get('mouse');g.y=.082;g.angle=g.tilt=0;move('mouse',p)
   };
   tray.append(bin);return bin
  });
  function refill(){
   for(const rack of slots){
    const n=state.stock[types[rack.i].id]||0;
    if(n===rack.n)continue;
    rack.n=n;rack.plants.clear();
    const bin=bins[rack.i],flower=types[rack.i];bin.replaceChildren();
    bin.setAttribute('aria-label',flower.name+' '+n+' 枝');
    for(let j=0;j<Math.min(n,9);j++){
     const img=new Image();img.src=flower.img;img.alt='';img.draggable=false;
     img.style.left=(50+(j-(Math.min(n,9)-1)/2)*10)+'%';
     img.style.transform='translateX(-50%) rotate('+((j-(Math.min(n,9)-1)/2)*7)+'deg)';
     img.style.bottom=(4+j%2*10)+'%';bin.append(img)
    }
    const count=document.createElement('small');count.textContent=n;bin.append(count);
    for(let k=0;k<n;k++){
     const x=(k%3-1)*.042,z=(Math.floor(k/3)%3-1)*.043;
     const h=.093+.038*(1-Math.floor(k/3)%2)+.009*(k%2)+.028*Math.floor(k/9);
     oval(rack.plants,0x688852,x,h/2,z,.0035,h/2,.0035);
     const head=bloom(rack.plants,rack.i,z);head.position.set(x,h,z);head.scale.setScalar(.85);head.rotation.set(.56+(k%3)*.1,(k*1.34)%6,.12*Math.sin(k));
    }
    rack.group.traverse(m=>m.userData.slot=rack.i)
   }
   $('header span').textContent='花架 '+slots.reduce((n,s)=>n+s.n,0)+' 枝';
  }
  for(let i=0;i<7;i++){
   const group=new T.Group(),plants=new T.Group();group.add(plants);group.position.set((i-3)*.149,0,-.267);root.add(group);
   box(group,edge,0,.031,0,.144,.062,.123);box(group,cream,0,.061,0,.142,.011,.12);
   for(const x of [-.06,-.04,-.02,0,.02,.04,.06])oval(group,edge,x,.036,.061,.013,.032,.008);
   oval(group,colors[i],0,.034,.069,.014,.014,.006);
   group.visible=false;slots.push({group,plants,i,n:-1})
  }
  const trimmed=state.trimmed ||= {};
  for(const f of types)if(trimmed[f.id])trimmed[f.id].length=Math.min(trimmed[f.id].length,state.stock[f.id]||0);
  function take(i,pos){
   const id=types[i].id;if(!state.stock[id])return;
   state.stock[id]--;refill();return make(trimmed[id]?.pop()||full(i),pos)
  }
  function packed(){
   return owned.map(({kind,i,len,side,leaves,g})=>({kind,i,len,side,leaves,pos:g.position.toArray(),rot:g.quaternion.toArray()}))
  }
  if(state.tableItems?.length){
   for(const s of state.tableItems)make(s,V().fromArray(s.pos),Q().fromArray(s.rot))
  }else{
   if(stage==='morning'){take(6,V(-.315,.03,.009));take(1,V(.244,.03,-.079))}
   make({kind:'tool'},V(.32,.022,.138));
  }
  refill();
  if(!owned.some(o=>o.kind==='bowl'))make({kind:'bowl'},V(.43,.04,-.057));
  function snapshot(){
   state.tableItems=packed();
   if(stand&&!settling)state.business.stand=stand.read();
   if(!settling)save();dirty=0
  }
  function changed(){dirty=performance.now()+850}
  const point=(o,x,y,z)=>V(x,y,z).applyQuaternion(o.g.quaternion).add(o.g.position);
  function unlink(o,l){
   const p=point(o,l.side*.027,0,l.z),q=o.g.quaternion.clone();
   const j=o.leaves.indexOf(l);o.leaves.splice(j,1);
   o.g.remove(o.g.children[1+(o.kind==='flower'?1:0)+j]);
   const part=make({kind:'leaf',side:l.side},p,q);part.b.velocity.set(l.side*.08,.115,.03);changed();return part
  }
  function snip(tool){
   if(performance.now()<closedUntil)return;
   closedUntil=performance.now()+185;
   const at=point(tool,0,0,-.094);
   let best=.042,hit;
   for(const o of owned){
    if(!o.len)continue;
    const p=at.clone().sub(o.g.position).applyQuaternion(o.g.quaternion.clone().invert());
    const h=o.len/2;
    for(const l of o.leaves){
     const d=p.distanceTo(V(l.side*.027,0,l.z));
     if(d<best){best=d;hit={o,l}}
    }
    const z=clamp(p.z,-h,h),d=Math.hypot(p.x,p.y,p.z-z);
    if(d<best&&Math.abs(z)<h+.001){best=d;hit={o,z}}
   }
   effect(hit?940:510);
   if(!hit)return;
   const {o,l,z}=hit;
   if(l){unlink(o,l);return}
   const h=o.len/2,q=o.g.quaternion.clone(),head=o.kind==='flower'&&z< -h+.037;
   if(!head&&(z< -h+.012||z>h-.012))return;
   if(head&&!state.sandboxMode)FlowerBooks.waste(state,o.i);
   const split=head?-h:z;
   const parts=[];
   if(head)parts.push(make({kind:'head',i:o.i},point(o,0,0,-h),q));
   for(const [a,b,k] of [[-h,split,o.kind],[split,h,'stem']]){
    if(b-a<.001)continue;
    const c=(a+b)/2;
    const leaves=o.leaves.filter(v=>v.z>=a&&v.z<b).map(v=>({...v,z:v.z-c}));
    parts.push(make({kind:k,i:o.i,len:b-a,leaves},point(o,0,0,c),q));
   }
   for(const [id,g] of grips)if(g.o===o){
    const pos=o.g.position.clone().sub(g.offset);
    const gripZ=pos.clone().sub(o.g.position).applyQuaternion(q.clone().invert()).z;
    const kept=gripZ<split?parts[0]:parts[1];
    hold(id,kept,pos,g.current||g.rot)
   }
   remove(o);
   const falling=parts.find(v=>!held(v));if(falling)falling.b.velocity.set(-.055,.13,.025);changed()
  }
  function held(o){return [...grips.values()].some(g=>g.o===o)}
  function hold(id,o,p,rot=Q()){
   o.b.type=C.Body.KINEMATIC;o.b.wakeUp();o.b.collisionResponse=o.kind==='bowl';
   o.b.velocity.setZero();o.b.angularVelocity.setZero();
   grips.set(id,{o,offset:o.g.position.clone().sub(p),prev:p.clone(),time:performance.now(),rot:rot.clone(),q:o.g.quaternion.clone(),v:V()});
   changed()
  }
  function grab(id,o,p,rot=Q(),leafHit){
   if(!o)return;
   if(leafHit)o=unlink(o,leafHit);
   if(held(o))return;
   hold(id,o,p,rot);effect(345);
   if(o.kind==='bowl')tip('握住碗沿，Shift ＋ 滚轮抬高，松开 Shift 再滚动就能倒出来');
   if(o.kind==='tool')tip('剪口对准想剪的地方，按空格合剪，或松手剪下');
  }
  function move(id,p,rot=Q()){
   const g=grips.get(id);if(!g)return;
   const now=performance.now(),dt=Math.max(.009,(now-g.time)/1000);
   g.v.lerp(p.clone().sub(g.prev).divideScalar(dt),.45);g.prev.copy(p);g.time=now;
   g.current=rot.clone();
   const delta=rot.clone().multiply(g.rot.clone().invert());
   const {o}=g;o.g.position.copy(g.offset).applyQuaternion(delta).add(p);
   o.g.quaternion.copy(delta).multiply(g.q);
   o.g.position.y=Math.max(.008,o.g.position.y);
   if(o.kind==='bowl'){
    o.g.position.y=Math.max(.036,o.g.position.y);
    o.b.velocity.copy(g.v.clone().clampLength(0,1.3))
   }
   o.b.position.copy(o.g.position);o.b.quaternion.copy(o.g.quaternion);o.b.aabbNeedsUpdate=true;
  }
  function drop(id,cancel=false){
   if(stand?.drop(id,cancel))return;
   const g=grips.get(id);if(!g)return;
   grips.delete(id);const {o}=g,p=o.g.position;
   if(o.kind==='tool'&&id==='mouse'&&!cancel&&!g.squeezed&&!g.cut)snip(o);
   if(o.kind==='tool'&&id==='mouse'){
    cursor.visible=false;
    // Rest the shears behind the cut instead of covering a loose blossom.
    if(!cancel&&p.z<.205){p.z+=.087;o.b.position.copy(p)}
   }
   o.b.type=C.Body.DYNAMIC;o.b.collisionResponse=true;o.b.wakeUp();
   const velocity=performance.now()-g.time<90&&!cancel?g.v.clone().clampLength(0,.9):V();
   if(id==='mouse')velocity.multiplyScalar(.13);
   if(o.kind==='bowl')velocity.multiplyScalar(.35);
   o.b.velocity.copy(velocity);
   if(!cancel&&stand?.add(o,p)){remove(o);return}
   if(!cancel&&p.y<.21&&(p.z<-.18||id==='mouse'&&p.z>.34)&&o.kind==='flower'&&o.len>=.09){
    const id=types[o.i].id;
    if(o.leaves.length!==2||o.len!==.248)(trimmed[id] ||= []).push({kind:'flower',i:o.i,leaves:o.leaves,len:o.len});
    state.stock[id]++;remove(o);refill();effect(675)
   }else if(!cancel&&p.y<.17&&p.z>.15&&p.z<.275&&Math.abs(p.x+.416)<.083&&['leaf','stem','head'].includes(o.kind)){
    if(o.kind==='leaf')state.morning.leaves=(state.morning.leaves||0)+1;
    remove(o);effect(340)
   }
   changed()
  }
  const ray=new T.Raycaster();
  function target(e){
   const r=canvas.getBoundingClientRect();
   ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),cam);
   const hit=ray.intersectObject(root,true).find(v=>{for(let a=v.object;a;a=a.parent)if(!a.visible)return false;
    return v.object.userData.item||v.object.userData.slot!=null||v.object.userData.action});
   if(hit)return hit;
   // Pick through the openings of the finger loops, and near slender stems.
   let best=.013,near;
   for(const o of owned){
    const p=plane(o.g.position.y),v=o.g.worldToLocal(p.clone());
    const tool=o.kind==='tool';
    if(tool&&Math.abs(v.x)<.045&&v.z>-.018&&v.z<.075)return {object:o.g,point:p};
    if(o.len&&Math.abs(v.z)<o.len/2&&Math.abs(v.x)<best){best=Math.abs(v.x);near={object:o.g,point:p}}
   }
   return near
  }
  const localPoint=(p)=>root.worldToLocal(p.clone());
  function plane(y){
   return ray.ray.intersectPlane(new T.Plane(up,-y),V())
  }
  let mouseId=null;
  canvas.onpointerdown=e=>{
   if(xr||mouseId!==null)return;
   const hit=target(e);
   
   if(stand&&!stand.scan&&plane(.093).distanceTo(V(0,.093,.077))<.049&&stand.pick('mouse',plane(.093),Q(),'turn')){
    mouseId=e.pointerId;canvas.setPointerCapture(mouseId);return
   }
   if(!hit)return;
   const data=hit.object.userData,at=localPoint(hit.point);
   if(stand&&data.action&&stand.pick('mouse',at,Q(),data.action)){
    mouseId=e.pointerId;canvas.setPointerCapture(mouseId);return
   }
   let o=data.item,l;
   if(!o){
    const p=plane(.047);o=take(data.slot,p);if(!o)return;
   }else if(o.leaves){
    const v=at.clone().sub(o.g.position).applyQuaternion(o.g.quaternion.clone().invert());
    l=o.leaves.find(a=>a.side*v.x>.009&&Math.abs(a.z-v.z)<.026)
   }
   if(!o)return;
   mouseId=e.pointerId;canvas.setPointerCapture(mouseId);
   const y=o.kind==='tool' ? .027:o.kind==='bowl' ? .04:.082;
   grab('mouse',o,plane(y),Q(),l);
   const g=grips.get('mouse');
   if(!g)return;
   g.y=y;g.offset.y=0;g.angle=0;g.tilt=0;
   if(o.kind==='tool')g.offset=V(0,0,.094).applyQuaternion(o.g.quaternion);
   move('mouse',plane(y));
  };
  function mouseMove(e){
   const a=stand?.holds.get('mouse');
   if(a){
    target(e);const p=plane(a.key==='scan'?.076:.093);
    if(a.key==='scan')p.y=.185;
    stand.move('mouse',p,Q().setFromAxisAngle(up,a.spin||0));return
   }
   const g=grips.get('mouse');
   if(!g){canvas.style.cursor=target(e)?'grab':'default';return}
   canvas.style.cursor='grabbing';target(e);
   move('mouse',plane(g.y),Q().setFromEuler(new T.Euler(g.tilt,g.angle,0,'YXZ')));
   if(g.o.kind==='tool'){
    cursor.visible=true;cursor.position.copy(point(g.o,0,.009,-.094));
   }
  }
  canvas.onpointermove=mouseMove;
  canvas.onpointerup=e=>{if(e.pointerId!==mouseId)return;mouseMove(e);drop('mouse');mouseId=null};
  canvas.onlostpointercapture=e=>{if(e.pointerId===mouseId){drop('mouse',true);mouseId=null}};
  canvas.onpointercancel=()=>{drop('mouse',true);mouseId=null};
  canvas.onwheel=e=>{
   const standGrip=stand?.holds.get('mouse');
   if(standGrip?.key==='turn'&&(stand.ready||stand.read().mode==='vase')){
    e.preventDefault();standGrip.spin=(standGrip.spin||0)+Math.sign(e.deltaY)*.21;
    stand.move('mouse',standGrip.at,Q().setFromAxisAngle(up,standGrip.spin));return
   }
   const g=grips.get('mouse');if(!g)return;e.preventDefault();
   if(e.shiftKey)g.y=clamp(g.y-Math.sign(e.deltaY)*.02,.015,.32);
   else if(g.o.kind==='bowl'||e.altKey)g.tilt+=Math.sign(e.deltaY)*.26;
   else g.angle+=Math.sign(e.deltaY)*.18;
   mouseMove(e)
  };
  let paused=false,angle=0,distance=0;
  const keys=new Set();
  function resetView(){angle=distance=0;keys.clear();orient()}
  function orient(){
   const side=lens.value==='guest'?-1:1;
   cam.position.set(1.065*Math.sin(angle)*side,1.64,(1.065*Math.cos(angle)-.025)*side);
   cam.lookAt(0,.035,-.025*side);
   cam.zoom=1+distance;cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
   art.style.transform='scale('+Math.max(1,1+distance*.32)+')'
  }
  function navigate(dt){
   if(!keys.size||grips.size||stand?.holds.size)return;
   const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
   angle+=axis('KeyD','KeyA')*dt*1.5;
   distance=clamp(distance+axis('KeyW','KeyS')*dt*.85,-.25,.65);orient()
  }
  const keyup=e=>keys.delete(e.code),blur=()=>keys.clear();
  window.addEventListener('keyup',keyup,true);window.addEventListener('blur',blur);
  function keydown(e){
   if(dead)return;
   e.stopImmediatePropagation();
   if(e.code==='Space'){
    e.preventDefault();const g=grips.get('mouse');
    if(g?.o.kind==='tool'&&!e.repeat){snip(g.o);g.cut=true}
   }
   if(xr||paused||e.altKey||e.ctrlKey||e.metaKey)return;
   if(['KeyW','KeyS','KeyA','KeyD','KeyR'].includes(e.code)){
    e.preventDefault();
    if(e.code==='KeyR'){if(!grips.size&&!stand?.holds.size)resetView()}
    else keys.add(e.code)
   }
   if(e.code==='Escape'){e.preventDefault();ShopControls.open(ui)}
  }
  window.addEventListener('keydown',keydown,true);
  const lens=$('.counter-side')
  const guest=document.getElementById('npc-figure')
  const art=document.createElement('div');art.className='original-room';ui.prepend(art);
  const lip={bay:45,berry:69,moon:69,paris:68,velvet:67}[tone[0]];
  art.style.setProperty('--counter-lip',lip+'%');
  const patron=new Image();patron.className='across';
  if(stage==='order'&&!state.sandboxMode&&guest?.alt&&guest.getAttribute('src')){
   patron.src=guest.src;patron.alt=guest.alt;art.append(patron)
  }
  let host=null;
  function setSide(){
   if(xr||grips.size||stand?.holds.size){lens.value=lens.dataset.side;return}
   const outside=lens.value==='guest';
   lens.dataset.side=lens.value;
   const bay=tone[0]==='bay';
   art.style.backgroundImage='url("assets/'+(bay?(outside?'guest':'checkout-table'):(outside?'florist-hosts':'florist-rooms'))+'.webp")';
   art.style.backgroundSize=bay?'100% 100%':'200.5% 200.5%';
   art.style.backgroundPosition=bay?'center':'var(--room-position)';
   patron.hidden=outside;
   resetView()
   resize()
  }
  lens.onchange=setSide
  function resize(){
   if(xr)return;
   const a=innerWidth/innerHeight,w=Math.max(1.25,1.34*a);
   const shift=tone[0]==='bay'&&lens.value==='first'?.072*w:0;
   Object.assign(cam,{left:-w/2+shift,right:w/2+shift,top:1.52*.735,bottom:-1.52*.265});
   cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setSize(innerWidth,innerHeight,false)
  }
  setSide();window.addEventListener('resize',resize);
  function portrait(){
   // Render the actual geometry without the room, guides or hands.
   const studio=new T.Scene(),subject=stand.bunch.clone();
   const eye=new T.OrthographicCamera(-.23,.23,.23,-.23,.01,3);
   subject.position.set(0,-.058,0);studio.add(subject);
   eye.position.set(0,.42,.78);eye.lookAt(0,0,0);
   studio.add(new T.HemisphereLight(0xfffaf2,0xffdbd1,1.65),lamp.clone());
   renderer.xr.enabled=false;renderer.setPixelRatio(1);renderer.setSize(512,512,false);
   renderer.render(studio,eye);
   return canvas.toDataURL('image/png')
  }
  function exit(practice){
   if(dead)return;
   if(xr){xr.end();return}
   for(const id of [...(stand?.holds.keys()||[])])stand.drop(id,true);
   for(const id of grips.keys())drop(id,true);
   if(practice){
    for(const o of [...owned])if(o.kind==='flower'){
     const id=types[o.i].id;
     if(o.leaves.length!==2||o.len!==.248)(trimmed[id] ||= []).push({kind:'flower',i:o.i,leaves:o.leaves,len:o.len});
     state.stock[id]++;remove(o);
    }
   }
   if(settling)try{order.image=portrait()}catch{order.image=null}
   dead=true;window.removeEventListener('pagehide',flush);snapshot();renderer.setAnimationLoop(null);renderer.dispose();
   for(const s of [...forms,...materials,...textures])s.dispose();
   window.removeEventListener('keyup',keyup,true);window.removeEventListener('blur',blur);
   params.audio?.close();window.removeEventListener('resize',resize);window.removeEventListener('keydown',keydown,true);
   ui.close();ui.remove();if(settling)order.commit(settling);else if(practice)lesson();else finish()
  }
  ui.oncancel=e=>e.preventDefault();$('.leave').onclick=()=>exit(false);$('.tutorial').onclick=()=>exit(true);
  ui.desk={pause(on){
   keys.clear();paused=on;
   if(on){drop('mouse',true);mouseId=null;snapshot()}
  },reset:resetView,leave:()=>exit(false)};
  ShopControls.mount($('header'),ui);
  const roomInput=makeRoomControls(T,scene,root,{forms,materials,textures},()=>{
   for(const [id,h] of hands){h.lock=true;h.pinched=false;h.dot.visible=false;drop(id,true)}
  },()=>xr?.end());
  function nearest(id,at,q){
   if(stand?.pick(id,at,q))return;
   let dist=.045,object,l;
   for(const o of owned){
    const p=at.clone().sub(o.g.position).applyQuaternion(o.g.quaternion.clone().invert());
    const part=o.leaves?.find(a=>p.x*a.side>.009&&p.distanceTo(V(a.side*.027,0,a.z))<.028);
    const z=o.len?clamp(p.z,-o.len*.5,o.len*.5):o.kind==='tool'?clamp(p.z,-.02,.06):0;
    const d=part?0:o.kind==='bowl'?Math.hypot(Math.hypot(p.x,p.z)-.072,Math.max(0,Math.abs(p.y)-.03)):Math.hypot(p.x,p.y,p.z-z);
    if(d<dist&&(!held(o)||part)){dist=d;object=o;l=part}
   }
   if(!object&&at.z<-.18&&at.z>-.36&&at.y<.24&&at.y>0&&Math.abs(at.x)<.525){
    object=take(clamp(Math.round(at.x/.149)+3,0,6),at);
   }
   grab(id,object,at,q,l)
  }
  function track(frame){
   const space=renderer.xr.getReferenceSpace(),view=frame.getViewerPose(space);
   if(!view||xr.visibilityState==='hidden'){
    roomInput.hide();
    for(const [id,h] of hands){h.lock=true;h.dot.visible=false;drop(id,true)}
    return
   }
   if(!anchor){
    roomInput.reset(view.transform);
    const pos=view.transform.position,fwd=V(0,0,-1).applyQuaternion(view.transform.orientation);
    fwd.y=0;fwd.normalize();root.rotation.y=Math.atan2(-fwd.x,-fwd.z);
    root.position.copy(pos).addScaledVector(fwd,.49);root.position.y+=height-.36;root.updateMatrixWorld(true);anchor=true
   }
   for(const id of ['left','right']){
    const src=Array.from(xr.inputSources).find(s=>s.handedness===id&&s.hand);
    const joint=n=>{const key=src?.hand.get(n);return key&&frame.getJointPose(key,space)?.transform};
    const thumb=joint('thumb-tip'),index=joint('index-finger-tip'),wrist=joint('wrist');
    const h=hands.get(id);
    if(roomInput.sample(id,joint,view.transform,!!(grips.size||stand?.holds.size),performance.now())){
     h.lock=true;h.dot.visible=false;h.pinched=false;continue
    }
    if(!thumb||!index||!wrist){
     h.dot.visible=false;h.missing ||= performance.now();
     if(performance.now()-h.missing>320){h.lock=true;h.pinched=false;drop(id,true)}
     const a=stand?.holds.get(id);if(a)a.since=0;continue
    }
    h.missing=0;
    const a=V().copy(thumb.position),b=V().copy(index.position),d=a.distanceTo(b);
    const p=localPoint(a.lerp(b,.5)),q=Q().copy(wrist.orientation);
    q.premultiply(root.quaternion.clone().invert());
    h.dot.visible=true;h.dot.position.copy(p);
    if(d>.039){h.lock=false;h.pinched=false;drop(id);continue}
    if(h.lock)continue;
    if(!h.pinched&&d<.026){nearest(id,p,q);h.pinched=true;const g=grips.get(id);if(g?.o.kind==='tool')g.squeezed=true}
    if(!h.pinched)continue;
    if(stand?.holds.has(id)){stand.move(id,p,q);continue}
    move(id,p,q);
    const g=grips.get(id);
    if(g?.o.kind==='tool'){
     if(d>.022)g.squeezed=false;
     if(d<.013&&!g.squeezed){snip(g.o);g.squeezed=true;g.cut=true}
    }
   }
  }
  if(navigator.xr?.isSessionSupported)navigator.xr.isSessionSupported('immersive-ar').then(ok=>{lift.hidden=$('.ar').hidden=!ok}).catch(()=>{});
  $('.ar').onclick=async()=>{
   try{
    const session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['local','hand-tracking']});
    surface.visible=true;slots.forEach(s=>s.group.visible=true);xr=session;anchor=false;drop('mouse',true);mouseId=null;
    for(const id of ['left','right']){
     const dot=oval(root,id==='left'?0x91bbd7:0xffaf9d,0,0,0,.008,.008,.008);
     dot.visible=false;hands.set(id,{dot,lock:true})
    }
    session.addEventListener('end',()=>{
     roomInput.hide();
     for(const [id,h] of hands){drop(id,true);root.remove(h.dot)}hands.clear();
     surface.visible=false;slots.forEach(s=>s.group.visible=false);xr=null;root.position.set(0,0,0);root.rotation.set(0,0,0);setSide();if(settling)exit(false)
    },{once:true});
    renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local');
    await renderer.xr.setSession(session);
   }catch(e){xr?.end();tip('房间模式需要浏览器授权手部追踪和空间访问')}
  };
  function run(t,frame){
   if(dead)return;
   if(frame&&xr)track(frame);
   if(paused||roomInput.paused){last=t;renderer.render(scene,xr?cameraXR:cam);return}
   if(!xr)navigate(Math.min(.05,(t-last)*.001||0));
   const a=stand?.holds.get('mouse');if(a?.key==='scan'&&a.since&&!document.hidden)stand.move('mouse',a.at,Q());
   for(const g of grips.values())if(g.o.kind==='bowl'&&performance.now()-g.time>50)g.o.b.velocity.setZero();
   world.step(1/90,Math.min(.06,(t-last)*.001||.016),6);last=t;
   for(const o of owned){
    if(!held(o)){
     if(o.b.position.y<-.28){
      o.b.position.set(o.kind==='tool' ? .31:-.25,.06,.09);o.b.velocity.setZero();o.b.angularVelocity.setZero();o.b.quaternion.set(0,0,0,1);o.b.wakeUp();changed()
     }
     o.g.position.copy(o.b.position);o.g.quaternion.copy(o.b.quaternion)
    }
    const dir=V(0,0,1).applyQuaternion(o.g.quaternion);
    o.shade.position.set(o.g.position.x+.005,0,o.g.position.z+.006);
    o.shade.rotation.y=Math.atan2(dir.x,dir.z);
    o.shade.visible=o.g.position.y<.09&&Math.abs(o.g.position.x)<.52&&Math.abs(o.g.position.z)<.31;
    if(o.jaws)for(const {jaw,side} of o.jaws)jaw.rotation.y=side*(performance.now()<closedUntil ? .045:.235)
   }
   if(dirty&&performance.now()>dirty&&!grips.size)snapshot();
   if(performance.now()-tipTime>6200)hint.hidden=true;
   if(host?.visible)host.animateHost(t*.001);
   renderer.render(scene,xr?cameraXR:cam)
  }
  function flush(){if(!dead)snapshot()}
  window.addEventListener('pagehide',flush);
  const display=state.album?.find(s=>s.id===state.business?.displayId);
  if(display?.recipe){
   const exhibit=new T.Group(),parts=new T.Group();root.add(exhibit);exhibit.add(parts);
   const stems=display.spatial?.stems||display.recipe.stems.map((s,j)=>{
    const i=types.findIndex(f=>f.id===s.flowerId),x=(s.angle||0)*.16+(s.xOffset||0)*.09,z=(s.zLayer||0)*.003;
    return {i,h:clamp((s.heightScale||1)*.15,.07,.205),radius:Math.min(.145,Math.hypot(x,z)),a:Math.atan2(z,x),len:.246,leaves:[{side:j%2?1:-1}]}
   }).filter(s=>s.i>=0);
   buildFloralModel({T,V,oval,bloom,parts,stems});
   parts.rotation.y=display.spatial?.yaw||0;
   oval(exhibit,cream,0,-.022,0,.066,.064,.066);
   oval(exhibit,edge,0,.017,0,.048,.009,.048);
   exhibit.position.set(-.48,.061,-.07);exhibit.scale.setScalar(.69);
   plaque(-.446,.034,.13,'我的作品')
  }
  if(room){
   let label;
   stand=spatialStand({T,V,Q,root,mesh,oval,box,bloom,plaque,tip,effect,edge,cream,forms,materials,textures,mat,changed,goldSilk:fittings.silk,
    restore:state.business.stand,sell:order.sell,
    label(t){
     hint.textContent=t;hint.hidden=false;tipTime=performance.now();
     if(!label){label=plaque(0,.283,.39,t)}
     const texture=label.material.map,cv=texture.image;
     cv.width=1152;cv.height=138;const ctx=cv.getContext('2d');ctx.textAlign='center';ctx.font='bold 53px Microsoft YaHei';
     ctx.fillStyle=['moon','velvet'].includes(tone[0])?'#fff4db':tone[4];ctx.fillText(t,576,88,1110);texture.needsUpdate=true;label.scale.y=.64;
    },
    returnStem(s){make({kind:'flower',i:s.i,len:s.len,leaves:s.leaves},V(-.285,.04,.03))},
    done(data){settling=data;setTimeout(()=>exit(false),120)}
   });
  }
  snapshot();renderer.setAnimationLoop(run);
  if(room){
   const method=document.createElement('select');method.setAttribute('aria-label','花束技法');
   method.add(new Option('自然搭配','natural'));method.add(new Option('螺旋练习','spiral'));method.add(new Option('薄荷瓶插','vase'));
   method.value=stand.read().mode;
   method.onchange=()=>{
    if(!stand.setMode(method.value)){method.value=stand.read().mode;tip('先退回到一枝，再切换技法')}
   };
   $('.counter-side').before(method);hint.hidden=true
  }
  if(!room)tip('拿花试剪 · 滚轮转动 · Shift ＋ 滚轮抬高');
 }
 return {open}
})();
