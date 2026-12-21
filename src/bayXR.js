/* Local-space XR workspace. Distances in metres, angles in radians. */
(()=>{
function tracker(m,hands){
 const locked=new Set();
 function lost(side){
  hands.delete(side);locked.add(side);m.up(side,true)
 }
 function sample(side,thumb,index,wrist,knuckle){
  if(!thumb||!index||!wrist||!knuckle)return lost(side);
  const distance=Math.hypot(index.x-thumb.x,index.y-thumb.y,index.z-thumb.z);
  const p={x:(thumb.x+index.x)/2,y:(thumb.y+index.y)/2,z:(thumb.z+index.z)/2};
  const old=hands.get(side);
  const pinch=distance<(old?.pinch ? .039 : .023);
  const roll=Math.atan2(knuckle.x-wrist.x,knuckle.y-wrist.y);
  if(Math.abs(p.z)>.19||Math.abs(p.x)>.47||Math.abs(p.y)>.34)return lost(side);
  const x=600+p.x*1500,y=360-p.y*1500;
  hands.set(side,{x,y,pinch});
  if(!pinch)locked.delete(side);
  if(locked.has(side))return;
  if(pinch&&!old?.pinch)m.down(side,x,y,roll);
  if(old?.pinch||pinch)m.move(side,x,y,roll);
  if(!pinch&&old?.pinch)m.up(side);
 }
 return {lost,sample};
}
async function start(canvas,m,hands,draw,begin,end){
 const session=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local','hand-tracking']});
 let ended=false,gl;
 session.addEventListener('end',()=>{ended=true;gl?.getExtension('WEBGL_lose_context')?.loseContext();end()},{once:true});
 try{
 const space=await session.requestReferenceSpace('local');
 gl=document.createElement('canvas').getContext('webgl',{xrCompatible:true,alpha:false,antialias:false});
 if(!gl)throw Error('WebGL unavailable');
 await gl.makeXRCompatible();
 const layer=new XRWebGLLayer(session,gl);
 session.updateRenderState({baseLayer:layer,depthNear:.03,depthFar:8});
 const program=gl.createProgram();
 function shader(type,code){
  const sh=gl.createShader(type);gl.shaderSource(sh,code);gl.compileShader(sh);
  if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
  gl.attachShader(program,sh);gl.deleteShader(sh);
 }
 shader(gl.VERTEX_SHADER,'attribute vec2 a; uniform mat4 P,V,M; varying vec2 uv; void main(){uv=vec2(.5+a.x*.5,.5-a.y*.5);gl_Position=P*V*M*vec4(a*vec2(.4,.24),0.,1.);}');
 shader(gl.FRAGMENT_SHADER,'precision mediump float; uniform sampler2D img; varying vec2 uv; void main(){gl_FragColor=texture2D(img,uv);}');
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const uni=k=>gl.getUniformLocation(program,k),P=uni('P'),V=uni('V'),M=uni('M');
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
 const input=tracker(m,hands);
 let panel,lastDraw=-Infinity;
 const reset=()=>{panel=null;for(const side of ['left','right'])input.lost(side)};
 space.addEventListener('reset',reset);
 session.addEventListener('visibilitychange',reset);
 function frame(time,f){
  if(ended||m.closed)return;
  session.requestAnimationFrame(frame);
  const pose=f.getViewerPose(space);
  if(!pose||session.visibilityState==='hidden'){reset();return}
  if(!panel){
   const t=pose.transform,r=t.matrix,angle=Math.atan2(r[8],r[10]);
   panel=new XRRigidTransform({x:t.position.x-.46*Math.sin(angle),y:t.position.y-.145,z:t.position.z-.46*Math.cos(angle)},{x:0,y:Math.sin(angle/2),z:0,w:Math.cos(angle/2)});
   gl.uniformMatrix4fv(M,false,panel.matrix);
  }
  const inv=panel.inverse.matrix;
  for(const side of ['left','right']){
   const source=Array.from(session.inputSources).find(s=>s.hand&&s.handedness===side);
   if(!source){input.lost(side);continue}
   function joint(name){
    const j=source.hand.get(name);
    const v=j&&f.getJointPose(j,space)?.transform.position;
    if(!v)return null;
    return {x:inv[0]*v.x+inv[8]*v.z+inv[12],y:v.y+inv[13],z:inv[2]*v.x+inv[10]*v.z+inv[14]};
   }
   input.sample(side,...['thumb-tip','index-finger-tip','wrist','middle-finger-metacarpal'].map(joint));
  }
  if(m.closed)return;
  if(time-lastDraw>30){
   draw();lastDraw=time;
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);
  gl.clearColor(.13,.18,.21,1);gl.clear(gl.COLOR_BUFFER_BIT);
  for(const view of pose.views){
   const v=layer.getViewport(view);gl.viewport(v.x,v.y,v.width,v.height);
   gl.uniformMatrix4fv(P,false,view.projectionMatrix);gl.uniformMatrix4fv(V,false,view.transform.inverse.matrix);
   gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  }
 }
 begin(session);session.requestAnimationFrame(frame);
 }catch(e){await session.end();throw e}
}
window.BayXR={tracker,start};
})();
