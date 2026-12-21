window.FloristKit=(()=>{
 const tools=[
 ['floral_shears','花剪','斜剪花茎'],['thorn_stripper','去刺撸叶钳','去刺、整捆摘叶'],
 ['woody_shears','木本剪','修剪硬枝'],['paper_scissors','花纸剪','修剪包装纸边缘'],['ribbon_shears','缎带剪','裁剪丝带'],
 ['jug','水壶','换水时加清水'],['cloth','抹布','开店前清洁桌面'],['pump','换水机','自动排水、注水，到线停止'],
 ['dew','晨露喷雾','清透水光'],['honey','蜜橘喷雾','暖金蜜光'],['star','星雾喷雾','星光点缀'],['shape','造型工具','调整花枝与配叶']
 ];
 const boxArt=`<svg viewBox="0 0 80 62" fill="none" aria-hidden="true"><path d="M27 16V9Q27 4 33 4H47Q53 4 53 9V16" stroke="#e9bc8c" stroke-width="6"/><rect x="5" y="15" width="70" height="43" rx="11" fill="#8eaec7" stroke="#fff4dd" stroke-width="3"/><path d="M6 31Q40 46 74 31V24Q74 15 65 15H15Q6 15 6 24Z" fill="#bcd6e8" stroke="#fff6e7" stroke-width="2"/><path d="M11 36V49Q11 53 18 53H62Q69 53 69 49V36" stroke="#fff9ed" stroke-width="1.7" stroke-dasharray="3 3"/><path d="M37 44L26 32Q23 25 30 25Q32 19 37 22Q41 15 46 22Q52 20 53 26Q61 27 55 34L44 44Z" stroke="#fff1ce" stroke-width="2" fill="#ffa881"/><path d="M40 40L31 26M42 40L50 26M41 39V23" stroke="#ffdfb4" stroke-width="2"/><circle cx="41" cy="43" r="4" fill="#fff8dd"/></svg>`;
 function art(id){
   if(tools.slice(0,5).some(t=>t[0]===id))return ClayFloristEncyclopedia.getToolIllustration(id);
   const mist={dew:'#89cabc',honey:'#f7b975',star:'#bcabdc'}[id];
   const paths={jug:'<path d="M51 21Q75 16 63 39L53 45" fill="none"/><path d="M14 12Q30 18 51 12Q47 28 56 45Q60 64 34 63Q10 63 17 43Q28 25 14 12Z" fill="#fff6df"/><path d="M19 42Q36 48 54 42" stroke="#9cbdd3" stroke-width="6"/>',cloth:'<rect x="8" y="18" width="56" height="40" rx="10" fill="#94cbba"/><rect x="13" y="23" width="46" height="30" rx="6" stroke="white" stroke-dasharray="3 3" fill="none"/><circle cx="36" cy="38" r="7" fill="#fff7df"/>',pump:'<path d="M18 23V16H47V32M31 10H60" fill="none" stroke-width="6"/><rect x="25" y="30" width="39" height="29" rx="11" fill="#a5d6e3"/>',shape:'<path d="M13 53Q8 19 55 12Q60 48 13 53Z" fill="#adcca3"/><path d="M9 60L51 22M37 35V21M27 44H43" fill="none"/>'};
   return '<svg viewBox="0 0 72 72" stroke="#846c56" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">'+(paths[id]||'<path d="M29 24V13H44V24M29 16H17" fill="#ffe8ba"/><rect x="18" y="24" width="36" height="40" rx="14" fill="'+mist+'"/><path d="M36 32L39 41L47 44L39 47L36 55L33 47L25 44L33 41Z" fill="#fff8db" stroke="none"/>')+'</svg>'
 }
 function mount(parent,context){
  const prep=!!context,kit=document.createElement('div');kit.className='flower-kit';
  kit.innerHTML='<button type="button" class="kit-handle" aria-expanded="false" aria-label="工具箱">'+boxArt+'<span>工具箱</span></button><section hidden><div class="kit-head">花艺工具箱<button aria-label="收起工具箱">×</button></div><div class="kit-items"></div><small aria-live="polite"></small></section>';
  parent.append(kit);
  const handle=kit.firstChild,panel=kit.lastChild,grid=panel.querySelector('.kit-items'),note=panel.lastChild;
  function close(){panel.hidden=true;handle.setAttribute('aria-expanded','false')}
  function hint(t){note.textContent=t}
  function use(id){
   if(prep)return context.use(id);
   if(id==='shape'){document.querySelector('#tool-switch').click();return}
   const src=id==='pump'?parent.querySelector('.tank-pump'):parent.querySelector('[data-tool="'+id+'"],[data-mist="'+id+'"]');
   src?.click();
  }
  function open(){
   grid.replaceChildren();
   const allowed=id=>prep?context.active()===id:!['jug','cloth'].includes(id);
   hint(prep?'亮起的工具现在可以取用':'选好花枝，再取用工具');
   for(const [id,name,desc] of [...tools].sort((a,b)=>Number(allowed(b[0]))-Number(allowed(a[0])))){
    const item=document.createElement('button');item.type='button';item.dataset.equipment=id;item.title=desc;
    item.setAttribute('aria-disabled',String(!allowed(id)));item.innerHTML=art(id)+'<span>'+name+'</span>';
    const info=()=>hint(allowed(id)?desc:(prep&&!['jug','cloth','thorn_stripper','floral_shears','pump'].includes(id)?'营业插花时使用':desc));
    item.onfocus=item.onmouseenter=info;
    item.onclick=()=>{if(!allowed(id)){info();return}close();use(id)};
    grid.append(item)
   }
   panel.hidden=false;grid.scrollTop=0;handle.setAttribute('aria-expanded','true')
  }
  handle.onclick=()=>panel.hidden?open():close();panel.querySelector('.kit-head button').onclick=close;
  parent.onpointerdown=e=>{if(!kit.contains(e.target))close()};
  kit.onkeydown=e=>{if(e.key==='Escape'){close();handle.focus();e.stopPropagation();e.preventDefault()}};
  return {close}
 }
 return {mount}
})();
FloristKit.mount(document.querySelector('#studio-view'));
