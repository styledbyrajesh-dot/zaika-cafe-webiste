// Standalone storage: orders live in localStorage and sync across browser tabs.
// Overrides local() and upd() from staff.js (later script wins).
const ORDER_KEY='zaika.orders.v1';
function loadLocal(){try{return JSON.parse(localStorage.getItem(ORDER_KEY)||'[]')}catch(e){return[]}}
function saveLocal(){if(S.all.length>200)S.all.length=200;try{localStorage.setItem(ORDER_KEY,JSON.stringify(S.all))}catch(e){}}
function local(o){o._id='local-'+Date.now()+Math.random().toString(36).slice(2,6);S.all.unshift(o);saveLocal();onOrders()}
async function upd(id,patch){const o=S.all.find(x=>x._id===id);if(!o)return;
 if(S.db&&!id.startsWith('local-')){try{await S.db.collection('orders').doc(id).update(patch)}catch(e){toast('Could not update the order')}}
 else{Object.assign(o,patch);saveLocal();onOrders()}}
window.addEventListener('storage',e=>{if(e.key!==ORDER_KEY||S.db)return;S.all=loadLocal();
 if(S.last&&S.last._id){const m=S.all.find(x=>x._id===S.last._id);if(m)S.last=m}
 onOrders();if(S.v==='done'&&S.last)$('main').innerHTML=done2()});
