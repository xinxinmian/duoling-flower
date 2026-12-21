(() => {
  const root=document.documentElement;
  const scenes={};
  for(const key of ['guest','wide']){
    scenes[key]=new Image();
    const url='assets/'+key+'.webp';scenes[key].src=window.bayImages?.[url]||url;
  }
  const figure=document.getElementById('npc-figure'), visitor=new Image();
  function syncVisitor(){
    const url=figure.getAttribute('src');
    if(url)visitor.src=window.bayImages?.[url]||url;
  }
  new MutationObserver(syncVisitor).observe(figure,{attributes:true,attributeFilter:['src']});
  syncVisitor();
  window.shopCamera={
    paint(ctx,w,h){
      if(window.HostView?.paint(ctx,w,h))return true;
      const mode=root.dataset.view, bg=scenes[mode];
      if(!bg?.naturalWidth)return false;
      const wide=mode==='wide';
      if(wide){
        const bh=Math.min(h,w*.75), by=(h-bh)*.32;
        if(bh<h){
          ctx.save();ctx.filter='blur(16px)';ctx.drawImage(bg,-30,-30,w+60,h+60);ctx.restore();
        }
        ctx.drawImage(bg,0,by,w,bh);
        if(visitor.naturalWidth){
          const height=Math.min(.55*bh,.45*w), width=height*visitor.naturalWidth/visitor.naturalHeight;
          ctx.drawImage(visitor,w*.77-width/2,by+bh*.73-height,width,height);
        }
      }else{
        const s=Math.max(w/bg.naturalWidth,h/bg.naturalHeight);
        ctx.drawImage(bg,(w-bg.naturalWidth*s)*.36,(h-bg.naturalHeight*s)/2,bg.naturalWidth*s,bg.naturalHeight*s);
      }
      return true;
    }
  };
  const controls=[];
  function change(mode){
    root.dataset.view=mode;
    for(const el of controls)el.value=mode;
    try{localStorage.setItem('duoling.camera',mode)}catch{}
    dispatchEvent(new Event('camera-change'));
  }
  for(const id of ['lobby-view','studio-view','checkout']){
    const select=document.createElement('select');
    select.className='camera-select';
    select.setAttribute('aria-label','切换视角');
    for(const [key,name] of [['first','花艺师视角'],['guest','顾客视角'],['wide','旁观视角']])select.add(new Option(name,key));
    select.onchange=()=>change(select.value);
    select.onclick=e=>e.stopPropagation();
    controls.push(select);
    document.getElementById(id).append(select);
  }
  let mode;
  try{mode=localStorage.getItem('duoling.camera')}catch{}
  change(['first','guest','wide'].includes(mode)?mode:'first');
})();
(() => {
 const studio=document.getElementById('studio-view');
 const tools=document.createElement('button');
 tools.id='tool-switch';tools.type='button';
 tools.setAttribute('aria-controls','stem-inspector');
 function toggle(open){
  tools.setAttribute('aria-expanded',String(open));
  tools.textContent=open?'收起工具 ×':'修剪与造型';
  studio.classList.toggle('tools-open',open);
 }
 toggle(false);
 tools.onclick=()=>toggle(!studio.classList.contains('tools-open'));
 studio.append(tools);
 const rack=document.createElement('div');
 rack.id='wall-stock';
 rack.addEventListener('click',e=>{
  rack.classList.remove('picking-paper');
  const select=studio.querySelector('.camera-select');
  if(rack.dataset.returnView&&e.target.closest('button:nth-child(n+6):nth-child(-n+9)')){
   select.value=rack.dataset.returnView;delete rack.dataset.returnView;select.onchange();
  }
 });
 const vases=['celadon','terracotta','seaglass','pitcher','pearl_shell'];
 const papers=['kraft','cream_silk','sage_linen','lavender_lace'];
 for(const [i,id] of [...vases,...papers,'pearl','porcelain','sail','lilac'].entries()){
  const b=document.createElement('button');
  const name=['薄荷绞花','草莓雏菊','雾蓝贝壳','缎带花盒','贝壳瓶','牛皮纸','雪梨纸','雾绿棉麻','淡紫蕾丝','樱粉珍珠','奶油金边','海风细条','丁香蕾丝'][i];
  b.title=name;b.type='button';b.setAttribute('aria-label',name);
  const x=[.505,.57,.633,.699,.765,.522,.602,.68,.756,.518,.60,.685,.763][i];
  Object.assign(b.style,{left:x*100+'%',top:i<5?'15%':i<9?'30%':'45%',width:i<5?'5.6%':i<9?'7%':'7.5%',height:i<5?'9%':i<9?'14%':'8%'});
  b.onclick=()=>document.querySelector(i>=9?'#craft-wrap-presets [data-preset='+id+']':'#supply-shelf [data-container="'+id+'"]')?.click();
  if(i>=5&&i<9)b.innerHTML='<img alt="" src="assets/wrap_0'+(i-4)+'.webp"><span>'+name+'</span>';
  rack.append(b);
 }
 studio.append(rack);
 function layout(){
  const canvas=document.getElementById('atelier-canvas');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  const s=Math.max(w/1672,h/941);
  Object.assign(rack.style,{width:1672*s+'px',height:941*s+'px',left:(w-1672*s)*.36+'px',top:(h-941*s)/2+'px'});
 }
 new ResizeObserver(layout).observe(document.getElementById('atelier-canvas'));
})();
(() => {
 const studio=document.querySelector('#studio-view'),rack=document.querySelector('#wall-stock');
 const pocket=document.createElement('dialog');
 pocket.id='shell-pocket';
 pocket.innerHTML='<header>多灵球的贝壳包<button aria-label="关闭贝壳包" type="button">×</button></header><section></section>';
 document.body.append(pocket);
 pocket.querySelector('header button').onclick=()=>pocket.close();
 pocket.onclick=e=>{if(e.target===pocket)pocket.close()};
 function open(){
  const grid=pocket.querySelector('section');grid.replaceChildren();
  for(const id of ['celadon','terracotta','seaglass']){
    const source=document.querySelector('#supply-shelf [data-container="'+id+'"]');
    const vase=ClayShopData.VESSELS.find(v=>v.id===id);
    const b=document.createElement('button');b.dataset.vase=id;
    b.setAttribute('aria-pressed',source.getAttribute('aria-pressed'));
    const price=source.querySelector('small');
    b.innerHTML='<img src="'+vase.img+'" alt=""><strong>'+vase.short+'</strong><small>'+(price?price.textContent+' 贝壳 · 去晨市':b.getAttribute('aria-pressed')==='true'?'使用中':'换上这款')+'</small>';
    b.onclick=()=>{pocket.close();source.click()};
    grid.append(b);
  }
  pocket.showModal();
 }
 const shortcut=document.createElement('button');
 shortcut.id='bag-button';shortcut.textContent='贝壳包';shortcut.onclick=open;
 document.querySelector('#flower-cat-tabs').append(shortcut);
 const spots=[[.068,.414],[.14,.35],[.041,.288],[.045,.651],[.105,.606],[.17,.536],[.365,.562]];
 spots.forEach(([x,y],i)=>{
   const b=document.createElement('button'),fl=i===6?null:ClayShopData.FLOWERS[i];
   b.className='basket-spot';
   b.title=fl?fl.name:'打开贝壳包';b.setAttribute('aria-label',b.title);
   Object.assign(b.style,{left:x*100+'%',top:y*100+'%',width:fl?'5.8%':'7%',height:fl?'8%':'9%'});
   b.onclick=()=>{
     if(!fl)return open();
     document.querySelector('#flower-cat-tabs [data-cat=all]').click();
     document.querySelector('#flower-tray [data-fid="'+fl.id+'"]')?.click();
   };
   rack.append(b);
 });
})();
