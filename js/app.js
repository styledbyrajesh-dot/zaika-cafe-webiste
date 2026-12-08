// Router (render), click and input handlers.
function render(){nav();stopScan();const V={landing,login,menu,scan,qrs,checkout:chk,done:done2,staff:staffV,rewards:rewardsV};$('main').innerHTML=V[S.v]();cbar();ovR();window.scrollTo(0,0);
 if(S.v==='scan')startScan();
 if(S.v==='qrs')document.querySelectorAll('.qr').forEach(el=>{try{const q=qrcode(0,'M');q.addData('ZAIKA-TABLE-'+el.dataset.n);q.make();let s;try{s=q.createSvgTag({cellSize:4,margin:2,scalable:true})}catch(e){s=q.createSvgTag(4,2)}el.innerHTML=s}catch(e){el.textContent='QR unavailable'}})}
function keep(){const y=scrollY;render();scrollTo(0,y)}
function refresh(){if($('lst')){$('lst').innerHTML=lst();nav();cbar()}else{const y=scrollY;nav();$('main').innerHTML=S.v==='checkout'?chk():$('main').innerHTML;cbar();scrollTo(0,y)}if(S.v==='checkout'&&!cartN()){S.v='menu';render()}}
document.addEventListener('input',e=>{if(e.target.id==='nm')S.nm=e.target.value;if(e.target.id==='em')S.em=e.target.value;if(e.target.id==='q'){S.f.q=e.target.value;$('lst').innerHTML=lst()}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(!b)return;const a=b.dataset.s,v=b.dataset.v,f=S.f;
 if(rwClick(a,v))return;
 if(a==='adv'){upd(v,{status:b.dataset.n});return}
 if(a==='paid'){upd(v,{paid:true});return}
 if(a==='stn'){stationReady(v,b.dataset.n);return}
 if(a==='stab'){S.st=v;$('main').innerHTML=staffV();return}
 if(a==='sel'){S.sel=+v;$('stf').innerHTML=stf();return}
 if(a==='bot'){S.bot=!S.bot;if(S.bot&&!S.chat.length)S.chat.push({r:'b',h:`Hi${S.user?' '+esc(S.user.name):''}! Tell me your mood or what you’re craving. I can suggest dishes and even add them to your cart.`});botR();return}
 if(a==='ask'){ask(v);return}
 if(a==='send'){const i=$('bi'),x=i.value;i.value='';ask(x);return}
 if(a==='inc'||a==='dec'){S.cart[v]=(S.cart[v]||0)+(a==='inc'?1:-1);if(S.cart[v]<=0)delete S.cart[v];refresh();return}
 if(a==='go'){let t=v;if(t==='staff'&&!S.staff)t='landing';else if(['scan','checkout'].includes(t)&&!S.user)t='login';else if(t==='checkout'&&!S.table)t='scan';else if(t==='checkout'&&!cartN())t='menu';S.v=t;if(t==='login')S.err=''}
 else if(a==='veg'){f.veg=v;keep();return}
 else if(a==='cat'){f.cat=v;keep();return}
 else if(a==='tog'){f[v]=!f[v];keep();return}
 else if(a==='no'){f.no=f.no.includes(v)?f.no.filter(x=>x!==v):[...f.no,v];keep();return}
 else if(a==='table'){setTable(v);return}
 else if(a==='pay'){S.pay=v;refresh();return}
 else if(a==='place'){placeOrder();return}
 else if(a==='out'){S.user=null;S.table=null;S.cart={};S.chat=[];S.turns=[];S.bot=false;S.v='landing'}
 else if(a==='login'){const em=S.em.trim();if(v==='Email'&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)){S.err='Enter a valid email address.'}else{S.user={p:v==='Google'?'Gmail':v,name:S.nm.trim()||(v==='Email'?em.split('@')[0]:'Guest')};S.err='';S.v=S.table?'menu':'scan'}}
 render()});
