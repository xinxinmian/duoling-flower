// PICO / WebXR. Use a separate pinch for navigation so holding a stem never moves the desk.
window.makeRoomControls=function(T,scene,root,dispose,release,end){
 const origin=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3();
 const canvas=document.createElement('canvas');canvas.width=768;canvas.height=640;
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const panel=new T.Mesh(new T.PlaneGeometry(.36,.30),new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false}));
 panel.visible=false;panel.renderOrder=10000;scene.add(panel);
 dispose.forms.add(panel.geometry);dispose.materials.add(panel.material);dispose.textures.add(map);
 let yaw=0,offset=0,hold=null,locked=false,armed=false,active=null;
 function reset(view){
  origin.copy(view.position);
  forward.set(0,0,-1).applyQuaternion(view.orientation);forward.y=0;forward.normalize();
  right.set(-forward.z,0,forward.x);yaw=offset=0;active=null;hold=null;locked=false;panel.visible=false
 }
 function place(){
  root.position.x=origin.x+forward.x*(.49-offset);
  root.position.z=origin.z+forward.z*(.49-offset);
  root.rotation.y=Math.atan2(-forward.x,-forward.z)+yaw;root.updateMatrixWorld(true)
 }
 function show(view){
  release();active=null;armed=false;panel.visible=true;
  panel.quaternion.copy(view.orientation);
  panel.position.set(0,-.055,-.39).applyQuaternion(panel.quaternion).add(view.position);
  panel.updateMatrixWorld(true);
  c.clearRect(0,0,768,640);c.fillStyle='#fff6e8';c.fillRect(0,0,768,640);
  c.textAlign='center';c.fillStyle='#62415b';c.font='bold 40px sans-serif';c.fillText('花店菜单',384,58);
  c.font='28px sans-serif';c.fillText('伸出食指，轻碰下方选项',384,108);
  ['继续游戏','花台回正','退出 MR · 回到屏幕'].forEach((s,i)=>{
   c.fillStyle=i?'#eedde7':'#865e82';c.fillRect(50,142+i*162,668,136);
   c.fillStyle=i?'#553c4b':'white';c.font='bold 36px sans-serif';c.fillText(s,384,223+i*162)
  });map.needsUpdate=true
 }
 function sample(id,joint,view,busy,now){
  const pt=n=>joint(n)?.position;
  const thumb=pt('thumb-tip'),index=pt('index-finger-tip'),mid=pt('middle-finger-tip'),ring=pt('ring-finger-tip');
  const dist=p=>p&&thumb?Math.hypot(p.x-thumb.x,p.y-thumb.y,p.z-thumb.z):1;
  if(panel.visible){
   if(index){
    const p=panel.worldToLocal(new T.Vector3().copy(index));
    if(p.z>.045)armed=true;
    const y=(.15-p.y)*640/.30-142;
    if(armed&&Math.abs(p.x)<.156&&Math.abs(p.z)<.022&&y>=0&&y<486&&y%162<136){
     const action=Math.floor(y/162);panel.visible=false;armed=false;
     if(action===1){reset(view);place()}
     if(action===2)end()
    }
   }
   return true
  }
  if(busy||!thumb||!index||dist(index)<.031){
   if(active?.id===id)active=null;
   if(id==='left')hold=null;
   return false
  }
  if(id==='left'){
   if(dist(ring)>.04){hold=null;locked=false}
   if(!locked&&dist(ring)<.024&&dist(mid)>.032){
    active=null;hold??=now;
    if(now-hold>=850){locked=true;show(view)}
    return true
   }else hold=null
  }
  if(active&&active.id!==id)return true;
  if(dist(mid)>.041){active=null;return false}
  if(!active&&dist(mid)<.023&&dist(ring)>.03)active={id,start:new T.Vector3().copy(thumb),offset,yaw};
  if(!active)return false;
  const delta=new T.Vector3().copy(thumb).sub(active.start);
  if(id==='left')offset=T.MathUtils.clamp(active.offset+delta.dot(forward),-.28,.19);
  else yaw=active.yaw+delta.dot(right)*4;
  place();return true
 }
 return {reset,sample,get paused(){return panel.visible},hide(){panel.visible=false;active=hold=null}}
};
