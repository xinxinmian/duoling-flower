/* Inspect a copy of the arrangement. Turning it never changes the recipe. */
window.admireBouquet=(bench,deliver,collect)=>{
 const d=document.getElementById('admire')
 if(d.open)return
 const c=d.querySelector('canvas'),ctx=c.getContext('2d'),hint=d.querySelector('small')
 const [edit,save,next]=d.querySelectorAll('button')
 const stems=bench.stems.map(s=>({...s}))
 let start=null,theta=0,frame
 function draw(){
   frame=0
   const a=Math.cos(theta),b=Math.sin(theta)
   const view=Object.create(bench)
   view.stems=stems.map((s,i)=>{
     if(!theta)return s
     const z=(s.zLayer||0),depth=Math.tanh(z/5)*.32
     return {...s,xOffset:s.xOffset*a-depth*b,angle:Math.atan(Math.tan(s.angle)*a-depth*b),
       zLayer:z*a+10*b*(s.xOffset+s.angle),flipX:a<0?!s.flipX:s.flipX}
   })
   view.drawCounterBouquet(c)
 }
 function pause(){hint.textContent='左右拖动转一转'}
 function close(){cancelAnimationFrame(frame);d.close()}
 d.oncancel=e=>{e.preventDefault();close()}
 d.onkeydown=e=>e.stopPropagation()
 d.onpointerdown=pause
 c.onpointerdown=e=>{start=[e.clientX,theta];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{
   if(!start)return
   theta=start[1]+(e.clientX-start[0])*Math.PI*2/c.clientWidth
   if(!frame)frame=requestAnimationFrame(draw)
 }
 c.onlostpointercapture=()=>start=null
 edit.onclick=close
 save.onclick=()=>{close();collect()}
 next.onclick=()=>{close();deliver()}
 hint.textContent='左右转动 · 欣赏完再去收款'
 d.showModal();draw()

}
