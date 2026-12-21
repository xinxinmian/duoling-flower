/* Shared controls for the preparation desk, lobby and spatial workbench. */
window.ShopControls=(()=>{
 const dialog=document.createElement('dialog');
 dialog.id='shop-controls';document.body.append(dialog);
 let home,desk,origin,first=false;
 const key='duoling.controls.v1';
 const button=(text,action)=>{
  const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=action;return b
 };
 function close(){
  if(first){try{localStorage.setItem(key,'1')}catch{}first=false}
  dialog.close();desk?.pause(false);desk=null
 }
 function page(title,lines,actions){
  dialog.replaceChildren();
  const h=document.createElement('h2');h.textContent=title;dialog.append(h);
  for(const [label,desc] of lines){
   const p=document.createElement('p'),strong=document.createElement('strong');
   strong.textContent=label;p.append(strong,desc);dialog.append(p)
  }
  const row=document.createElement('div');row.append(...actions);dialog.append(row);
  if(!dialog.open)dialog.showModal();
  row.firstChild.focus({preventScroll:true})
 }
 function guide(mr=false){
  page(mr?'双手操作 · 立体花台':'花店操作',mr?[
   ['拿花','拇指和食指捏住花枝，松开就放下。另一手可转动花束。'],
   ['移动','空手时，左手拇指和中指捏住前推或后拉，右手同样捏住左右移来转向。'],
   ['菜单','左手拇指和无名指捏住约 1 秒，松开后用食指碰选项。']
  ]:[
   ['营业前备花','按住纸包上的结，顺箭头向右拉开。'],
   ['立体花台','按住花枝拖动，松手放下。选「开始插花」可以细调花枝。'],
   ['返回与退出','点「菜单」，可继续游戏或返回首页。']
  ],[button(first?'开始备花':'返回菜单',()=>first?close():menu()),button(mr?'电脑操作':'PICO 手势',()=>guide(!mr))])
 }
 function menu(){
  const actions=[button('继续游戏',close),button('操作教学',()=>guide(false))];
  if(desk)actions.push(button('视角回正',()=>{desk.reset();close()}),button('暂存回店',()=>{const d=desk;close();d.leave()}));
  actions.push(button('返回首页',()=>{
   page('退出本次营业？',[[origin.id==='morning'?'备花进度':'当前进度','正常营业会自动保存。自由练习不写入营业存档。']],[
    button('继续游戏',close),button('确认返回首页',()=>{
     if(origin.canLeave&&!origin.canLeave()){page('正在整理花材',[],[button('稍后再试',close)]);return}
     const d=desk;close();origin.stopPrep?.();d?.leave();home()
    })])
  }));
  page('花店菜单',[],actions)
 }
 function open(el){
  if(dialog.open)return;
  origin=el;desk=el.desk;desk?.pause(true);menu()
 }
 function mount(host,el=host){
  const b=button('☰ 菜单',()=>open(el));b.className='shop-menu-key';b.title='菜单（Esc）';host.append(b)
 }
 dialog.oncancel=e=>{e.preventDefault();close()};
 window.addEventListener('keydown',e=>{
  if(dialog.open){
   if(e.key==='Escape'){e.preventDefault();if(!e.repeat)close()}
   e.stopImmediatePropagation();return
  }
  if(e.key!=='Escape'||e.repeat)return;
  const el=document.querySelector('#free-table[open],#morning[open]')||document.querySelector('#top-bar:not(.hidden)');
  if(!el||!document.querySelector('#title-screen.hidden')||document.querySelector('dialog[open]:not(#morning):not(#free-table),.modal:not(.hidden)'))return;
  e.preventDefault();e.stopImmediatePropagation();open(el)
 },true);
 return {mount,open,init(fn){home=fn;mount(document.querySelector('#top-bar .bar-left'),document.querySelector('#top-bar'))},
 intro(el){
  try{if(localStorage.getItem(key))return}catch{}
  first=true;origin=el;guide()
 },get active(){return dialog.open}}
})();
