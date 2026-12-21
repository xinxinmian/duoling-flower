window.shellCheckout = (() => {
  const get = id => document.getElementById('pay'+id);
  const box = document.getElementById('checkout'), gun=get('Gun'), phone=get('Phone');
  let resolveScan, drag=null, muted=false, sound;
  // Decorative offline pattern, contains no merchant data.
  const ctx=get('Code').getContext('2d');
  const heart=new Path2D('M116 222 C97 201 4 138 4 72 C4 9 77 -8 116 42 C155 -8 228 9 228 72 C228 138 135 201 116 222Z');
  ctx.fillStyle='#fff1f5';
  ctx.fill(heart);
  ctx.strokeStyle='#ed739e';
  ctx.lineWidth=4;
  ctx.stroke(heart);
  const pink=ctx.createLinearGradient(0,0,0,220);
  pink.addColorStop(0,'#fa80ac');
  pink.addColorStop(1,'#cd346e');
  ctx.fillStyle=pink;
  let seed=792;
  for(let y=0;y<29;y++) for(let x=0;x<29;x++){
    if(!ctx.isPointInPath(heart,x*8+4,y*8+4))continue;
    seed=seed*16807%2147483647;
    let mark=seed%2;
    for(const [u,v] of [[7,8],[21,8],[14,19]]){
      const d=Math.max(Math.abs(x-u),Math.abs(y-v));
      if(d<=4)mark=d===3||d<=1;
    }
    if(mark){
      ctx.beginPath();
      ctx.roundRect(x*8+.25,y*8+.25,7.5,7.5,1.8);
      ctx.fill();
    }
  }
  function beep(){
    if(muted)return;
    try{
      sound ||= new AudioContext();
      sound.resume().catch(()=>{});
      const osc=sound.createOscillator(),vol=sound.createGain(),t=sound.currentTime;
      osc.frequency.value=1550;vol.gain.value=.13;
      vol.gain.exponentialRampToValueAtTime(.001,t+.16);
      osc.connect(vol).connect(sound.destination);osc.start();osc.stop(t+.17);
    }catch{}
  }
  let timer;
  const first=()=>document.documentElement.dataset.view==='first';
  function instructions(){
    get('Hint').textContent='按住右侧扫码枪，拖到爱心码上松开';
  }
  function resetAim(){
    clearTimeout(timer);timer=null;drag=null;
    gun.style.translate='';box.classList.remove('held');phone.classList.remove('locked');
  }
  function dock(){
    if(!box.open||!resolveScan)return;
    resetAim();instructions();
    gun.removeAttribute('style');
    if(first())return;
    const r=box.querySelector('.star-code').getBoundingClientRect();
    const scene=gun.parentNode.getBoundingClientRect();
    const w=Math.max(42,r.width*.29),h=Math.max(48,r.height*.42);
    Object.assign(gun.style,{left:(r.left-scene.left+r.width*.85-w/2)+'px',top:(r.top-scene.top+r.height*.48-h/2)+'px',width:w+'px',height:h+'px'});
  }
  addEventListener('camera-change',dock);
  addEventListener('resize',dock);
  function finish(ok){
    if(!resolveScan)return;
    const done=resolveScan;resolveScan=null;resetAim();
    if(ok){
      beep();box.classList.add('paid');get('Back').hidden=true;
      get('Hint').textContent='滴！贝壳已到账';
    }else box.close();
    done(ok);
  }
  function aim(x,y,r){
    const code=get('Code').getBoundingClientRect();
    const hit=ctx.isPointInPath(heart,(x-code.left)*232/code.width,(y-code.top)*232/code.height);
    phone.classList.toggle('locked',hit);
    const size=gun.querySelector('img').offsetWidth;
    const left=x+size*.08,top=y+size*.04;
    gun.style.translate=(left-r.left)+'px '+(top-r.top)+'px';
    return hit;
  }
  function readCode(){
    get('Hint').textContent='正在识别爱心码…';
    timer=setTimeout(()=>finish(true),480);
  }
  gun.onpointerdown=e=>{
    if(!resolveScan||timer||drag||!e.isPrimary||e.button!==0)return;
    expand(false);
    gun.setPointerCapture(e.pointerId);
    box.classList.add('held');
    get('Hint').textContent='对准手机上的爱心码';
    drag={x:e.clientX,y:e.clientY,id:e.pointerId,r:gun.getBoundingClientRect()};
    aim(e.clientX,e.clientY,drag.r);
  };
  gun.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5&&!drag.moved)return;
    drag.moved=true;
    get('Hint').textContent=aim(e.clientX,e.clientY,drag.r)?'松开扫码':'对准手机上的爱心码';
  };
  gun.onpointercancel=()=>{if(drag){resetAim();instructions()}};
  gun.onpointerup=e=>{
    if(drag?.id!==e.pointerId)return;
    const d=drag;drag=null;
    if(d.moved&&aim(e.clientX,e.clientY,d.r))readCode();
    else {resetAim();get('Hint').textContent=d.moved?'没扫准，再拖到爱心码里':'按住枪拖动，别只点一下'}
  };
  gun.onlostpointercapture=()=>{if(drag)dock()};
  phone.onclick=()=>{
    if(resolveScan&&!timer&&!drag)instructions();
  };
  get('Back').onclick=()=>finish(false);
  box.oncancel=e=>{e.preventDefault();if(resolveScan)finish(false);else get('Done').click()};
  window.addEventListener('keydown',e=>{if(box.open)e.stopImmediatePropagation()},true);
  const monitor=get('Display');
  function expand(open){
    monitor.setAttribute('aria-expanded',String(open));
    monitor.querySelector('.pos-more').textContent=open?'‹ 收起':'明细 ›';
  }
  new MutationObserver(()=>expand(false)).observe(document.documentElement,{attributes:true,attributeFilter:['data-view']});
  monitor.onclick=()=>expand(monitor.getAttribute('aria-expanded')!=='true');
  function display(label,value,items){
    expand(false);
    const cost=items.find(([name])=>name==='花材成本')[1];
    get('Profit').textContent='净赚 '+(value-cost);
    get('State').textContent=label;
    get('Value').textContent=value+' 贝壳';
    get('Details').replaceChildren(...items.map(([name,count])=>{
      const row=document.createElement('span'),num=document.createElement('b');
      num.textContent=count;row.append(name,num);return row;
    }));
  }
  return {
    scan(cust,econ,silent){
      muted=silent;
      get('Face').src=cust.img;get('Face').alt=cust.name;get('Name').textContent=cust.name+' · 贝壳付款码';
      get('Back').hidden=false;get('Done').hidden=true;box.classList.remove('paid');
      instructions();
      display('预计收入',econ.totalEarn,[['花价',econ.basePay],['预计小费与奖励',econ.tipPay],['花材成本',econ.flowerCost],['预计净收益',econ.totalEarn-econ.flowerCost]]);
      box.showModal();
      return new Promise(resolve=>{resolveScan=resolve;dock();gun.focus({preventScroll:true})});
    },
    receipt(amount,cost,tip,today,rows,lifetimeNet){
      display('已付款',amount,[['其中小费与奖励',tip],['花材成本',cost],['本单净收益',amount-cost],['今日累计收入',today],['累计收益',lifetimeNet],...rows]);
      get('Value').textContent='本单 '+amount+' 贝壳';
      get('Profit').textContent='累计收益 '+lifetimeNet;
      const next=get('Done');next.hidden=false;next.focus();
      return new Promise(resolve=>next.onclick=()=>{next.onclick=null;box.close();resolve()});
    }
  };
})();
