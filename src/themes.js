(()=>{
const variants=[
 ['bay','蜜桃海边','#90b5ca','#ffe3cc','#385975','assets/guest.webp'],
 ['berry','草莓兔屋','#e69692','#ffe7da','#9a444a'],
 ['moon','星月花语','#b29ad2','#f4e6ff','#61467d'],
 ['velvet','暗夜蔷薇','#9b445e','#f5dcc9','#653445'],
 ['paris','巴黎丝带','#cf817a','#fff0db','#974f42']
];
const root=document.documentElement,title=document.querySelector('#title-screen');
const choices=document.createElement('nav');
choices.id='storefronts';choices.setAttribute('aria-label','选择店面');
const caption=title.querySelector('.title-subtitle');
caption.setAttribute('aria-live','polite');
title.append(choices);
const picture=new Image();
const hosts='assets/florist-hosts.webp', owners={bay:'多灵球',berry:'草莓兔',moon:'银灰龙猫',velvet:'金眼黑豹',paris:'奶油熊'};
const atlas='assets/florist-rooms.webp';
const quadrant=row=>Math.max(0,variants.indexOf(row)-1);
function position(row){
 const n=quadrant(row);return (n%2?'100%':'0%')+' '+(n>=2?'100%':'0%')
}
const rim=[[0,0],[1,0],[1,.257],[.966,.278],[.938,.266],[.917,.234],[.89,.226],[.86,.209],[.83,.2],[.795,.221],[.767,.21],[.737,.226],[.705,.251],[.681,.267],[.656,.299],[.647,.329],[.663,.391],[.628,.41],[.615,.43],[.54,.43],[.533,.407],[.512,.40],[.506,.348],[.484,.364],[.48,.319],[.459,.362],[.439,.353],[.421,.36],[.416,.317],[.431,.295],[.422,.27],[.407,.26],[.394,.284],[.283,.302],[.269,.282],[.25,.295],[.244,.326],[.255,.353],[.215,.373],[.204,.31],[.179,.299],[.166,.271],[.14,.268],[.126,.306],[.099,.311],[.086,.34],[.089,.411],[.067,.415],[.042,.433],[0,.49]];
root.style.setProperty('--shop-edge','polygon('+rim.map(([x,y])=>x*100+'% '+y*100+'%').join(',')+')');
const terminal=document.createElement('button');
terminal.id='shop-sales';terminal.type='button';
function collapse(){terminal.setAttribute('aria-expanded','false')}
terminal.onclick=()=>terminal.setAttribute('aria-expanded',terminal.getAttribute('aria-expanded')!=='true');
terminal.onblur=collapse;
terminal.onkeydown=e=>{if(e.key==='Escape')collapse()};
document.querySelector('#lobby-view').append(terminal);
// A simulated payment pattern for the game only.
function starCode(){
 const badge=document.createElement('div');
 badge.className='star-code';
 badge.setAttribute('role','img');badge.setAttribute('aria-label','星形贝壳收款码');
 return badge;
}
for(const scene of [title,document.querySelector('#lobby-view'),document.querySelector('.payScene')])scene.append(starCode());
let current;
function setTheme(row,manual=false){
 const [id,name,dot,cream,ink,url]=row;
 current=row;collapse();
 root.dataset.shop=id;root.style.setProperty('--terminal','url(assets/pos-'+id+'.webp)');caption.textContent=name+' · '+owners[id];
 root.style.setProperty('--host-photo','url('+ (url||hosts) +')');
 for(const el of document.querySelectorAll('.owner-badge,.chapter-owner')) el.alt=owners[id];
 const path=url||atlas;
 root.style.setProperty('--room-position',position(row));
 picture.src=window.bayImages?.[path]||path;
 for(const [key,value] of Object.entries({dot,cream,ink,photo:'url("'+path+'")'}))root.style.setProperty('--shop-'+key,value);
 for(const b of choices.children)b.setAttribute('aria-pressed',b.dataset.id===id);
 if(manual){
  try{localStorage.setItem('duoling.shop',id)}catch{}
  const select=document.querySelector('#lobby-view .camera-select');
  if(select){select.value='first';select.onchange()}
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches)title.animate([{opacity:.75},{opacity:1}],{duration:380});
 }
}
for(const row of variants){
 const [id,name,dot,,,url]=row,b=document.createElement('button');
 b.type='button';b.dataset.id=id;b.style.setProperty('--swatch',dot);
 const room=document.createElement('div');
 room.className='shop-preview';room.style.setProperty('--terminal','url(assets/pos-'+id+'.webp)');room.append(starCode());
 room.style.backgroundImage='url("'+(url||atlas)+'")';
 if(!url){
  const portrait=document.createElement('img');
  const [bottom,height]={berry:[29,67],moon:[27.5,63],velvet:[33,57],paris:[32,58]}[id];
  portrait.alt='';portrait.src='assets/'+id+'-owner.webp';portrait.draggable=false;
  portrait.style.cssText='position:absolute;bottom:'+bottom+'%;left:50%;transform:translateX(-50%);height:'+height+'%;width:auto;max-width:66%;object-fit:contain;object-position:bottom;pointer-events:none;filter:drop-shadow(0 1px 1px #77321c40)';
  room.append(portrait);
 }
 room.style.backgroundPosition=url?'center':position(row);
 if(url)room.style.backgroundSize='cover';
 b.setAttribute('aria-label',name+' · '+owners[id]);
 b.append(room);
 b.insertAdjacentHTML('beforeend','<span><i></i>'+name+'</span>');
 b.onclick=()=>setTheme(row,true);
 choices.append(b);
}
let saved;
try{saved=localStorage.getItem('duoling.shop')}catch{}
setTheme(variants.find(v=>v[0]===saved)||variants[0]);
const glow=document.createElement('div');glow.id='petal-glints';glow.ariaHidden='true';
for(let i=0;i<21;i++){
 const light=document.createElement('b');
 light.style.cssText='left:'+(i*31%99)+'%;top:'+(i*43%87)+'%;animation-delay:-'+(i*.61)+'s';
 glow.append(light);
}
title.append(glow);
window.ShopLook={
 showSales(rows){
  terminal.replaceChildren();
  const head=document.createElement('strong');
  head.textContent='花店账本 · 贝壳';
  const glass=document.createElement('div');glass.className='ledger-glass';terminal.append(glass);glass.append(head);
  for(const [label,value] of rows){
   const row=document.createElement('span'),number=document.createElement('b');
   number.textContent=value;row.append(label,number);glass.append(row);
  }
  terminal.title='查看账本（贝壳）';
 },
 get owner(){return owners[current[0]]},
 get palette(){return current},
 paint(ctx,w,h){
  if(current[0]==='bay')return;
  const front=root.dataset.view==='first';
  ctx.save();
  if(front&&picture.complete&&picture.naturalWidth){
   ctx.save();ctx.beginPath();
   rim.forEach(([x,y])=>ctx.lineTo(x*w,y*h));ctx.closePath();ctx.clip();
   const n=quadrant(current),sw=picture.naturalWidth/2,sh=picture.naturalHeight/2;
   ctx.drawImage(picture,n%2*sw+2,Math.floor(n/2)*sh+2,sw-4,sh-4,0,0,w,h);ctx.restore();
  }
  ctx.fillStyle=current[2];ctx.globalCompositeOperation='color';ctx.globalAlpha=current[0]==='velvet' ? .61 : .36;ctx.fillRect(0,0,w,h);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=current[0]==='velvet' ? .37 : .12;ctx.fillStyle=current[4];ctx.fillRect(0,0,w,h);
  ctx.restore();
 }
};
})();
