// 花材成本在售出时计入利润，在采购时支付现金。
const FlowerBooks=(()=>{
  const year=()=>new Date().getFullYear();
  const fresh=(day=1)=>({day,year:year(),used:{},annual:{},orders:0,yearUsed:0,yearBought:0,yearRent:0,yearSpent:0,debt:0,closing:false,advance:false});
  function book(s){
    const b=s.business ||= fresh(s.dayIndex+1);
    if(b.year!==year()) Object.assign(b,{year:year(),yearLoss:0,annual:{},yearUsed:0,yearBought:0,yearRent:0,yearSpent:0});
    return b;
  }
  function purchase(s,qty,cost){
    const b=book(s);b.yearBought+=qty;b.yearSpent+=cost;
    b.paidToday=(b.paidToday||0)+cost;
  }
  function waste(s,i){
    const b=book(s);b.loss=(b.loss||0)+1;b.yearLoss=(b.yearLoss||0)+1;
  }
  function sale(s,stems){
    const b=book(s);
    for(const item of stems)if(!item.isRescue){
      b.used[item.flowerId]=(b.used[item.flowerId]||0)+1;b.yearUsed++;b.annual[item.flowerId]=(b.annual[item.flowerId]||0)+1;
    }
    b.orders++;
  }
  function bill(s,flowers){
    const b=book(s),rent=b.day%7===0?100:0;
    const rows=flowers.map((f,i)=>{
      const loose=(s.tableItems||[]).filter(t=>t.kind==='flower'&&t.i===i).length;
      const reserved=b.stand?.stems.filter(t=>t.i===i).length||0;
      const qty=Math.max(0,6-loose-reserved-(s.stock[f.id]||0));
      return {id:f.id,name:f.name,annual:b.annual[f.id]||0,used:b.used[f.id]||0,qty,cost:qty*f.cost};
    });
    const sum=k=>rows.reduce((a,r)=>a+r[k],0);
    const cost=sum('cost')+(b.emergency||0),due=cost+rent+b.debt;
    return {rows,rent,cost,qty:sum('qty')+(b.emergencyQty||0),used:sum('used'),due,balance:Math.max(0,s.coins-due),debt:Math.max(0,due-s.coins),net:s.dayEarned-cost-rent-(b.decorToday||0)-(b.paidToday||0)};
  }
  function settle(s,flowers){
    const b=book(s);
    if(!b.closing)return false;
    const invoice=bill(s,flowers);
    b.closing=false;
    for(const r of invoice.rows)s.stock[r.id]=(s.stock[r.id]||0)+r.qty;
    s.coins=invoice.balance;b.debt=invoice.debt;
    b.yearRent+=invoice.rent;b.yearSpent+=invoice.cost;b.yearBought+=invoice.qty;
    s.salesBook.net-=invoice.rent;s.salesBook.lifetimeNet-=invoice.rent;
    b.paidToday=0;b.loss=0;b.emergency=0;b.emergencyQty=0;b.day++;b.orders=0;b.used={};b.advance=false;
    return true;
  }
  return {fresh,book,purchase,waste,sale,bill,settle};
})();
if(typeof module!=='undefined')module.exports=FlowerBooks;
