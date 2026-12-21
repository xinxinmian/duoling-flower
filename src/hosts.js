/* Local +Z is the face, +Y is up. The counter passes through y=0. */
(function(T){
const themes={bay:['#fff8ef','#83adc6','#ffac89'],berry:['#fff3da','#dc7778','#ffeaca'],moon:['#aca2b7','#9777c2','#ffdf95'],velvet:['#332638','#641630','#e6ad5b'],paris:['#f1be89','#fff1db','#d66470']}
function make(id){
 const [fur,cloth,trim]=themes[id],night=id==='velvet',cat=id==='bay',rabbit=id==='berry',mouse=id==='moon',bear=id==='paris'
 const root=new T.Group(),mats=new Map(),sphere=new T.SphereGeometry(1,28,20),bead=new T.SphereGeometry(1,12,9)
 root.name=id
 const group=(p,name,x=0,y=0,z=0)=>{const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g}
 function mat(color,kind){
  const key=color+kind
  if(!mats.has(key)){
   const glint=kind==='glass',gold=kind==='brass'
   const m=new T.MeshStandardMaterial({color,roughness:glint?.16:gold?.3:.92,metalness:gold?.48:0})
   m.name=kind+' '+color;mats.set(key,m)
  }
  return mats.get(key)
 }
 function mesh(p,geo,col,x,y,z,kind='felt'){
  const o=new T.Mesh(geo,mat(col,kind));p.add(o);o.position.set(x,y,z);return o
 }
 function egg(p,col,x,y,z,w,h,d,r=0,kind='felt'){
  const o=mesh(p,Math.max(w,h,d)<.14?bead:sphere,col,x,y,z,kind)
  o.scale.set(w,h,d);o.rotation.z=r;return o
 }
 function cord(p,col,arr,width=.012,kind='thread'){
  const path=new T.CatmullRomCurve3(arr.map(a=>new T.Vector3(...a)))
  return mesh(p,new T.TubeGeometry(path,width>.03?48:12,width,7,false),col,0,0,0,kind)
 }
 const milk='#fff3dc',gold='#e5ac55',pink='#ff948b',nose=night?'#a16972':cat?'#f38780':'#733b34'
 function flower(p,x,y,z,s,color=milk){
  const g=group(p,'Petals',x,y,z);g.scale.setScalar(s)
  for(let j=0;j<5;j++){const a=j*2*Math.PI/5;egg(g,color,Math.sin(a)*.08,Math.cos(a)*.08,0,.047,.078,.034,-a)}
  egg(g,gold,0,0,.037,.05,.05,.035,0,'brass')
 }
 function bow(p,x,y,z,color,s=1){
  const g=group(p,'Bow',x,y,z);g.scale.setScalar(s)
  for(const side of [-1,1]){
   egg(g,color,.15*side,0,0,.17,.119,.076,side*.32)
   egg(g,color,.097*side,-.118,-.026,.055,.155,.04,side*.44)
   cord(g,milk,[[0,0,.059],[side*.19,.024,.079],[side*.245,.055,.069]],.006)
  }
  egg(g,gold,0,0,.064,.083,.085,.05,0,'brass');egg(g,milk,0,0,.102,.055,.055,.036,0,'glass');return g
 }
 function star(p,x,y,z,r){
  const shape=new T.Shape()
  for(let i=0;i<10;i++){const t=i*Math.PI/5,a=r*(i%2?.5:1);shape[i?'lineTo':'moveTo'](a*Math.sin(t),a*Math.cos(t))}
  shape.closePath();mesh(p,new T.ExtrudeGeometry(shape,{depth:.022,bevelSize:.009,bevelThickness:.01,bevelSegments:2}),gold,x,y,z,'brass')
 }
 function berry(p,x,y,z){
  egg(p,'#e84f5d',x,y,z,.112,.135,.073)
  for(let i=-1;i<=1;i++)egg(p,'#7c9a61',x+i*.048,y+.112,z+.045,.032,.066,.021,i*.92)
  for(const i of [-1,0,1])egg(p,milk,x+i*.046,y+(i?0:-.05),z+.07,.009,.014,.008)
 }
 const torso=group(root,'Apron')
 egg(torso,fur,0,.048,0,.69,.79,.56,0,'plush')
 // A single fitted panel follows the belly with a softly flared scalloped hem.
 const arms=[],panel=new T.PlaneGeometry(1,1,112,28),fabric=panel.attributes.position
 const fit=(u,t)=>{
  const y=.36-.782*t-.041*Math.pow(t,6)*Math.cos(u*16)
  const r=Math.sqrt(1-((y-.048)/.79)**2)+.037+.17*t**5+.013*t**2*Math.cos(16*u)
  return [.69*r*Math.sin(u),y,.562*r*Math.cos(u)]
 }
 const fabricColor=[]
 for(let i=0;i<fabric.count;i++){
  const u=fabric.getX(i)*2*Math.PI,t=.5-fabric.getY(i)
  fabric.setXYZ(i,...fit(u,t))
  const check=(rabbit||bear)?(.91+.042*Math.cos(u*31)+.05*Math.cos(t*35)):1
  fabricColor.push(...new T.Color(cloth).multiplyScalar(check).toArray().map(v=>Math.min(v,1)))
 }
 panel.computeVertexNormals()
 panel.setAttribute('color',new T.Float32BufferAttribute(fabricColor,3))
 const apron=mesh(torso,panel,'#ffffff',0,0,0,'linen')
 apron.material.vertexColors=true;apron.material.side=T.DoubleSide
 for(const t of [0,1]){
  const curve=new T.CatmullRomCurve3(Array.from({length:128},(_,i)=>new T.Vector3(...fit(i*Math.PI/64,t))),true)
  mesh(torso,new T.TubeGeometry(curve,192,t?.019:.016,6,true),t?trim:milk,0,0,0)
 }
 for(let i=-13;i<=13;i++){
  const a=i*.094
  cord(torso,milk,[-.025,0,.025].map(d=>{const [x,y,z]=fit(a+d,.928);return [x*1.008,y,z*1.008]}),.006)
 }
 for(let i=-1;i<=1;i++){
  const x=.11*i
  const p=egg(torso,night?'#4c1830':cloth,x,-.136,.579,.117,.13,.038)
  p.rotation.y=x*1.7
 }
 cord(torso,trim,[[-.216,-.084,.567],[0,-.105,.621],[.216,-.084,.567]],.011)
 for(let i=-1;i<=1;i++)egg(torso,milk,i*.068,-.16,.625,.018,.018,.01)

 for(const side of [-1,1]){
  egg(torso,fur,side*.34,-.685,.105,.252,.166,.307,0,'plush')
  const arm=group(torso,'Paw',side*.5,.356,.135);arms.push(arm)
  const shoulder=group(arm,'Sleeve',-side*.5,-.356,-.135)
  egg(shoulder,fur,side*.604,.305,.176,.232,.412,.259,side*.49,'plush')
  egg(shoulder,fur,side*.705,.087,.451,.222,.179,.213,side*.09,'plush')
  for(let i=-1;i<=1;i++)egg(shoulder,fur,side*.705+i*.091,.045,.587,.075,.087,.072,0,'plush')
  cord(torso,trim,[[side*.35,.415,.415],[side*.453,.593,.27],[side*.463,.703,0],[side*.365,.495,-.37],[side*.172,.274,-.545],[0,.136,-.603],[-side*.185,-.036,-.579],[-side*.374,-.12,-.505]],.046)
  egg(torso,gold,side*.355,.414,.445,.056,.056,.034,0,'brass')
  cord(torso,trim,[[side*.363,.402,.448],[side*.436,.18,.441],[side*.514,-.1,.39]],.015)
 }
 bow(torso,0,-.105,-.598,trim,.88).rotation.y=Math.PI
 if(!mouse)egg(torso,fur,0,-.478,-.472,.168,.16,.162,0,'plush')
 if(cat)for(const sign of [-1,1]){
  egg(arms[sign<0?0:1].children[0],pink,.705*sign,.106,.662,.057,.046,.015)
  for(let j=-1;j<=1;j++)egg(arms[sign<0?0:1].children[0],pink,.705*sign+.066*j,.169-.017*Math.abs(j),.642,.021,.022,.015)
 }
 if(cat){
  for(let i=-2;i<=2;i++)egg(torso,trim,.069*i,.121,.597,.055,.14,.041,-i*.34)
  flower(torso,0,.349,.522,.69)
 }else if(rabbit)berry(torso,0,.203,.58)
 else if(mouse)star(torso,0,.211,.591,.147)
 else if(night){bow(torso,0,.307,.534,trim,.85);egg(torso,'#a11c41',0,.279,.641,.059,.085,.041,0,'glass')}
 else{flower(torso,0,.207,.595,1.02,trim);for(let i of [-1,1])flower(torso,.22*i,.21,.555,.5,'#e9a6a0')}
 const head=group(root,'Head',0,1.114,.006)
 const W=cat?1.035:mouse?.842:rabbit?.89:.92,H=cat?.728:mouse?.688:.747,D=mouse?.713:.75
 const face=egg(head,fur,0,0,0,W,H,D,0,'plush')
 face.name='Cheeks'
 const shape=y=>1-(cat?.14:mouse?.104:.12)*y+.055*Math.exp(-((y+.32)**2)/.075)
 const bridge=(x,y)=>mouse?.081*Math.exp(-((x/.42)**2+((y+.144)/.304)**2)):0
 const front=(x,y)=>D*Math.sqrt(Math.max(0,1-(x/W/shape(y/H))**2-(y/H)**2))+bridge(x,y)
 const tint=(x,y,z)=>{
  const c=new T.Color(fur)
  if(z<.1)return c
  const d=Math.abs(x)
  const ivory=mouse?.98:bear?.63:rabbit?.47:0
  c.lerp(new T.Color('#fff5e8'),ivory/(1+Math.exp((y+.17+.13*Math.cos(d*6+Math.PI))*23)))
  if(!night)c.lerp(new T.Color('#ff837b'),.70*Math.exp(-(((d-(mouse?.499:.544))/.157)**2+((y+.177)/.096)**2)))
  return c
 }
 face.geometry=new T.SphereGeometry(1,72,54)
 const a=face.geometry.attributes.position,cols=[]
 for(let j=0;j<a.count;j++){
  const y=a.getY(j),x=a.getX(j)*shape(y),z=a.getZ(j)
  a.setXYZ(j,x,y,z+Math.max(z,0)*bridge(x*W,y*H)/D)
  cols.push(...tint(x*W,y*H,z*D).toArray())
 }
 face.geometry.setAttribute('color',new T.Float32BufferAttribute(cols,3));face.geometry.computeVertexNormals()
 face.material=new T.MeshStandardMaterial({vertexColors:true,roughness:1})
 face.material.name='plush face'
 for(const side of [-1,1]){
  if(!cat){
   const ear=group(head,'Ear',side*(rabbit?.394:mouse?.665:.681),rabbit?.965:mouse?.611:.547,-.108)
   ear.rotation.z=-side*(rabbit?(side<0?.42:.212):mouse?.636:.46)
   ear.rotation.y=-side*(mouse?.29:.09)
   const w=rabbit?.241:mouse?.49:night?.298:.33,h=rabbit?.711:mouse?.506:night?.362:.34
   const pinna=egg(ear,fur,0,0,0,w,h,mouse?.122:.172,0,'plush')
   pinna.name='Pinna'
   const inner=egg(ear,night?'#6c3f51':mouse?'#e7a4ac':'#f2a396',0,.015,mouse?.077:.103,w*(mouse?.855:.725),h*(rabbit?.833:.776),mouse?.071:.094,0,'suede')
   inner.geometry=sphere.clone()
   const pos=inner.geometry.attributes.position
   for(let k=0;k<pos.count;k++){const z=pos.getZ(k);if(z>0)pos.setZ(k,z*(1.5-.74*z*z))}
   inner.geometry.computeVertexNormals()
  }
  const ex=side*(mouse?.345:rabbit?.348:.36),ey=mouse?.004:rabbit?.01:.008
  const eye=group(head,'Eye',ex,ey,front(ex,ey)-.015)
  eye.rotation.y=side*(mouse?.32:.31)
  const scale=mouse?1.093:rabbit?.958:1
  eye.scale.set(scale,1,1)
  egg(eye,'#3f2229',0,0,0,.143,.156,.066,0,'glass')
  egg(eye,night?'#ffbe22':mouse?'#785044':'#784331',0,-.009,.021,.131,.143,.066,0,'glass')
  egg(eye,'#180f19',0,.016,.044,night?.069:.112,.12,.061,0,'glass')
  egg(eye,'#ffffff',-.043,.068,.101,.036,.036,.012)
  egg(eye,'#fff7de',.065,-.046,.092,.014,.014,.008)
  cord(eye,'#422333',[[-.124,.048,.02],[-.061,.137,.025],[.034,.154,.025],[.125,.084,.011]],.011)
  if(rabbit||bear)for(let j=0;j<2;j++)cord(eye,'#59312b',[[side*.107,.09-j*.023,.02],[side*.137,.105-j*.029,.019],[side*(.165-j*.006),.135-j*.039,.013]],.008)
  if(night||bear)egg(head,night?'#51404a':'#ffe6c8',side*.103,-.173,.688,.204,.15,.109,0,'plush')
  if(cat||mouse||night||rabbit)for(let k=0;k<(2);k++){
   const len=mouse?.986:rabbit?.878:1.1
   const x=mouse?.432:rabbit?.415:.566
   const y=-.155-k*.044
   cord(head,mouse?'#a28686':night?'#dac9b8':rabbit?'#bd8b75':'#825745',[[x*side,y,front(x,y)-.019],[side*(x+len)*.5,y+.018-k*.027,front(x,y)+.024],[len*side,y+.045-k*.081,.581]],(mouse||rabbit)?.0032:.005)
  }
  if(night)for(let k=0;k<4;k++){
   const x=side*(.074+.12*k),y=.49-.045*k
   egg(head,'#231a26',x,y,front(x,y),.035,.064,.026,side*.56)
  }
 }
 const ny=mouse?-.096:rabbit?-.091:-.094
 const lip=(x,y)=>night||bear?.809:front(x,y)+.014
 const snout=egg(head,mouse?'#dc7880':rabbit?'#c96d66':nose,0,ny,lip(0,ny),mouse?.057:rabbit?.056:.071,mouse?.043:.041,(mouse||rabbit)?.022:.043,0,'glass')
 snout.geometry=bead.clone()
 const np=snout.geometry.attributes.position
 for(let i=0;i<np.count;i++)np.setX(i,np.getX(i)*(.91+.4*np.getY(i)))
 snout.geometry.computeVertexNormals()
 const smile=mouse?.121:rabbit?.107:.147
 for(let i of [-1,1]){
  const pts=[[0,ny-.019],[0,ny-.069],[i*smile*.6,ny-.102],[i*smile,ny-.071]]
  cord(head,night?'#211321':'#703b36',pts.map(([x,y])=>[x,y,lip(x,y)]),.011)
 }
 if(mouse){

  const tail=group(torso,'Tail',0,-.478,-.43)
  cord(tail,'#eaa4a4',[[0,0,0],[.42,-.155,-.32],[.93,-.237,-.229],[1.149,.021,-.05],[1.006,.23,.011],[.896,.17,.053]],.036)
 }
 if(cat){
  const g=group(head,'Butterfly',0,.82,.29)
  for(const i of [-1,1]){
   for(let j=0;j<2;j++){
    const wing=group(g,'Wing',i*(j?.105:.134),j?-.057:.074,0);wing.rotation.z=i*(j?.87:-.83)
    egg(wing,'#192445',0,0,0,.095,j?.129:.192,.033)
    egg(wing,'#207ed9',0,0,.021,.071,j?.095:.156,.023)
    egg(wing,'#81dafa',0,-.028,.047,.046,j?.055:.094,.009)
    for(let k=-1;k<2;k++)egg(wing,milk,k*.037,j?.083:.123,.04,.01,.01,.009)
   }
   cord(g,'#17223b',[[0,0,0],[.016*i,.107,0],[.049*i,.156,0]],.007)
  }
  egg(g,'#132147',0,0,.057,.027,.135,.026)
 }
 if(rabbit){
  const hat=group(head,'Strawberry beret',-.342,.664,.379);hat.rotation.z=.36
  egg(hat,'#d95862',0,0,0,.51,.148,.452,0,'plush');berry(hat,.023,.172,.196);flower(hat,-.144,.046,.409,.77)
 }
 if(mouse){
  const arc=new T.TorusGeometry(.139,.044,10,28,Math.PI*1.52)
  mesh(head,arc,gold,-.579,.447,.297,'brass').rotation.z=1.26
  star(head,-.52,.501,.367,.062)
 }
 if(bear)bow(head,.525,.571,.553,trim,1.13)
 // Comb tapered tufts along each surface. Sample by triangle area to avoid pole clumps.
 let seed=137
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const pileMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1})
 pileMat.name='Brushed yarn'
 const patches=[],FibreNormal=new T.Vector3()
 root.traverse(o=>{if(o.isMesh&&o.material.name.startsWith('plush')&&o.scale.x>.105)patches.push(o)})
 for(const o of patches){
  const g=o.geometry.attributes,idx=o.geometry.index,facePart=o===face,ear=o.name==='Pinna',size=o.scale
  if(!idx||o.parent===torso&&o.position.y===.048)continue
  const xyz=[],norm=[],rgb=[],v=()=>new T.Vector3()
  const A=v(),B=v(),C=v(),D=v(),E=v(),P=v(),N=v(),L=v(),R=v(),F=v(),wind=v(),origin=v()
  const read=(p,k)=>p.fromBufferAttribute(g.position,k).multiply(size)
  const normal=(p,k)=>p.fromBufferAttribute(g.normal,k).divide(size).normalize()
  for(let j=0;j<idx.count;j+=3){
   const a=idx.getX(j),b=idx.getX(j+1),c=idx.getX(j+2)
   read(A,a);read(B,b).sub(A);read(C,c).sub(A)
   const area=R.crossVectors(B,C).length()*.5
   const count=Math.floor(area*(facePart?5350:ear?3350:1950)+rand())
   if(!count)continue
   normal(D,a);normal(E,b).sub(D);normal(F,c).sub(D)
   for(let n=0;n<count;n++){
    let u=rand(),v=rand();if(u+v>1){u=1-u;v=1-v}
    P.copy(A).addScaledVector(B,u).addScaledVector(C,v)
    N.copy(D).addScaledVector(E,u).addScaledVector(F,v).normalize()
    const {x,y,z}=P
    const cheek=facePart&&z>.25,short=cheek&&Math.abs(x)<.235&&y<.1&&y>-.33
    let len=(facePart?.04:ear?.029:.026)*(.72+.8*rand())*(short?.22:1)
    if(ear&&z>size.z*.74)continue
    const swirl=Math.sin(19*y+7*x)+.37*Math.sin(35*x-21*z)
    wind.set(facePart?x*1.64+.139*swirl:.21*swirl,ear?-.95:facePart?y*1.52-.22:-1,-.64+.12*swirl)
    L.copy(wind).addScaledVector(N,-wind.dot(N)).normalize().addScaledVector(N,.38+rand()*.45)
    L.x+=.18*(rand()-.5);L.y+=.27*(rand()-.5)
    R.crossVectors(L,N).normalize().addScaledVector(N,rand()-.5).multiplyScalar((short?.002:.005)*(.56+rand()))
    origin.copy(P).addScaledVector(N,-.0025)
    const tone=facePart?tint(x,y,z):o.material.color
    const light=.71+rand()*.42
    for(let k=0;k<3;k++){
     const end=k===2
     const d=end?len:0,r=end?0:k===0?-1:1
     xyz.push((origin.x+d*L.x+r*R.x)/size.x,(origin.y+d*L.y+r*R.y)/size.y,(origin.z+d*L.z+r*R.z)/size.z)
     const factor=light*(end?1.18:.92)
     rgb.push(Math.min(1,tone.r*factor),Math.min(1,tone.g*factor),Math.min(1,tone.b*factor))
     const nor=FibreNormal.copy(N).multiply(size).normalize()
     norm.push(nor.x,nor.y,nor.z)
    }
   }
  }
  if(xyz.length){
   const patch=new T.BufferGeometry()
   for(const [key,data] of [['position',xyz],['normal',norm],['color',rgb]])patch.setAttribute(key,new T.Float32BufferAttribute(data,3))
   const hairs=new T.Mesh(patch,pileMat);hairs.name='Nap';o.add(hairs)
  }
 }
 const ears=[],eyes=[]
 head.traverse(o=>{if(o.name==='Ear')ears.push([o,o.rotation.z]);if(o.name==='Eye')eyes.push(o)})
 const tail=root.getObjectByName('Tail')
 root.animateHost=(s,look=0)=>{
  const breath=Math.sin(s*2.22),nod=Math.sin(.93*s+1)
  head.position.y=1.114+.017*breath
  head.rotation.set(.036*Math.sin(s*1.75),.105*nod+look*.22,.062*Math.sin(s*1.43))
  const blink=Math.pow(Math.max(0,Math.cos(s*1.84+2)),180)
  for(const eye of eyes)eye.scale.y=1-.959*blink
  ears.forEach(([ear,base],i)=>{
   const twitch=Math.max(0,Math.cos(s*1.22+i*1.5))**12
   ear.rotation.z=base+(.03*breath+.102*twitch)*(i?-1:1)
   ear.rotation.x=.034*nod+twitch*.118
  })
  if(tail)tail.rotation.z=.086*Math.sin(s*2.5)
  const wave=Math.max(0,Math.sin(.96*s-1.1))**8
  arms[0].rotation.z=-.058*(breath+1)
  arms[1].rotation.z=.055*(1+nod)+wave*(.67+.16*Math.sin(11*s))
  arms[1].rotation.x=.155*wave
 }

 root.userData.theme=id
 return root
}
if(typeof module!=='undefined')module.exports=make;else window.makeShopHost=make
})(typeof THREE==='undefined'?require('./three.min.js'):THREE)
