/* Retain inventory keys for saves. The active catalogue is exactly the seven stitched stems on the cart. */
(()=>{
 const d=window.ClayShopData,archive=d.FLOWERS.slice();
 const items=[
 ['magnolia','奶油郁金香','white','main','#fff0ce',1.04],
 ['tulip','蜜桃郁金香','peach','main','#fca475',1],
 ['rose','樱粉五瓣花','blush','main','#fb9d9a',.94],
 ['willow','奶白小雏菊','white','filler','#fff2da',.88],
 ['hydrangea','晴蓝小花','blue','filler','#a7b8eb',.92],
 ['gerbera','珊瑚扶桑','peach','main','#f68372',.97],
 ['lychee_rose','蜜莓玫瑰','blush','main','#de696e',1.03]
 ];
 const map=[0,2,4,5,3,2,0,0,5,1,4,2,1,1,1,2,2,4,3,1,4,3,3,3,3,5,3,3,4,5,2,0,3,4,2,3];
 const aliases=Object.fromEntries(archive.map((f,i)=>[f.id,items[map[i]][0]]));
 aliases.lychee_rose='lychee_rose';
 d.basketId=id=>aliases[id]||id;
 d.FLOWERS.splice(0,d.FLOWERS.length,...items.map(([id,name,tone,category,colorHex,naturalHeight],i)=>({
  ...archive.find(f=>f.id===id),name,tone,category,colorHex,naturalHeight,stemAnchorX:[.49,.5,.49,.49,.51,.48,.5][i],img:'assets/basket-'+(i+1)+'.webp',noLeafImg:null,
  en:['Cream Tulip','Peach Tulip','Pink Blossom','Little Daisies','Sky Blossoms','Coral Hibiscus','Berry Rose'][i],
  role:category==='main'?'main':'accent',stemType:i===6?'thorny':'herb',note:'贝壳花篮里的手缝绒花',careTip:'轻轻整理绒面花瓣，保持干燥。'
 })));
 const words=new Map(archive.map((f,i)=>[f.name,items[map[i]][1]]));
 for(const [word,i] of Object.entries({'玉兰':0,'垂柳':3,'粉玫瑰':2,'玫瑰':6,'绣球':4,'银杏':0,'薰衣草':5,'铃兰':0,'芍药':2,'洋桔梗':1,'尤加利':2,'荔枝玫瑰':6,'非洲菊':5,'洋牡丹':1,'小雏菊':3}))words.set(word,items[i][1]);
 const pattern=new RegExp([...words.keys()].sort((a,b)=>b.length-a.length).join('|'),'g');
 function adapt(o){
  if(!o||typeof o!=='object')return;
  for(const [k,v] of Object.entries(o)){
   if(typeof v==='string'){
    if(k==='flowerId'||(Array.isArray(o)&&aliases[v]))o[k]=d.basketId(v);
    else if(/[\u4e00-\u9fff]/.test(v))o[k]=v.replace(pattern,m=>words.get(m));
   }else if(k==='rewardStock'&&v){
    o[k]={};for(const [id,count] of Object.entries(v)){const key=d.basketId(id);o[k][key]=(o[k][key]||0)+count}
   }else adapt(v);
  }
 }
 for(const key of ['DAYS_SCHEDULE','ORDER_STYLES','ORDER_EXTRAS','RESCUE_ORDER_NOTES','FLORAL_COMBOS','PLANTER_SEEDS','TOWN_EVENTS','FREE_CREATE_PROMPTS'])adapt(d[key]);
 const pairs=[[0,3],[1,2],[4,5],[0,2,4],[1,3,5],[2,3,4],[0,1,5],[0,1,2,3,4,5]];
 const titles=['奶油晨光','蜜桃初恋','蓝湾晚霞','贝壳来信','橘子汽水','云朵花环','海边日落','一篮好心情'];
 d.FLORAL_COMBOS.forEach((combo,i)=>{
   const ids=pairs[i];
   combo.flowers=ids.map(j=>items[j][0]);
   combo.name=titles[i];
   combo.hint=ids.map(j=>items[j][1]).join(' × ');
   combo.poem=['清晨的第一缕光，落在白色花瓣上。','留一朵粉花给今天想见的人。','海浪偷偷收藏了落日的颜色。','风把思念藏在了贝壳里。','细小的花朵冒着橘子味的泡泡。','白云戴上一顶粉蓝花冠。','在太阳落海前，把这束暖色送给你。','花篮里的每一种颜色，都有一份祝福。'][i];
 });
 d.PLANTER_SEEDS.forEach((seed,i)=>{seed.flowerId=items[i][0];seed.name=items[i][1]+'花种';seed.desc='浇水 '+seed.growSteps+' 次收获 '+seed.yieldCount+' 枝'+items[i][1]});
 for(const day of d.DAYS_SCHEDULE)for(const order of day.orders)order.wantFlowers=[...new Set(order.wantFlowers)];
 d.FLOWER_CATEGORIES=d.FLOWER_CATEGORIES.filter(c=>['all','main','filler'].includes(c.id));
})();
