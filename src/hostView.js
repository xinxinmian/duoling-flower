(()=>{
const T=THREE,root=document.documentElement,title=document.getElementById('title-screen'),studio=document.getElementById('studio-view'),lobby=document.getElementById('lobby-view'),checkout=document.getElementById('checkout')
for(const el of [title,lobby,checkout]){
 const edge=document.createElement('div');edge.className='bay-edge';el.prepend(edge)
}
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true}),canvas=renderer.domElement
renderer.setSize(760,720,false);canvas.id='shop-model';canvas.setAttribute('role','img')
const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,15)
cam.position.z=7
const sun=new T.DirectionalLight('#fff2dc',2.02),rim=new T.DirectionalLight('#ffe8da',2.5)
sun.position.set(-3,5,4);rim.position.set(3,2,-3)
scene.add(sun,rim,new T.HemisphereLight('#fffaf3','#ffd9c9',1.63))
const models={}
let model,focus=0,yaw=0,origin,lastFrame=-1000,where,dirty=true,shop
function change(){
 if(model)scene.remove(model)
 shop=root.dataset.shop
 model=models[shop]||=makeShopHost(shop);scene.add(model)
 model.traverse(part=>{
  if(part.name==='Paw')part.traverse(child=>child.layers.enable(1))
 })
 for(const light of scene.children)if(light.isLight)light.layers.enable(1)
 canvas.setAttribute('aria-label',ShopLook.owner+'，左右拖动查看模型')
 const top=new T.Box3().setFromObject(model).max.y
 cam.top=top+.06;cam.bottom=where===title?-.132:-.074;cam.right=(cam.top-cam.bottom)*.528;cam.left=-cam.right;cam.updateProjectionMatrix()
 yaw=0;dirty=true
}
canvas.onpointerdown=e=>{origin=[e.clientX,yaw];canvas.setPointerCapture(e.pointerId)}
canvas.onpointerleave=()=>focus=0;canvas.onpointermove=e=>{focus=e.offsetX/canvas.clientWidth*2-1;if(origin){yaw=origin[1]+(e.clientX-origin[0])*5/canvas.clientWidth;dirty=true}}
canvas.onlostpointercapture=()=>{origin=null;yaw=0;dirty=true}
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
function render(t){
 requestAnimationFrame(render)
 if(document.hidden)return
 const angle=root.dataset.view,front=angle!=='first'
 const next=!title.classList.contains('hidden')?title:document.getElementById('free-table')?null:checkout.open?front?checkout:null:!studio.classList.contains('hidden')?front?studio:null:front?lobby:null
 if(next!==where){
  cam.bottom=next===title?-.132:-.074;cam.right=(cam.top-cam.bottom)*.528;cam.left=-cam.right;cam.updateProjectionMatrix()
  where=next;dirty=true
  if(where&&where!==studio)where.append(canvas)
  else canvas.remove()
 }
 if(!where)return
 if(shop!==root.dataset.shop)change()
 if(!dirty&&(reduced.matches||t-lastFrame<65))return
 lastFrame=t;dirty=false
 const s=reduced.matches?0:t/1000
 if(!reduced.matches)model.animateHost(s,focus)
 model.rotation.y=T.MathUtils.lerp(model.rotation.y,yaw+(where!==title&&angle==='wide'?-.64:0),origin?.6:.29)
 if(Math.abs(model.rotation.y-yaw)>.008&&where===title)dirty=true
 if(where!==title){renderer.render(scene,cam);return}
 // Match the 5.5% overlap in hosts.css. Keep the apron behind the counter
 // even while the player turns the model or a paw waves.
 const edge=Math.round(canvas.height*.055)
 renderer.setScissorTest(true)
 try{
  renderer.setScissor(0,edge,canvas.width,canvas.height-edge)
  renderer.render(scene,cam)
  cam.layers.set(1)
  renderer.setScissor(0,0,canvas.width,edge)
  renderer.render(scene,cam)
 }finally{
  cam.layers.set(0)
  renderer.setScissorTest(false)
 }
}
const room=new Image();room.src=window.bayImages?.['assets/bay.webp']||'assets/bay.webp'
const counter=new Image();counter.src=window.bayImages?.['assets/guest.webp']||'assets/guest.webp'
const rooms=new Image();rooms.src=window.bayImages?.['assets/florist-rooms.webp']||'assets/florist-rooms.webp'
const visitor=new Image(),npc=document.getElementById('npc-figure')
function sync(){const path=npc.getAttribute('src');if(path)visitor.src=window.bayImages?.[path]||path}
new MutationObserver(sync).observe(npc,{attributes:true,attributeFilter:['src']});sync()
window.HostView={
 paint(ctx,w,h){
  const side=root.dataset.view,id=root.dataset.shop
  if(side==='first')return false
  const bg=id==='bay'?room:rooms
  if(!bg.naturalWidth)return false
  const n=['berry','moon','velvet','paris'].indexOf(id)
  const sw=bg.naturalWidth/(n<0?1:2),sh=bg.naturalHeight/(n<0?1:2)
  ctx.drawImage(bg,n<0?0:n%2*sw+1,n<0?0:Math.floor(n/2)*sh+1,sw-2,sh-2,0,0,w,h)
  if(n<0&&counter.naturalWidth){
   ctx.save();ctx.beginPath();ctx.rect(0,h*.631,w,h*.369);ctx.clip();ctx.drawImage(counter,0,0,w,h);ctx.restore()
  }
  const height=Math.min(h*(side==='wide'?.39:.51),w*.405)
  ctx.drawImage(canvas,w*(side==='wide'?.245:.38)-height*.528,h*(id==='bay'?.648:.708)-height,height*1.056,height)
  if(side==='wide')this.customer(ctx,w,h,.765,.675,.43)
  return true
 },
 customer(ctx,w,h,x=.636,y=.499,amount=.42){
  if(studio.dataset.hasGuest==="false"||!visitor.naturalWidth||!npc.alt||studio.classList.contains('hidden')||!document.querySelector('#studio-view .camera-select'))return
  const height=Math.min(h*amount,w*.34),width=height*visitor.naturalWidth/visitor.naturalHeight
  ctx.save()
  if(x<.7){ctx.beginPath();ctx.rect(0,0,w,h*.429);ctx.clip()}
  ctx.drawImage(visitor,w*x-width/2,h*y-height,width,height)
  ctx.restore()
 }
}
root.classList.add('model-ready')
render(0)
})()
