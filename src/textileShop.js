/* Soft goods for the spatial shop. Geometry is authored in mm, scene units are metres.
   A batch shares one indexed mesh per material. Cut flowers and rack flowers reuse
   the same seven models, including edge fibres. No reference photographs. */
window.makeTextileShop=function({T,root,scene,forms,materials,textures,id,renderer,lamp}){
 const pi=Math.PI, tau=2*pi,{sin,cos,pow,abs,max,min,sqrt}=Math,vec=(...v)=>new T.Vector3(...v);
 const bay=id==='bay',moon=id==='moon',dark=id==='velvet',paris=id==='paris',berry=id==='berry';
 const style={
  bay:[0x82a9c8,0xffbe98,0xffead6,0x7895aa,0xc38d51,0xfff5df],
  berry:[0xdd7078,0xffaaa6,0xffddc6,0x829655,0xca894c,0xffefd2],
  moon:[0x9266b0,0xdaacd9,0xbb93ce,0x584377,0xffc162,0xffdfb6],
  velvet:[0x60112e,0x881c42,0x53152c,0x230f23,0xd79643,0xf0c592],
  paris:[0xd88286,0xf3a3a3,0xf4c2b3,0xa15156,0xc28b46,0xffefd9]
 }[id]||[];
 const [accent,blush,base,ink,gold,lace]=style,leaf=dark?0x546455:0x829556;
 const petalColors=dark?[0xffe5ca,0xc47171,0xb8678c,0xfff0c8,0x906493,0x752044,0x870f34]:
 moon?[0xffedbe,0xffb5b4,0xe8a7d9,0xffde91,0x9a75d4,0xe5a2b4,0xaa5f99]:
 bay?[0xffecbc,0xff956b,0xff9e98,0xfff9da,0x8faeec,0xf47265,0xe26a77]:
 [0xffe3b7,0xffab87,0xff9da4,0xfff8de,0xba9cda,0xee8179,paris?0xc55369:0xd34f61];
 let seed=3597;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const color=n=>new T.Color(n);
 const paint=(a,b,v)=>color(a).lerp(color(b),v);
 const add=m=>{materials.add(m);return m};
 const fabric=add(new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96}));
 const metal=add(new T.MeshStandardMaterial({vertexColors:true,metalness:.32,roughness:.27,side:T.DoubleSide}));
 const lit=add(new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 const hair=add(new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.45,depthWrite:false}));
 // Loop stitches, slubs and short nap. Mipmapping avoids shimmering from the headset.
 const tile=document.createElement('canvas');tile.width=tile.height=256;
 const c=tile.getContext('2d');c.fillStyle='#bdbdbd';c.fillRect(0,0,256,256);
 for(let j=-1;j<=16;j++)for(let i=-1;i<=16;i++)for(const side of [-1,1]){
  const x=i*16+side*3,y=j*16;c.save();c.translate(x,y);c.rotate(side*.43);
  for(const [dx,w,v] of [[0,4,87],[-1,3,191],[-2,1.4,236]]){
   c.fillStyle='rgb('+[v,v,v].join(',')+')';c.beginPath();c.ellipse(dx,0,w,9,0,0,tau);c.fill()
  }c.restore()
 }
 for(let i=0;i<12000;i++){
  const x=rnd()*256,y=rnd()*256;c.strokeStyle=rnd()>.46?'#ffffff6b':'#00000050';
  c.lineWidth=.4+rnd();c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd()*9-4,y+3+rnd()*5);c.stroke()
 }
 const yarn=new T.CanvasTexture(tile);yarn.wrapS=yarn.wrapT=T.RepeatWrapping;textures.add(yarn);
 fabric.onBeforeCompile=shader=>{
  shader.uniforms.knit={value:yarn};
  shader.vertexShader='varying vec2 fabricUV;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfabricUV=uv;');
  shader.fragmentShader='uniform sampler2D knit; varying vec2 fabricUV;\n'+shader.fragmentShader
   .replace('#include <color_fragment>','#include <color_fragment>\nfloat fibre=texture2D(knit,fabricUV).r;diffuseColor.rgb*=.42+.86*fibre;')
   .replace('#include <opaque_fragment>', 'outgoingLight+=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.)*(diffuseColor.rgb*.36+vec3(.042))*(.5+fibre);\n#include <opaque_fragment>');
 };
 function batch(){
  const items=new Map(),fuzz=[],tint=[];
  function put(g,col,xyz,scale=[1,1,1],rot=[0,0,0],mat=fabric,nap=0,grain=1){
   if(!items.has(mat))items.set(mat,{p:[],n:[],rgb:[],uv:[],index:[]});
   const {p,n,rgb,uv,index}=items.get(mat),v=g.attributes.position,norm=g.attributes.normal;
   const start=p.length/3,base=color(col),t=new T.Matrix4().compose(vec(...xyz),new T.Quaternion().setFromEuler(new T.Euler(...rot,'YXZ')),vec(...scale)),nm=new T.Matrix3().getNormalMatrix(t);
   const pt=vec(),nv=vec();const count=g.index?g.index.count:v.count;
   for(let j=0;j<count;j++)index.push(start+(g.index?g.index.getX(j):j));
   for(let j=0;j<v.count;j++){
    pt.fromBufferAttribute(v,j).applyMatrix4(t);nv.fromBufferAttribute(norm,j).applyNormalMatrix(nm);
    p.push(pt.x,pt.y,pt.z);n.push(nv.x,nv.y,nv.z);
    const shade=(g.attributes.ao?.getX(j)??1)*(mat===lit?1:.87+.13*nv.y);
    rgb.push(base.r*shade,base.g*shade,base.b*shade);
    uv.push((pt.x+.46*pt.y)*grain/57,(pt.z-.77*pt.y)*grain/57);
   }
   for(let k=0;k<nap;k++){
    const l=index.length-count+3*Math.floor(rnd()*count/3),w=rnd(),b=(1-w)*rnd(),d=1-b-w;
    const i=index[l]*3,j=index[l+1]*3,h=index[l+2]*3,len=.4+rnd()*1.55;
    const mix=(a,s)=>a[i+s]*w+a[j+s]*b+a[h+s]*d;
    const x=mix(p,0),y=mix(p,1),z=mix(p,2);
    fuzz.push(x,y,z,x+len*mix(n,0)+rnd()-.48,y+len*mix(n,1)+rnd()-.48,z+len*mix(n,2)+rnd()-.48);
    tint.push(base.r*.68,base.g*.68,base.b*.68,base.r+.24,base.g+.21,base.b+.19)
   }
  }
  function ell(col,x,y,z,w,h,d,rx=0,ry=0,rz=0,m=fabric,f=0){put(sphere,col,[x,y,z],[w,h,d],[rx,ry,rz],m,f)}
  function wire(col,path,r,m=fabric,closed=false,sides=5){
   const points=path.map(a=>vec(...a));
   const g=new T.TubeGeometry(new T.CatmullRomCurve3(points,closed),max(6,points.length*2),r,sides,closed);
   put(g,col,[0,0,0],undefined,undefined,m)
  }
  function slab(col,x,y,z,w,h,d,r=5,m=fabric,nap=0){
   const g=rounded(w,h,d,r);put(g,col,[x,y,z],undefined,undefined,m,nap)
  }
  function finish(parent,x=0,y=0,z=0){
   const node=new T.Group();parent.add(node);node.position.set(x,y,z);node.scale.setScalar(.001);
   for(const [mat,{p,n,rgb,uv,index}] of items){
    const g=new T.BufferGeometry();forms.add(g);g.setIndex(index);
    for(const [k,array,size] of [['position',p,3],['color',rgb,3],['uv',uv,2],['normal',n,3]])g.setAttribute(k,new T.Float32BufferAttribute(array,size));
    const o=new T.Mesh(g,mat);o.castShadow=mat!==lit;o.receiveShadow=true;node.add(o)
   }
   if(fuzz.length){
    const g=new T.BufferGeometry();forms.add(g);g.setAttribute('position',new T.Float32BufferAttribute(fuzz,3));g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    const fibres=new T.LineSegments(g,hair);fibres.raycast=()=>{};node.add(fibres)
   }
   return node
  }
  return {put,ell,wire,slab,finish}
 }
 const sphere=new T.SphereGeometry(1,9,7);
 function rounded(w,h,d,r){
  r=min(w/2,h/2,d/2,r);
  const g=new T.BoxGeometry(w,h,d,6,6,6),a=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<a.count;i++){
   const p=vec().fromBufferAttribute(a,i),u=vec();
   for(const [key,size] of [['x',w],['y',h],['z',d]]){
    const v=p[key]/size,m=size*.5-r;
    u[key]=Math.sign(v)*m;p[key]=Math.sign(v)*(m+r*abs(v)*2)
   }
   const v=p.sub(u).normalize();n.setXYZ(i,...v.toArray());u.addScaledVector(v,r);a.setXYZ(i,...u.toArray())
  }return g
 }
 function grid(U,W,fn){
  const p=[],ao=[],idx=[];
  for(let j=0;j<=W;j++)for(let i=0;i<=U;i++){
   const [x,y,z,shade=1]=fn(i/U,j/W);p.push(x,y,z);ao.push(shade);
   const a=i+j*(U+1);if(i<U&&j<W)idx.push(a,a+U+1,a+1,a+1,a+U+1,a+U+2)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('ao',new T.Float32BufferAttribute(ao,1));g.setIndex(idx);g.computeVertexNormals();return g
 }
 function petal(b,col,angle,fn,n=42){
  const g=grid(12,8,(u,v)=>{
   const w=cos(tau*u),a=fn(w,v,sin(tau*u));return [a[0],a[1],a[2],(.61+.46*v)*(.96+.04*sin(w*11))]
  });
  b.put(g,col,[0,0,0],undefined,[0,angle,0],fabric,n,1.55)
 }
 const heads=[];
 function flower(i){
  const b=batch(),col=petalColors[i];
  if(i===6||dark&&i===2){
   for(let l=0;l<4;l++){
    const N=7-l;
    for(let j=0;j<N;j++){
     const angle=j*tau/N+l*2.3;
     petal(b,paint(col,0xffd6bf,l*.033+rnd()*.07),angle,(w,v,s)=>{
      const u=v*pi*.5,spread=(17-l*3.25)*(.3+.7*sin(v*2.45)),r=(24-l*6.3)*(.37+.63*sin(u))+(3.4-l*.7)*v**6;
      return [w*spread, -12+v*(22+l*3)-w*w*5+sin(w*5+l)*v*v, r-w*w*(5-l)+w*(4-l*.48)+s*1.95]
     },34)
    }
   }
   b.ell(col,0,11,0,4,7,4)
  }else if(i<2){
   for(let j=0;j<7;j++){
    const l=j>3?1:0;
    petal(b,paint(col,0xfff2d8,.14*rnd()+l*.11),j*pi/2+l*.81,(w,v,s)=>{
     const f=pow(max(.0001,sin(v*pi)),.56);
     return [w*(17-l*3)*f,-23+v*(46+3*l)-w*w*v*3,(17-l*6)*f+3+v*v*2-w*w*6*f+w*2+s*3.1*f]
    },84)
   }
  }else{
   const count=i===3?12:5;
   for(let j=0;j<count;j++)petal(b,paint(col,0xfff4e2,rnd()*.09),j*tau/count,(w,v,s)=>{
    const f=pow(max(.00001,sin(pi*v)),.52),a=i===3?6.6:15.3;
    return [w*f*a*(.66+.47*v),s*f*5.7+v*v*5+3*w*w*f+1.6*cos(w*6)*f,3+(i===3?24:29)*v-abs(w)*v*2]
   },82);
   for(let j=0;j<13;j++){
    const a=j*2.4,r=sqrt(j)*2.16;
    b.ell(i===5&&dark?0x33172a:0xffbb3e,r*sin(a),7-r*.23,r*cos(a),2.8,3.7,2.8,0,0,0,fabric,8)
   }
   if(i===5)for(let j=0;j<6;j++){
    const x=sin(j)*3,z=cos(j)*3;
    b.wire(0xff9967,[[0,4,0],[2,13,1],[5+x,19,z]],1);b.ell(0xffcc52,5+x,20,z,2,2,2)
   }
  }
  return b.finish(new T.Group())
 }
 function bloom(parent,i,z){
  const node=(heads[i] ||= flower(i)).clone();node.traverse(m=>{if(m.isLineSegments)m.raycast=()=>{}});node.position.z=z;parent.add(node);return node
 }

 function sprig(b,x,y,z,a,k=1,col=leaf){
  const g=grid(6,7,(u,v)=>[(u-.5)*24*sin(pi*v),3*abs(2*u-1)+4*sin(pi*v),v*42,.6+.4*v]);
  b.put(g,col,[x,y,z],[k,k,k],[-.52,a,0],fabric,21);
  b.wire(paint(col,lace,.28),[[x,y+1,z],[x+sin(a)*18*k,y+14*k,z+cos(a)*18*k],[x+sin(a)*33*k,y+21*k,z+cos(a)*33*k]],.67*k)
 }
 function rosette(b,x,y,z,r,kind=0,k=1){
  const pale=dark?0xb95c78:lace;
  for(let j=0;j<5;j++){
   const a=j*tau/5;
   b.ell(kind?blush:pale,x+sin(a)*r*.58,y+cos(a)*r*.58,z,r*.34,r*.52,r*.29,0,0,-a,fabric,12)
  }
  b.ell(gold,x,y,z+r*.21,r*.31,r*.31,r*.26,0,0,0,metal)
 }
 function berryFruit(b,x,y,z,r){
  const g=grid(16,12,(u,v)=>{
   const w=r*sin(pi*v)*(.64+.45*v);
   return [w*cos(tau*u),r*(2*v-1),w*sin(tau*u),.7+v*.42]
  });b.put(g,0xd44958,[x,y,z],undefined,undefined,fabric,170);
  for(let i=0;i<6;i++){
   const a=i*tau/6;b.ell(leaf,x+sin(a)*r*.35,y+r*.82,z+cos(a)*r*.35,r*.19,r*.15,r*.48,.39,a)
  }
  for(let j=0;j<3;j++)for(let i=0;i<4;i++){
   const a=(i-1.5)*.65+.18*(j%2),v=.29+.19*j,d=r*sin(pi*v)*(.64+.45*v);
   b.ell(lace,x+sin(a)*d,y+r*(2*v-1),z+cos(a)*d,r*.051,r*.091,r*.047)
  }
 }
 function shell(b,x,y,z,r){
  for(let j=-3;j<=3;j++){
   const a=j*.34;b.ell(paint(blush,lace,.13*abs(j)),x+sin(a)*r*.52,y+cos(a)*r*.5,z-abs(j)*r*.055,.24*r,.63*r,.24*r,0,0,-a,fabric,24)
  }
  b.ell(lace,x,y,z+r*.22,r*.19,r*.19,r*.19,0,0,0,metal)
 }
 function charm(b,x,y,z,r,star,glow=false){
  const s=new T.Shape();
  if(star)for(let i=0;i<10;i++){
   const a=i*pi/5,k=r*(i%2?.58:1);s[i?'lineTo':'moveTo'](k*sin(a),k*cos(a))
  }else{
   s.moveTo(0,r);s.bezierCurveTo(-1.61*r,r*.74,-1.15*r,-1.54*r,.68*r,-.65*r);
   s.bezierCurveTo(-.27*r,-.61*r,-.54*r,r*.46,0,r)
  }
  b.put(new T.ExtrudeGeometry(s,{depth:r*.22,bevelThickness:r*.09,bevelSize:r*.105,bevelSegments:3}),glow?0xffdb83:gold,[x,y,z],undefined,undefined,glow?lit:metal);
  if(glow)b.put(new T.ExtrudeGeometry(s,{depth:r*.25,bevelSize:r*.04,bevelThickness:r*.05,bevelSegments:2}),0xfff2c4,[x,y,z+r*.15],[.83,.83,1],undefined,lit)
 }
 function bow(b,x,y,z,r){
  for(const side of [-1,1]){
   const path=grid(14,7,(u,v)=>{
    const w=v-.5;
    return [side*r*(.05+.91*sin(u*pi)),r*(.19*sin(u*pi)+w*(.32+.48*sin(pi*u))),r*(.27*sin(u*tau)+.05*cos(v*tau))+.5,.7+.3*sin(u*pi)]
   });
   b.put(path,blush,[x,y,z]);
   b.put(grid(6,12,(u,v)=>[side*r*(.24+.38*v+(u-.5)*.29),-r*(v*1.23-.22*abs(u-.5)*v**6),r*(-.11+.1*sin(v*6)+.04*cos(u*7))]),accent,[x,y,z])
  }
  b.ell(blush,x,y,z,.23*r,.26*r,.22*r,0,0,0,fabric,69);b.ell(lace,x,y,z+.18*r,.125*r,.125*r,.125*r,0,0,0,metal)
 }
 function emblem(b,x,y,z,r){
  if(bay)shell(b,x,y-r*.38,z,r);
  if(berry)berryFruit(b,x,y,z,r*.89);
  if(moon)charm(b,x,y,z,r*.85,true);
  if(dark){b.ell(gold,x,y,z,r*.61,r*.89,r*.32,0,0,0,metal);b.ell(0x671837,x,y,z+r*.21,r*.47,r*.7,r*.31,0,0,0,metal)}
  if(paris)bow(b,x,y,z,r*1.25)
 }
 function basket(parent,i){
  const b=batch(),body=dark?ink:paris?lace:bay?blush:moon?accent:base;
  const lip=dark?gold:moon?0xe8b8e5:bay?lace:blush;
  for(const side of [-1,1])for(let j=0;j<7;j++){
   sprig(b,(j-3)*17,55,side*12,side*(j%2?.4:-.7)+(side===-1?pi:0),1.4+rnd()*.41,paint(leaf,0xbacc8c,rnd()*.3))
  }
  b.slab(body,0,9,0,141,17,120,8);
  b.slab(paint(body,ink,.64),0,41,0,134,20,104,8);
  for(const side of [-1,1]){
   b.slab(body,side*66,33,0,11,52,111,5);
   b.slab(body,0,31,side*54,142,49,14,6);
   const edge=[];
   for(let j=0;j<=40;j++){
    const t=(j-20)/20;edge.push([66*t,(bay?51-16*t*t:43)+6*cos(3*pi*t)+4,side*62])
   }
   if(dark){
    for(let k=-1;k<2;k++){
     const x=k*43;
     b.wire(gold,[[x-20,14,side*62],[x-17,44,side*62],[x,64,side*62],[x+17,44,side*62],[x+20,14,side*62]],1.8,metal);
    }
   }else for(let j=-3;j<=3;j++){
    const a=j*.19;
    b.ell(paint(body,lace,.1),j*18,33,side*57,14,(bay?29:24)-abs(j)*.65,9,0,0,bay?-a:0,fabric,90)
   }
   b.wire(lip,edge,2.2,dark?metal:fabric);
   b.wire(dark?gold:accent,[[-68,10,side*56],[0,10,side*61],[68,10,side*56]],3.2,dark?metal:fabric);
   emblem(b,0,31,side*67,15)
  }
  for(let k=-3;k<=3;k++)for(const s of [-1,1])sprig(b,k*17,44,s*22,k*.21+(s>0?0:pi),.9+rnd()*.19,paint(leaf,ink,.18*rnd()));
  return b.finish(parent)
 }
 const furniture=batch();
 function platform(b){
  b.slab(dark?0x33111e:0xcf925f,0,-35,0,1100,49,698,22,metal);
  b.slab(accent,0,-17,0,1080,25,684,12);
  // Draped fabric skirt, with fluted edges and a continuous cord.
  for(const s of [-1,1]){
   b.put(grid(192,8,(u,v)=>{
    const a=u*tau*52,d=cos(u*tau*13);
    return [1078*(u-.5),-23-v*(92+6*d),s*(336+6*sin(a)+v*9),.64+.23*sin(a)+v*.14]
   }),dark?0x3a0921:blush,[0,0,0],undefined,undefined,fabric,1600);
   const cord=[],line=[];
   for(let i=0;i<=260;i++){
    const x=(i/260-.5)*1074,w=cos(i*pi/10);cord.push([x,-46+13*w,s*351]);line.push([x,-8,s*339])
   }
   b.wire(dark?gold:lace,cord,4,dark?metal:fabric);b.wire(dark?gold:accent,line,5,dark?metal:fabric);
   for(let i=0;i<13;i++){
    const x=(i-6)*82.5;
    b.ell(dark?ink:base,x,-23,s*340,47,33,12,0,0,0,fabric,88);
    if(!(i%2)&&s===1)emblem(b,x,-31,354,14)
   }
  }
  for(const s of [-1,1]){
   b.slab(accent,s*536,-36,0,32,82,673,15);
   for(const z of [-.25,.25]){
    b.put(new T.CylinderGeometry(23,17,712,18),dark?ink:accent,[s*487,-394,z*1000]);
    b.ell(gold,s*487,-103,z*1000,29,12,29,0,0,0,metal)
   }
   for(const z of [-320,320])b.wire(dark?gold:lace,[[-512,1,z],[0,1,z],[512,1,z]],4,dark?metal:fabric)
  }
  b.slab(accent,-416,1,210,174,6,136,3);
  b.slab(dark?ink:creamColor,-416,4,210,164,5,126,2);
  for(let j=0;j<36;j++){
   const a=tau*j/36;b.ell(dark?gold:lace,-416+79*Math.sign(cos(a))*pow(abs(cos(a)),.44),7,210+60*Math.sign(sin(a))*pow(abs(sin(a)),.44),2.25,2.25,2.25,0,0,0,metal)
  }
 }
 const creamColor=0xffead6;
 platform(furniture);

 function arch(b){
  const top=407,Z=-373;
  for(const s of [-1,1]){
   const x=s*575;
   b.slab(dark?ink:accent,s*580,-14,-66,129,42,509,17);
   b.put(new T.CylinderGeometry(13,16,top+25,18),dark?gold:accent,[x,top/2,Z],undefined,undefined,dark?metal:fabric);
   for(const y of [22,250,365])b.ell(gold,x,y,Z,21,11,21,0,0,0,metal);
   if(bay){
    const rope=[];for(let i=0;i<80;i++)rope.push([x+sin(i*.8)*15,i*5,Z+cos(i*.8)*15]);
    b.wire(lace,rope,3.6);bow(b,x,244,Z+20,36);shell(b,x,170,Z+12,29)
   }
   if(berry||paris){
    bow(b,x,top-74,Z+17,68);
    b.wire(leaf,[[x,50,Z],[x+31*s,179,Z],[x-37*s,301,Z],[x,top,Z]],4);
    for(let j=0;j<6;j++){
     sprig(b,x,85+j*41,Z+5,j%2?-1:1,1.4);
     if(j%2)rosette(b,x,74+j*41,Z+22,16)
    }
   }
   if(moon||dark){
    for(let k=0;k<3;k++){
     const ax=x-s*(k*109+39),ay=top-(k===0?176:k===1?142:161);
     b.wire(gold,[[ax,top,Z],[ax,ay+12,Z]],1.6,metal);
     if(moon)charm(b,ax,ay,Z,k===0?45:18,k!==0||s>0,true);
     else b.ell(gold,ax,ay,Z,7,20,7,0,0,0,metal)
    }
   }
   if(dark){
    for(let n=0;n<3;n++){
     const q=s*(530-85*n);
     b.wire(gold,[[q-43,145,Z],[q-39,287,Z],[q,342,Z],[q+39,287,Z],[q+43,145,Z]],3,metal);
     for(let j=0;j<5;j++)b.ell(0x6e1732,q+j*6,355-j*16,Z+32,13,24,9,0,0,.75)
    }
   }
   // Each side of the counter carries an actual tool caddy or a lamp.
   if(s>0){
    b.slab(dark?ink:accent,582,12,-103,107,19,203,9);
    for(const z of [-186,-22])b.slab(dark?gold:blush,582,63,z,83,105,14,7);
    for(let i=0;i<4;i++){
     const z=-158+i*36,col=[blush,lace,accent,dark?gold:base][i];
     b.put(new T.CylinderGeometry(32,32,32,28),col,[580,79,z],undefined,[pi/2,0,0]);
     b.wire(gold,[[580,79,z-17],[580,79,z+17]],6,metal);
     b.put(grid(7,18,(u,v)=>[-32-47*v,87-63*v+11*sin(v*6)-4*abs(u-.5),z+31*(u-.5)]),col,[580,0,0])
    }
   }
   if(s<0||dark){
    const x=s*583,z=dark?79:-38;
    if(dark){
     for(const y of [11,141])b.put(new T.CylinderGeometry(45,53,14,6),gold,[x,y,z],undefined,undefined,metal);
     for(let j=0;j<6;j++){
      const a=j*pi/3;b.wire(gold,[[x+47*sin(a),16,z+47*cos(a)],[x+47*sin(a),132,z+47*cos(a)],[x,182,z]],3,metal)
     }
     b.put(new T.CylinderGeometry(25,26,74,24),0xffdfa9,[x,53,z],undefined,undefined,lit);
     b.ell(0xfff6b3,x,104,z,8,21,8,0,0,0,lit)
    }else if(moon){
     b.ell(gold,x,15,z,58,13,54,0,0,0,metal);charm(b,x,101,z,72,false,true)
    }else{
     b.slab(blush,x,44,z,109,91,117,24);
     emblem(b,x,48,z+62,22);
     for(let j=0;j<5;j++){
      const x1=x+(j-2)*19;
      b.put(new T.CylinderGeometry(12,11,153,18),[lace,accent,blush,base,lace][j],[x1,116+sin(j)*18,z+(j%2)*21],undefined,[.11*j,0,(2-j)*.16]);
     }
    }
   }
  }
  const b2=batch();drawCanopy(b2);return b2.finish(root);function drawCanopy(b){
  const segments=berry?9:paris?11:13;
  const Y=u=>top-71-21*cos(tau*u*segments+pi);
  const tan=dark?ink:moon?blush:paris?lace:accent;
  for(let j=0;j<segments;j++){
   const main=bay?(j%2?lace:accent):tan;
   b.put(grid(20,7,(u,v)=>{
    const a=(j+u)/segments;
    return [1250*(a-.5),Y(a)*(1-v)+v*top,Z+35+10*sin(pi*u)+23*(1-v),.79+.21*sin(pi*u)]
   }),main,[0,0,0],undefined,undefined,fabric,200);
   const line=[];for(let k=0;k<=18;k++){
    const a=(j+k/18)/segments,x=1250*(a-.5);
    line.push([x,Y(a),Z+59+10*sin(pi*k/18)]);
    if(k%2===0)b.ell(dark?gold:lace,x,Y(a)-5,Z+59+10*sin(pi*k/18),bay?3.4:4,bay?12:6,4,0,0,0,dark?metal:fabric)
   }
   b.wire(dark?gold:lace,line,3.2,dark?metal:fabric);
   if(berry||dark)emblem(b,1250*((j+.5)/segments-.5),top-48,Z+77,21)
  }
  b.slab(tan,0,top,Z-21,1252,26,157,13);
  if(paris)for(const s of [-1,1])bow(b,s*384,top-62,Z+78,71);
 }
 }
 const canopy=arch(furniture);
 const risers=batch();
 for(const s of [-1,1]){
  risers.put(new T.CylinderGeometry(13,14,170,16),dark?gold:accent,[s*575,486,-373]);
  if(moon||dark)for(let k=0;k<3;k++){
   const x=s*(536-k*109);
   risers.wire(gold,[[x,407,-373],[x,547,-373]],1.6,metal)
  }
 }
 const rails=risers.finish(root);rails.visible=false;
 furniture.finish(root);
 // Room geometry belongs only to the desktop preview. MR preserves passthrough.
 const room=batch(),night=moon||dark;
 const wood=night?0x584350:0xd3ab8e;
 room.slab(wood,0,-774,0,6800,40,7400,9);
 for(let j=-16;j<=16;j++)room.slab(paint(wood,ink,.12*rnd()),j*194,-745,0,192,16,6900,5);
 for(const s of [-1,1]){
  const z=s<0?-1150:2580;
  room.slab(night?0x35405b:0xffe5cb,0,490,z,6400,2500,50,20);
  room.slab(night?0x364875:0xffefd3,0,360,z-s*37,2450,2040,20,7,lit);
  for(let j=-5;j<=5;j++){
   const x=j*217;
   room.slab(night?0x263159:0xe0e3de,x,-521,z-s*55,217,rnd()*580+210,16,5,lit);
   if(night)for(let y=0;y<5;y++)for(let v=-2;v<=2;v++)if(rnd()>.47)room.slab(0xffca78,x+v*32,-500+y*37,z-s*67,11,18,6,2,lit)
  }
  for(let j=-2;j<=2;j++)room.slab(night?0x273052:lace,j*570,561,z-s*85,35,1860,80,8);
  for(const y of [-570,250,1460])room.slab(night?0x22213d:lace,0,y,z-s*94,2390,42,100,9);
  for(const d of [-1,1]){
   for(let j=0;j<6;j++)room.ell(night?0x815f81:lace,d*(1190+71*j),380,z-s*178,92,1280,104);
   const x=d*1410;
   room.slab(night?0x554669:0xe9c8af,x,-118,-1110,1230,654,300,140);
   room.slab(night?0x79648a:0xf3d8c0,x,-416,-878,1250,324,706,150);
   room.slab(accent,x,-147,-850,380,388,168,78)
  }
  for(let i=0;i<32;i++)room.ell(night?0xffde91:0xfffbef,rnd()*2100-1050,rnd()*1230-520,z-s*80,5+rnd()*9,9,8,0,0,0,lit)
 }
 const interior=room.finish(scene);interior.traverse(o=>o.castShadow=false);
 renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.normalBias=.0009;lamp.shadow.bias=-.00015;
 Object.assign(lamp.shadow.camera,{left:-.94,right:.94,top:.9,bottom:-.9,near:.15,far:5});lamp.shadow.camera.updateProjectionMatrix();
 lamp.position.set(-1.14,1.85,.45);lamp.intensity=night?1.62:2.07;
 const sky=scene.children.find(s=>s.isHemisphereLight);sky.intensity=night?.94:1.19;
 sky.color.set(night?0xe0d7ff:0xfff4ec);sky.groundColor.set(night?0xcd9dc9:0xffdcce);
 const rim=new T.DirectionalLight(night?0xffca93:0xfff0cd,night?1.86:1.22);rim.position.set(.86,.7,-1.4);scene.add(rim);
 if(night)for(const s of [-1,1]){
  const bulb=new T.PointLight(0xffb257,dark?.088:.033,.54);bulb.position.set(s*.49,.19,.069);root.add(bulb)
 }
 function immersive(yes){
  interior.visible=!yes;renderer.shadowMap.enabled=!yes;
  if(yes){lamp.castShadow=false;sky.intensity+=.24}else{lamp.castShadow=true;sky.intensity=night?.94:1.19}
 }
 const brass=add(new T.MeshStandardMaterial({color:0xf2ae4c,metalness:.36,roughness:.24}));
 return {brass,rails,canopy,bloom,basket,immersive,accent,base,ink,lace,metal,night,dispose:()=>{lamp.shadow.dispose();sphere.dispose()}}
}
