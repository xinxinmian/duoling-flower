(() => {
 const d=window.ClayShopData, days=d.DAYS_SCHEDULE, slots=days.flatMap(day=>day.orders);
 const moments=[
 ["她喜欢抱着吗？","谢谢！我先把花藏到背后。","她抱了一路，到家还不肯撒手。"],
 ["窗台有多宽？","这下他一进门就知道哪边是他的了。","他把书挪开了，说花可以再占点地方。"],
 ["准备摆在哪儿？","真好看，我去接妈妈了！","妈妈把花拍给爸爸看，说我把小家收拾得真好。"],
 ["外婆平时喜欢什么？","真配她那件蓝布衫。谢谢你！","外婆把照片洗了两份，一份给我，一份摆在床头。"],
 ["窗边还放了什么？","光是看着，心里就静下来了。","昨晚雨下了好久，我把椅子挪到了花旁边。"],
 ["你们约在哪儿？","这么亮眼，她准能一眼认出我。","她隔着马路就冲我招手了，还是当年那个样子。"],
 ["想什么时候送？","谢谢！这回轮到我给爸爸一个惊喜了。","爸爸把花摆在电视旁边，逢人就说是我送的。"],
 ["打算带去哪儿？","今天可算有空慢慢看花了。","我捧着花在长椅上坐到了日落。"],
 ["妈妈穿什么颜色？","我都想好第一笔画哪儿了！","妈妈最喜欢画里抱花的那双手。"],
 ["还去老地方吗？","谢谢，我这就捧着花去等她。","我早到了半小时，她已经在那儿了，手里也有花。"],
 ["你坐在哪儿？","这束花我得举高点儿！","爷爷一眼就看见我了，唱着唱着冲我眨了下眼。"],
 ["哥哥今天也来了吗？","帮我挡一下，我想藏到身后再出去！","我哥嘴上说我乱花钱，回去一路都没舍得让我拿。"],
 ["他知道您来了吗？","哎呀，看着就像给他发了个奖！","他抱着花，拉着教练拍了张合影。"]
 ];
 const library=new Map(slots.map(o=>[o.id,o]));
 const faces=window.neighbors.map((g,i)=>{
  const id='visitor'+g.id, [ask,thanks,letter]=moments[i];
  const name=({'13':'小言','14':'阿浪','11':'珊珊','12':'阿舟船长'})[g.id]||g.name.split('·')[0];
  d.CUSTOMERS[id]={id,name,title:g.traits,img:'assets/visitor-'+g.id+'.webp',
   walkStyle:['bouncy','gentle','glide','warm','gentle','brisk','bouncy','gentle','glide','warm','brisk','dash','warm'][i],
   voicePitch:[605,470,500,510,495,490,550,430,520,325,440,485,395][i],
   emoteIconKey:'flower',greetTag:['你好呀','打扰啦','你好','我来买花','想在这儿坐坐','好久不见','你好！','打扰一下','真好看','劳驾啦','你好','等我一下','慢慢来'][i],
   byeTag:thanks,arcTitle:g.title,arcTotal:1,arcTeaser:g.scene,arriveNote:g.scene, idleRemarks:[g.dialogue[1]]};
  const lines=g.dialogue.map(x=>x.replaceAll('多灵球，','').replace('你那颗贝壳扣子','窗边那片叶子'));
  const o={...slots[0],id:'visit'+g.id,customerId:id,storyChapter:g.title,dialogue:lines[0],reqText:g.title,
   replyHigh:thanks,replyMid:thanks,replyLow:thanks,sealHint:g.title,letterTitle:g.title+' · 回信',letterBody:letter,letterSign:'—— '+name};
  d.ORDER_EXTRAS[o.id]={askBtn:ask,askReply:lines[1],askHint:g.title,askBonus:12};
  library.set(o.id,o);return o
 });
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const regulars=slots.slice(0,6);
 let queue=[];
 d.planVisits=(saved,keep=0)=>{
  let line=saved?.map(id=>library.get(id));
  if(!line||line.length!==slots.length||line.some(x=>!x)){
   const shop=document.documentElement.dataset.shop;
   let lead=({bay:1,berry:7,moon:4,velvet:9,paris:3})[shop]??0;
   // A returning player starting over should meet a different first visitor.
   try {
    const key='duoling.lastGuest.'+shop, last=localStorage.getItem(key);
    if(last!==null)lead=shuffle(faces.map((_,i)=>i).filter(i=>i!==Number(last)))[0];
    if(!keep)localStorage.setItem(key,String(lead))
   }catch{}
   const guests=shuffle(faces.filter((_,i)=>i!==lead));
   guests.unshift(faces[lead]);guests.splice(3+Math.floor(Math.random()*9),0,shuffle([...regulars])[0]);
   line=slots.slice(0,keep).concat(guests.slice(0,slots.length-keep));
  }
  let n=0;
  for(const day of days)day.orders=day.orders.map(()=>({...line[n],budget:slots[n++].budget}));
  const people=[...regulars,...faces];
  const seen=new Set(line.map(o=>o.customerId));
  queue=people.filter(o=>!seen.has(o.customerId)).concat(people.filter(o=>seen.has(o.customerId))); 
  return line.map(o=>o.id)
 };
 const returns=[
 ["送给老师","想和妹妹一起给老师送花。妹妹说，老师喜欢像太阳一样暖暖的颜色。","妹妹也一起去吗？","对，她还画了一张小卡片，想亲手交给老师。","妹妹肯定抢着拿花！","老师把花和画放在了教室门口。"],
 ["两个人的窗台","这次想给我俩的窗台添点花。弟弟说想要一抹橙色，早起看着精神。","换位置了吗？","他又搬了把椅子来，现在我俩并排坐。","我回去把窗子擦亮点儿。","弟弟起床第一件事就是去看花。"],
 ["妈妈的钥匙","想买花送妈妈，再把我家的钥匙交给她。她喜欢朴素一点的，别太隆重。","钥匙也一起送吗？","嗯，我想告诉她，以后来我家不用等我开门。","这份礼物总算齐了。","第二天我回家，桌上已经有一碗热汤了。"],
 ["外婆的第一张照片","外婆学会用手机拍照了，我想买花给她当模特。她说这次喜欢鲜亮些的粉红色。","她想怎么拍？","说要拍个特写，连花瓣的边都要拍清楚。","这下外婆有得拍了！","她发来的第一张照片是花，第二张是我。"],
 ["给爸爸带花","好久没回家了，今天想带束花给爸爸。他喜欢山里野花那种自在的样子。","爸爸爱出门走走吗？","他周末总去爬山，路边开了什么花都认得。","我赶傍晚那班车，正好来得及。","爸爸接过花，问我明早要不要一起上山。"],
 ["花店的回礼","老同学寄来了亲手画的明信片。我想回送一束花，她喜欢画里那种淡紫色。","画的是什么呀？","我们放学走过的小路，两旁开满了花。","这份回礼我亲自送去。","她拿出画笔，说下张明信片就画这束花。"],
 ["爸爸上台了","今天换爸爸上台唱歌了，我想给他献花。他喜欢喜庆的红色，又怕太张扬。","他紧张吗？","嘴上说不紧张，早上偷偷练了三遍呢。","我去第一排给他打气！","爸爸下台先找我，问他的花在哪儿。"],
 ["书桌上的春天","想给自己的书桌买点花。最近总盯着电脑，喜欢嫩绿的，看着眼睛也能歇会儿。","桌上空地方多吗？","不多，刚好腾出一个小角落。","谢谢，明天上班有盼头了。","我把电脑往旁边挪了挪，给花让了个位。"],
 ["这回妈妈画我","今天妈妈给我画像，我想买花抱在怀里。我穿蓝裙子，想搭点柔柔的奶油色。","想画成什么样？","就坐在窗边笑，和平时一样。","这颜色跟裙子真合衬。","妈妈画得最仔细的是花，我还吃了点醋呢。"],
 ["每周的约会","我和老伴儿约好每周去海边散步。今天给她带点花，她说喜欢夕阳那种暖橘色。","今天也去码头吗？","嗯，等太阳落下来，看看花和晚霞哪个更美。","走喽，我得去接她了。","她说花好看，晚霞又不能带回家。"],
 ["琴边的礼物","爷爷要来听我弹琴，我想给他买花。他说浅紫色让他想起年轻时的小院。","准备弹哪首曲子？","他上次唱的那首，想听他跟着哼。","谢谢，我把花放在琴边等他。","爷爷真的跟着哼了，还多唱了一段。"],
 ["哥哥也学滑板","我哥终于敢自己滑下坡了！想给他买花庆祝，他说蓝色配白色特别帅。","这回谁教谁呀？","当然是我！扶着他跑了半天，可累坏我了。","这束花就当他的毕业礼物。","哥哥抱着花站在滑板上，让我给他拍了张照。"],
 ["奖励自己","今天我也敢下水啦，想给自己买花庆祝。我就喜欢粉粉嫩嫩的，瞧着心里甜。","外孙陪您去的吗？","是呀，他一直牵着我的手，走得比我还慢。","这束花归我，回去让他猜猜为什么！","外孙说，下回咱们一人一束。"]
 ];
 const followUps=new Map(faces.map((o,i)=>{
  const [theme,line,ask,answer,thanks,letter]=returns[i], id='again-'+o.id;
  d.ORDER_EXTRAS[id]={askBtn:ask,askReply:answer,askHint:theme,askBonus:12};
  return [o.customerId,{...o,id,sealHint:theme,letterTitle:theme+" · 回信",letterBody:letter,storyChapter:theme,reqText:theme,dialogue:line,replyHigh:thanks,replyMid:thanks,replyLow:thanks}];
 }));
 d.nextVisit=n=>{
  const person=queue[n%queue.length];
  const previous=days.flatMap(day=>day.orders).filter(o=>o.customerId===person.customerId);
  const count=previous.length+Math.floor(n/queue.length);
  const options=faces.includes(person)?[person,followUps.get(person.customerId)]:slots.filter(o=>o.customerId===person.customerId);
  const order=options[count%options.length];
  return {...order,budget:145+10*(n%5)}
 };
})();
