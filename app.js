const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>new Date().toISOString().slice(0,10),inr=n=>'₹'+Number(n).toLocaleString('en-IN');
const ROLES={admin:'Admin',hr:'HR Manager',inventory:'Inventory Manager',procurement:'Procurement Officer',manager:'Manager',finance:'Finance Officer',sales:'Sales Executive',employee:'Employee'};
const NAV={dash:'Dashboard',inv:'Inventory',proc:'Procurement',fin:'Finance',hr:'HR & Payroll',sales:'Sales',admin:'Admin',docs:'Docs & Tests'};
const ACC={admin:Object.keys(NAV),hr:['dash','hr','docs'],inventory:['dash','inv','docs'],procurement:['dash','inv','proc','docs'],manager:['dash','inv','proc','fin','hr','sales','docs'],finance:['dash','fin','docs'],sales:['dash','sales','inv','docs'],employee:['dash','hr','docs']};
/* ===== Data access layer ===== */
class Repo{constructor(mem){this.k='unierp_v1';this.mem=mem;this.d=(!mem&&this.load())||this.seed();const a=this.d.users.find(x=>x.id==='admin');if(a&&a.name==='Riya Admin')a.name='Ramji Soni'}
load(){try{return JSON.parse(localStorage.getItem(this.k))}catch(e){return null}}
save(){if(this.mem)return;try{localStorage.setItem(this.k,JSON.stringify(this.d))}catch(e){}}
nid(p){return p+(++this.d.seq)}
log(u,a){this.d.logs.unshift({t:new Date().toLocaleString(),u:u?u.name:'-',a});this.d.logs=this.d.logs.slice(0,150)}
note(role,m){this.d.notes.unshift({role,m,t:new Date().toLocaleString()});this.d.notes=this.d.notes.slice(0,40)}
seed(){const u=(id,n,r,b)=>({id,name:n,email:id+'@unierp.com',pw:'Demo@1234',role:r,basic:b,leaveBal:12});
const it=(id,c,n,cat,p,re,a,b)=>({id,code:c,name:n,cat,unit:'pc',price:p,reorder:re,stock:{Pune:a,Lucknow:b}});
return{seq:100,users:[u('admin','Ramji Soni','admin',50000),u('hr','Hema HR','hr',40000),u('inventory','Ivan Stores','inventory',32000),u('procurement','Pooja Buyer','procurement',34000),u('manager','Manoj Manager','manager',60000),u('finance','Farah Finance','finance',42000),u('sales','Sanjay Sales','sales',35000),u('employee','Amit Sharma','employee',30000)],
items:[it('I1','STL-01','Steel Rod','Raw',500,50,30,10),it('I2','CPR-02','Copper Wire','Raw',320,40,60,45),it('I3','BRG-03','Ball Bearing','Parts',150,100,220,180),it('I4','MTR-04','Electric Motor','Finished',9500,10,25,18)],
vendors:[{id:'V1',name:'Sharma Steel',contact:'9811100001',city:'Pune'},{id:'V2',name:'Awadh Metals',contact:'9811100002',city:'Lucknow'}],
customers:[{id:'C1',name:'Bharat Engineering',contact:'9822200001',city:'Kanpur'}],
pos:[{id:'PO1',vendor:'V1',lines:[{item:'I1',qty:100,price:500}],total:50000,status:'Pending Approval',date:'2026-11-20'}],
invoices:[{id:'INV1',type:'Sales',ref:'SO0',party:'Bharat Engineering',amount:22000,paid:0,date:'2026-11-18'}],
expenses:[{id:'E1',dept:'Production',cat:'Maintenance',amt:8500,date:'2026-11-15'}],
leaves:[{id:'L1',uid:'employee',type:'Casual',from:'2026-12-10',to:'2026-12-11',days:2,status:'Pending'}],
att:[],pay:[],sales:[],logs:[],notes:[]}}}
/* ===== Business layer (services) ===== */
class Svc{constructor(r,s){this.r=r;this.s=s}get d(){return this.r.d}}
class InventoryService extends Svc{
total(i){return Object.values(i.stock).reduce((a,b)=>a+b,0)}
low(i){return this.total(i)<i.reorder}
upsert(f,u){if(!f.code||!f.name)throw'Code and name are required';if(this.d.items.some(i=>i.code===f.code&&i.id!==f.id))throw'Item code already exists';
const o={code:f.code,name:f.name,cat:f.cat,unit:f.unit||'pc',price:+f.price||0,reorder:+f.reorder||0,stock:{Pune:+f.Pune||0,Lucknow:+f.Lucknow||0}};
if(f.id)Object.assign(this.d.items.find(i=>i.id===f.id),o);else this.d.items.push({id:this.r.nid('I'),...o});this.r.log(u,(f.id?'Updated':'Added')+' item '+f.code)}
remove(id,u){this.d.items=this.d.items.filter(i=>i.id!==id);this.r.log(u,'Deleted item '+id)}
transfer(id,a,b,q,u){q=+q;const i=this.d.items.find(x=>x.id===id);if(a===b)throw'Choose two different plants';if(!(q>0))throw'Quantity must be above 0';if(i.stock[a]<q)throw'Only '+i.stock[a]+' in stock at '+a;i.stock[a]-=q;i.stock[b]+=q;this.r.log(u,`Moved ${q} ${i.name}: ${a} to ${b}`)}
add(id,plant,q){this.d.items.find(i=>i.id===id).stock[plant]+=q}
take(id,q){const i=this.d.items.find(x=>x.id===id);if(this.total(i)<q)throw'Only '+this.total(i)+' '+i.name+' in stock';for(const p of Object.keys(i.stock)){const x=Math.min(q,i.stock[p]);i.stock[p]-=x;q-=x}if(this.low(i))this.r.note('inventory','Low stock: '+i.name)}}
class FinanceService extends Svc{
invoice(type,ref,party,amount){this.d.invoices.push({id:this.r.nid('INV'),type,ref,party,amount,paid:0,date:today()})}
status(v){return v.paid>=v.amount?'Paid':v.paid>0?'Partial':'Unpaid'}
pay(id,amt,u){amt=+amt;const v=this.d.invoices.find(x=>x.id===id);if(!(amt>0))throw'Enter an amount above 0';if(v.paid+amt>v.amount)throw'Amount exceeds the balance of '+inr(v.amount-v.paid);v.paid+=amt;this.r.log(u,`Payment ${inr(amt)} on ${id}`)}
expense(f,u){if(!(+f.amt>0))throw'Amount must be above 0';this.d.expenses.push({id:this.r.nid('E'),dept:f.dept,cat:f.cat,amt:+f.amt,date:today()});this.r.log(u,'Expense '+inr(f.amt)+' / '+f.dept)}}
class ProcurementService extends Svc{
vendor(f,u){if(!f.name)throw'Vendor name is required';this.d.vendors.push({id:this.r.nid('V'),name:f.name,contact:f.contact,city:f.city});this.r.log(u,'Added vendor '+f.name)}
create(vid,lines,u){lines=lines.filter(l=>l.item&&+l.qty>0).map(l=>({item:l.item,qty:+l.qty,price:+l.price||0}));if(!vid||!lines.length)throw'Pick a vendor and at least one item line';
const po={id:this.r.nid('PO'),vendor:vid,lines,total:lines.reduce((a,l)=>a+l.qty*l.price,0),status:'Pending Approval',date:today()};this.d.pos.push(po);this.r.note('manager',po.id+' awaits approval');this.r.log(u,'Created '+po.id)}
decide(id,ok,reason,u){const p=this.d.pos.find(x=>x.id===id);if(p.status!=='Pending Approval')throw'Already decided';p.status=ok?'Approved':'Rejected';p.reason=reason;this.r.note('procurement',id+' '+p.status.toLowerCase());this.r.log(u,p.status+' '+id)}
receive(id,u){const p=this.d.pos.find(x=>x.id===id);if(p.status!=='Approved')throw'Only approved orders can be received';p.lines.forEach(l=>this.s.inv.add(l.item,'Pune',l.qty));p.status='Received';
this.s.fin.invoice('Purchase',id,this.d.vendors.find(v=>v.id===p.vendor).name,p.total);this.r.log(u,'Goods received for '+id)}}
class HRService extends Svc{
mark(u){if(this.d.att.some(a=>a.uid===u.id&&a.date===today()))throw'Attendance already marked today';this.d.att.push({uid:u.id,date:today(),time:new Date().toLocaleTimeString()})}
apply(u,f){const days=Math.round((new Date(f.to)-new Date(f.from))/864e5)+1;if(!f.from||!f.to||!(days>0))throw'Check the leave dates';if(days>u.leaveBal)throw'Insufficient leave balance ('+u.leaveBal+' days left)';
this.d.leaves.push({id:this.r.nid('L'),uid:u.id,type:f.type,from:f.from,to:f.to,days,status:'Pending'});this.r.note('hr',u.name+' requested leave')}
decide(id,ok,reason,u){const l=this.d.leaves.find(x=>x.id===id);if(l.status!=='Pending')throw'Already decided';l.status=ok?'Approved':'Rejected';l.reason=reason;if(ok)this.d.users.find(x=>x.id===l.uid).leaveBal-=l.days;this.r.note(l.uid==='employee'?'employee':'admin','Leave '+l.id+' '+l.status.toLowerCase());this.r.log(u,l.status+' leave '+id)}}
class PayrollService extends Svc{
calc(b){const g=b*1.2,x=Math.round(b*.12);return{gross:g,ded:x,net:g-x}}
run(month,u){let n=0;for(const e of this.d.users){if(this.d.pay.some(p=>p.uid===e.id&&p.month===month))continue;this.d.pay.push({uid:e.id,month,basic:e.basic,...this.calc(e.basic)});n++}if(!n)throw'Payroll already generated for '+month;this.r.log(u,'Payroll run '+month)}}
class SalesService extends Svc{
customer(f,u){if(!f.name)throw'Customer name is required';this.d.customers.push({id:this.r.nid('C'),name:f.name,contact:f.contact,city:f.city})}
order(cid,iid,qty,u){qty=+qty;if(!cid||!iid||!(qty>0))throw'Pick a customer, an item and a quantity';const it=this.d.items.find(i=>i.id===iid),c=this.d.customers.find(x=>x.id===cid);this.s.inv.take(iid,qty);
const o={id:this.r.nid('SO'),cust:c.name,item:it.name,qty,total:qty*it.price,date:today()};this.d.sales.push(o);this.s.fin.invoice('Sales',o.id,c.name,o.total);this.r.log(u,'Sales order '+o.id)}}
class Auth extends Svc{
login(e,p){const u=this.d.users.find(x=>x.email===String(e).trim().toLowerCase()&&x.pw===p);if(!u)throw'Wrong email or password';return u}
register(f){if(!f.name||!/^\S+@\S+\.\S+$/.test(f.email))throw'Enter a name and a valid email';if((f.pw||'').length<8)throw'Password needs 8 or more characters';if(this.d.users.some(x=>x.email===f.email.toLowerCase()))throw'Email already registered';
this.d.users.push({id:this.r.nid('U'),name:f.name,email:f.email.toLowerCase(),pw:f.pw,role:'employee',basic:25000,leaveBal:12})}
setRole(id,role,u){this.d.users.find(x=>x.id===id).role=role;this.r.log(u,'Role of '+id+' set to '+role)}}
const mk=r=>{const s={};s.inv=new InventoryService(r,s);s.fin=new FinanceService(r,s);s.proc=new ProcurementService(r,s);s.hr=new HRService(r,s);s.pay=new PayrollService(r,s);s.sales=new SalesService(r,s);s.auth=new Auth(r,s);return s};
/* ===== Presentation layer ===== */
const R=new Repo(),S=mk(R);let U=null,tab='dash',TR=null;
const is=(...r)=>U&&(U.role==='admin'||r.includes(U.role)),can=is;
const T=(h,rows)=>`<div class=ow><table><tr>${h.map(x=>'<th>'+x+'</th>').join('')}</tr>${rows.length?rows.map(r=>'<tr>'+r.map((x,i)=>'<td data-label="'+h[i]+'">'+x+'</td>').join('')+'</tr>').join(''):'<tr><td colspan='+h.length+'>Nothing here yet.</td></tr>'}</table></div>`;
const bd=(t,c)=>`<span class="bd ${c||''}">${esc(t)}</span>`,btn=(l,f,c)=>`<button class="b ${c||''}" onclick="${f}">${l}</button>`;
const toast=m=>{const t=$('#t');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2600)};
const X=(f,m)=>{try{f();R.save();render();if(m)toast(m)}catch(e){toast(e.message||e)}};
const cm=()=>$('#m').innerHTML='',go=k=>{tab=k;document.body.classList.remove('nav');render()},sel=a=>a.map(x=>[x,x]);
function form(title,fields,ok,v={}){$('#m').innerHTML=`<div class=mb><div class=md><h3>${title}</h3><div id=er class=er></div>${fields.map(f=>`<label>${f.l}${f.o?`<select name=${f.n}>${f.o.map(o=>`<option value="${esc(o[0])}" ${v[f.n]==o[0]?'selected':''}>${esc(o[1])}</option>`).join('')}</select>`:`<input name=${f.n} type=${f.t||'text'} value="${esc(v[f.n]??'')}">`}</label>`).join('')}<div class=row>${btn('Cancel','cm()')}${btn('Save','sub()','p')}</div></div></div>`;
window.sub=()=>{const o={};document.querySelectorAll('#m [name]').forEach(e=>o[e.name]=e.value);try{ok(o);R.save();cm();render()}catch(e){$('#er').textContent=e.message||e}}}
const F=(n,l,t)=>({n,l,t}),items=()=>[['','Select item'],...R.d.items.map(i=>[i.id,i.name])];
const vn=id=>(R.d.vendors.find(v=>v.id===id)||{}).name,un=id=>(R.d.users.find(v=>v.id===id)||{}).name;
const gear=c=>`<svg class="${c}" viewBox="-50 -50 100 100" fill="none" stroke="currentColor"><circle r="44" stroke-width="12" stroke-dasharray="5.76 5.76"/><circle r="36" stroke-width="4"/><circle r="14" stroke-width="4"/><path d="M-36 0H-14M14 0H36M0-36V-14M0 14V36" stroke-width="3"/></svg>`;
const EYE=`<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:middle"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z"/><circle cx="12" cy="12" r="3"/></svg>`;
const bgx=()=>`<div class=bgx>${gear('g1')}${gear('g2')}${gear('g3')}${gear('g4')}</div>`;
function loginView(){return`${bgx()}<button class="b tg" onclick="tg()" title="Dark / light mode" aria-label="Switch dark or light mode">${EYE}</button><div class=lg><div class=c><h1>UniERP</h1><p style="color:var(--mu)">Enterprise ERP portal for manufacturing: inventory, procurement, finance, HR and sales in one place.</p><div id=er class=er></div><label>Email<input id=em value="admin@unierp.com"></label><label>Password<input id=pw type=password value="Demo@1234"></label><div class=row>${btn('Create account','reg()')}${btn('Log in','dl()','p')}</div></div><div class=c><b>Demo accounts</b> (password Demo@1234)<br>${Object.keys(ROLES).map(r=>`<span class="b ch" onclick="$('#em').value='${r}@unierp.com'">${ROLES[r]}</span>`).join('')}</div></div>`}
function dl(){try{U=S.auth.login($('#em').value,$('#pw').value);tab='dash';R.log(U,'Logged in');R.save();render()}catch(e){$('#er').textContent=e.message||e}}
function reg(){form('Create account',[F('name','Full name'),F('email','Email'),F('pw','Password (8+ characters)','password')],v=>S.auth.register(v))}
function render(){if(!U){$('#app').innerHTML=loginView();fx();return}if(!ACC[U.role].includes(tab))tab='dash';
$('#app').innerHTML=`<button class="b mbtn" onclick="document.body.classList.toggle('nav')" aria-label="Open menu"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button><div class=scrim onclick="document.body.classList.remove('nav')"></div><div class=lay><aside><h2>UniERP</h2>${ACC[U.role].map(k=>`<a class="${k==tab?'on':''}" onclick="go('${k}')">${NAV[k]}</a>`).join('')}<div class=who>${esc(U.name)}<br><small>${ROLES[U.role]}</small><br><a onclick="tg()" title="Dark / light mode" aria-label="Switch dark or light mode">${EYE}</a> · <a onclick="U=null;render()">Log out</a></div></aside><main>${V[tab]()}</main></div>`;deck();fx()}
const k=(l,v,c)=>`<div><small>${l}</small><b class="${c||''}" style="${c?'color:var(--er)':''}">${v}</b></div>`;
const V={
dash(){const d=R.d,low=d.items.filter(i=>S.inv.low(i)),mx=Math.max(...d.items.map(i=>S.inv.total(i)),1),nt=d.notes.filter(n=>n.role===U.role||U.role==='admin').slice(0,6);
return`<h1>Dashboard</h1><div class=kp>${k('Items',d.items.length)}${k('Low stock',low.length,low.length?'er':'')}${k('POs pending',d.pos.filter(p=>p.status=='Pending Approval').length)}${k('Leaves pending',d.leaves.filter(l=>l.status=='Pending').length)}${k('Unpaid invoices',inr(d.invoices.reduce((a,v)=>a+v.amount-v.paid,0)))}${k('Sales',inr(d.sales.reduce((a,s)=>a+s.total,0)))}${k('Expenses',inr(d.expenses.reduce((a,e)=>a+e.amt,0)))}</div>
<div class=c><h3>Stock by item</h3>${d.items.map(i=>`<div class=br><span>${esc(i.name)}</span><div class=tr><i class="${S.inv.low(i)?'lo':''}" style="width:${S.inv.total(i)/mx*100}%"></i></div><b>${S.inv.total(i)}</b></div>`).join('')}</div>
<div class=c><h3>Alerts</h3>${low.map(i=>`<div>${bd('Low stock','er')} ${esc(i.name)}: ${S.inv.total(i)} left, reorder level ${i.reorder}</div>`).join('')}${nt.map(n=>`<div>${bd('Notice')} ${esc(n.m)} <small>${n.t}</small></div>`).join('')||(low.length?'':'No alerts.')}</div>`},
inv(){const d=R.d,ed=is('inventory');return`<h1>Inventory</h1><div class=c><div class=bar><h3>Items and stock</h3>${ed?btn('Add item','itemF()','p'):''}</div>${T(['Code','Item','Category','Pune','Lucknow','Total','Reorder','Status',''],d.items.map(i=>[i.code,esc(i.name),i.cat,i.stock.Pune,i.stock.Lucknow,S.inv.total(i),i.reorder,S.inv.low(i)?bd('Low stock','er'):bd('OK','ok'),ed?btn('Edit',`itemF('${i.id}')`)+btn('Transfer',`trF('${i.id}')`)+btn('Delete',`X(()=>S.inv.remove('${i.id}',U),'Item deleted')`,'d'):'']))}</div>`},
proc(){const d=R.d,pr=is('procurement');return`<h1>Procurement</h1><div class=c><div class=bar><h3>Purchase orders</h3>${pr?btn('New purchase order','poF()','p'):''}</div>${T(['PO','Vendor','Date','Lines','Total','Status',''],d.pos.map(p=>[p.id,esc(vn(p.vendor)),p.date,p.lines.map(l=>esc(R.d.items.find(i=>i.id===l.item).name)+' ×'+l.qty).join(', '),inr(p.total),bd(p.status,p.status=='Approved'||p.status=='Received'?'ok':p.status=='Rejected'?'er':'wa'),(p.status=='Pending Approval'&&is('manager')?btn('Approve',`X(()=>S.proc.decide('${p.id}',true,'',U),'Approved')`,'p')+btn('Reject',`rjF('proc','${p.id}')`,'d'):'')+(p.status=='Approved'&&pr?btn('Receive goods',`X(()=>S.proc.receive('${p.id}',U),'Stock updated')`,'p'):'')]))}</div>
<div class=c><div class=bar><h3>Vendors</h3>${pr?btn('Add vendor',"form('Add vendor',[F('name','Name'),F('contact','Contact'),F('city','City')],v=>S.proc.vendor(v,U))",'p'):''}</div>${T(['ID','Name','Contact','City'],d.vendors.map(v=>[v.id,esc(v.name),esc(v.contact),esc(v.city)]))}</div>`},
fin(){const d=R.d,f=is('finance');return`<h1>Finance</h1><div class=c><h3>Invoices and ledger</h3>${T(['Invoice','Type','Ref','Party','Amount','Paid','Status',''],d.invoices.map(v=>{const s=S.fin.status(v);return[v.id,v.type,v.ref,esc(v.party),inr(v.amount),inr(v.paid),bd(s,s=='Paid'?'ok':s=='Partial'?'wa':'er'),f&&s!='Paid'?btn('Record payment',`form('Payment for ${v.id}',[F('a','Amount','number')],o=>S.fin.pay('${v.id}',o.a,U),{a:${v.amount-v.paid}})`):'']}))}<p>Receivable (sales): <b>${inr(d.invoices.filter(v=>v.type=='Sales').reduce((a,v)=>a+v.amount-v.paid,0))}</b> · Payable (purchase): <b>${inr(d.invoices.filter(v=>v.type=='Purchase').reduce((a,v)=>a+v.amount-v.paid,0))}</b></p></div>
<div class=c><div class=bar><h3>Expenses by department</h3>${f?btn('Add expense',"form('Add expense',[{n:'dept',l:'Department',o:sel(['Production','Stores','HR','Sales','Admin'])},F('cat','Category'),F('amt','Amount','number')],v=>S.fin.expense(v,U))",'p'):''}</div>${T(['ID','Department','Category','Amount','Date'],d.expenses.map(e=>[e.id,e.dept,esc(e.cat),inr(e.amt),e.date]))}</div>`},
hr(){const d=R.d,all=is('hr','manager'),mine=x=>all||x.uid===U.id,ls=d.leaves.filter(mine),ps=d.pay.filter(mine);return`<h1>HR and payroll</h1>
<div class=c><div class=bar><h3>Attendance</h3>${btn('Mark my attendance today','X(()=>S.hr.mark(U),"Attendance marked")','p')}</div>${T(['Employee','Date','Check-in'],d.att.filter(mine).slice(-8).map(a=>[esc(un(a.uid)),a.date,a.time]))}</div>
<div class=c><div class=bar><h3>Leave (my balance: ${U.leaveBal} days)</h3>${btn('Apply for leave',"form('Apply for leave',[{n:'type',l:'Type',o:sel(['Casual','Sick','Earned'])},F('from','From','date'),F('to','To','date')],v=>S.hr.apply(U,v))",'p')}</div>${T(['ID','Employee','Type','From','To','Days','Status',''],ls.map(l=>[l.id,esc(un(l.uid)),l.type,l.from,l.to,l.days,bd(l.status,l.status=='Approved'?'ok':l.status=='Rejected'?'er':'wa'),l.status=='Pending'&&all&&l.uid!==U.id?btn('Approve',`X(()=>S.hr.decide('${l.id}',true,'',U),'Leave approved')`,'p')+btn('Reject',`rjF('hr','${l.id}')`,'d'):'']))}</div>
<div class=c><div class=bar><h3>Payroll</h3>${is('hr')?btn('Generate this month',"X(()=>S.pay.run(today().slice(0,7),U),'Payroll generated')",'p'):''}</div>${T(['Employee','Month','Gross','Deductions','Net',''],ps.map(p=>[esc(un(p.uid)),p.month,inr(p.gross),inr(p.ded),'<b>'+inr(p.net)+'</b>',btn('View slip',`slip('${p.uid}','${p.month}')`)]))}</div>`},
sales(){const d=R.d,s=is('sales');return`<h1>Sales</h1><div class=c><div class=bar><h3>Sales orders</h3>${s?btn('New sales order',"form('New sales order',[{n:'c',l:'Customer',o:R.d.customers.map(c=>[c.id,c.name])},{n:'i',l:'Item',o:items()},F('q','Quantity','number')],v=>S.sales.order(v.c,v.i,v.q,U))",'p'):''}</div>${T(['Order','Customer','Item','Qty','Total','Date'],d.sales.map(o=>[o.id,esc(o.cust),esc(o.item),o.qty,inr(o.total),o.date]))}<small>Confirming an order deducts stock and raises an invoice automatically.</small></div>
<div class=c><div class=bar><h3>Customers</h3>${s?btn('Add customer',"form('Add customer',[F('name','Name'),F('contact','Contact'),F('city','City')],v=>S.sales.customer(v,U))",'p'):''}</div>${T(['ID','Name','Contact','City'],d.customers.map(c=>[c.id,esc(c.name),esc(c.contact),esc(c.city)]))}</div>`},
admin(){const d=R.d;return`<h1>Admin</h1><div class=c><h3>Users and roles</h3>${T(['Name','Email','Role'],d.users.map(u=>[esc(u.name),esc(u.email),`<select onchange="X(()=>S.auth.setRole('${u.id}',this.value,U),'Role updated')">${Object.keys(ROLES).map(r=>`<option value=${r} ${u.role==r?'selected':''}>${ROLES[r]}</option>`).join('')}</select>`]))}</div><div class=c><h3>Audit log</h3>${T(['Time','User','Action'],d.logs.map(l=>[l.t,esc(l.u),esc(l.a)]))}</div>`},
docs(){return`<h1>Docs and tests</h1><div class=c><h3>SRS summary</h3><p>UniERP is a web ERP portal that replaces disconnected spreadsheets across Inventory, Procurement, Finance, HR/Payroll and Sales. User classes: Employee, Manager, Administrator plus department roles. Functional requirements FR1–FR20 are implemented per module; non-functional: role-based access, fast pages, audit trail, modular design, mobile-friendly UI.</p><p><b>SDLC:</b> Incremental model, 4 increments (Login/Inventory, Procurement/Finance, HR/Payroll, Sales/Dashboards).</p></div>
<div class=c><h3>Design</h3><p><b>Layers:</b> Presentation (this UI) → Business services → Data access (Repo) → Storage. <b>OOP:</b> Svc base class (abstraction); InventoryService, FinanceService, ProcurementService, HRService, PayrollService, SalesService, Auth inherit it (inheritance); each service encapsulates its rules and data.</p><p><b>Key flows:</b> PO created → Manager approves → goods received → stock rises and purchase invoice is raised. Leave applied → balance check → HR decision → balance deducted. Sales order → stock deducted → sales invoice raised.</p></div>
<div class=c><div class=bar><h3>Automated test cases</h3>${btn('Run tests','TR=tests();render()','p')}</div>${TR?T(['Test case','Result'],TR.map(t=>[t[0],bd(t[1]?'Pass':'Fail',t[1]?'ok':'er')]))+`<p>${TR.filter(t=>t[1]).length}/${TR.length} passed</p>`:'Run the tests to check all core rules on a scratch copy of the data.'}</div>`}};
function itemF(id){const i=id&&R.d.items.find(x=>x.id===id);form(i?'Edit item':'Add item',[F('code','Code'),F('name','Name'),F('cat','Category'),F('price','Unit price','number'),F('reorder','Reorder level','number'),F('Pune','Stock at Pune','number'),F('Lucknow','Stock at Lucknow','number')],v=>S.inv.upsert({...v,id},U),i?{...i,Pune:i.stock.Pune,Lucknow:i.stock.Lucknow}:{})}
function trF(id){form('Transfer stock',[{n:'a',l:'From',o:sel(['Pune','Lucknow'])},{n:'b',l:'To',o:sel(['Lucknow','Pune'])},F('q','Quantity','number')],v=>S.inv.transfer(id,v.a,v.b,v.q,U))}
function poF(){const f=[{n:'v',l:'Vendor',o:R.d.vendors.map(v=>[v.id,v.name])}];for(let n=1;n<4;n++)f.push({n:'i'+n,l:'Item '+n,o:items()},F('q'+n,'Quantity','number'),F('p'+n,'Unit price','number'));
form('New purchase order',f,v=>S.proc.create(v.v,[1,2,3].map(n=>({item:v['i'+n],qty:v['q'+n],price:v['p'+n]})),U))}
function rjF(m,id){form('Reject with reason',[F('r','Reason')],v=>m=='proc'?S.proc.decide(id,false,v.r,U):S.hr.decide(id,false,v.r,U))}
function slip(uid,m){const p=R.d.pay.find(x=>x.uid==uid&&x.month==m);$('#m').innerHTML=`<div class=mb><div class=md><h3>Salary slip: ${esc(un(uid))}, ${m}</h3>${T(['Item','Amount'],[['Basic',inr(p.basic)],['Allowances (20%)',inr(p.gross-p.basic)],['Gross',inr(p.gross)],['Deductions (12%)',inr(p.ded)],['<b>Net pay</b>','<b>'+inr(p.net)+'</b>']])}<div class=row>${btn('Close','cm()','p')}</div></div></div>`}
function tests(){const r=new Repo(1),s=mk(r),u=r.d.users[0],emp=r.d.users[7],o=[],it=r.d.items[0];const t=(n,f)=>{let ok;try{ok=!!f()}catch(e){ok=false}o.push([n,ok])},th=f=>{try{f();return false}catch(e){return true}};
t('TC1 Valid login succeeds',()=>s.auth.login('admin@unierp.com','Demo@1234'));t('TC2 Wrong password rejected',()=>th(()=>s.auth.login('admin@unierp.com','bad')));
t('TC3 Low-stock flag on Steel Rod',()=>s.inv.low(it));t('TC4 Stock transfer moves quantity',()=>{s.inv.transfer('I1','Pune','Lucknow',5,u);return it.stock.Pune==25&&it.stock.Lucknow==15});
t('TC5 Over-transfer blocked',()=>th(()=>s.inv.transfer('I1','Pune','Lucknow',999,u)));
t('TC6 PO approve + receive raises stock and invoice',()=>{const b=s.inv.total(it);s.proc.create('V1',[{item:'I1',qty:100,price:500}],u);const p=r.d.pos.at(-1);s.proc.decide(p.id,true,'',u);s.proc.receive(p.id,u);return s.inv.total(it)==b+100&&r.d.invoices.some(v=>v.ref==p.id)});
t('TC7 Receiving an unapproved PO blocked',()=>{s.proc.create('V1',[{item:'I1',qty:1,price:1}],u);return th(()=>s.proc.receive(r.d.pos.at(-1).id,u))});
t('TC8 Leave over balance blocked',()=>th(()=>s.hr.apply(emp,{type:'Casual',from:'2026-12-01',to:'2026-12-30'})));
t('TC9 Leave approval deducts balance',()=>{s.hr.decide('L1',true,'',u);return emp.leaveBal==10});
t('TC10 Sales order deducts stock + raises invoice',()=>{const b=s.inv.total(r.d.items[3]);s.sales.order('C1','I4',5,u);return s.inv.total(r.d.items[3])==b-5&&r.d.invoices.some(v=>v.type=='Sales'&&v.amount==47500)});
t('TC11 Overselling blocked',()=>th(()=>s.sales.order('C1','I4',9999,u)));
t('TC12 Payroll net = basic × 1.2 − 12%',()=>s.pay.calc(30000).net==32400);
t('TC13 Duplicate payroll run blocked',()=>{s.pay.run('2026-12',u);return th(()=>s.pay.run('2026-12',u))});
t('TC14 Full payment marks invoice Paid',()=>{s.fin.pay('INV1',22000,u);return s.fin.status(r.d.invoices[0])=='Paid'});
t('TC15 Overpayment blocked',()=>th(()=>s.fin.pay('INV1',1,u)));t('TC16 Duplicate item code blocked',()=>th(()=>s.inv.upsert({code:'STL-01',name:'X'},u)));return o}
function tg(){const n=document.documentElement.dataset.theme=='dark'?'light':'dark';document.documentElement.dataset.theme=n;try{localStorage.setItem('unierp_theme',n)}catch(e){}}
(()=>{let t='dark';try{t=localStorage.getItem('unierp_theme')||'dark'}catch(e){}document.documentElement.dataset.theme=t})();
const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.08}):null;
function fx(){if(!io)return;document.querySelectorAll('main h1,main .c,main .kp>div,.lg .c').forEach((e,i)=>{e.classList.add('rv');e.style.transitionDelay=Math.min(i*60,360)+'ms';io.observe(e)})}
const DK={};
function deck(){const m=document.querySelector('main');if(!m||tab==='dash'||tab==='inv'||tab==='proc'||tab==='fin'||tab==='hr'||tab==='sales'||tab==='docs')return;const h=m.querySelector('h1'),w=document.createElement('div');w.className='deck';[...m.children].forEach(e=>{if(e!==h)w.appendChild(e)});m.appendChild(w);
const n=w.children.length;if(n<2)return;const b=document.createElement('div');b.className='dk';b.innerHTML='<button class=b aria-label=Previous>‹</button><span>'+'<i class=dot></i>'.repeat(n)+'</span><button class=b aria-label=Next>›</button><small>Swipe, drag or use ← →</small>';m.appendChild(b);
const bt=b.querySelectorAll('button'),ds=b.querySelectorAll('.dot'),st=()=>w.children[0].offsetWidth+14,up=()=>{const i=Math.round(w.scrollLeft/st());ds.forEach((d,j)=>d.classList.toggle('on',j==i));DK[tab]=w.scrollLeft};
bt[0].onclick=()=>w.scrollBy({left:-st()});bt[1].onclick=()=>w.scrollBy({left:st()});w.onscroll=up;w.style.scrollBehavior='auto';w.scrollLeft=DK[tab]||0;w.style.scrollBehavior='';up();
let dn=0,sx=0,sl=0;w.onmousedown=e=>{if(e.target.closest('input,select,button,a,table'))return;dn=1;sx=e.pageX;sl=w.scrollLeft;w.style.scrollSnapType='none';w.style.scrollBehavior='auto'};
window.onmousemove=e=>{if(dn)w.scrollLeft=sl-(e.pageX-sx)};window.onmouseup=()=>{if(dn){dn=0;w.style.scrollSnapType='';w.style.scrollBehavior=''}}}
document.addEventListener('keydown',e=>{if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)||$('#m').innerHTML)return;const w=document.querySelector('.deck');if(!w||!['ArrowLeft','ArrowRight'].includes(e.key))return;w.scrollBy({left:(e.key=='ArrowRight'?1:-1)*(w.children[0].offsetWidth+14)});e.preventDefault()});
render();
