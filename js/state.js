// Global app state and small helpers (formatting, cart maths, toast).
const S={v:'landing',user:null,table:null,cart:{},f:{veg:'all',cat:'All',q:'',pro:false,rt:false,bs:false,no:[]},pay:'table',orders:[],last:null,nm:'',em:'',err:'',chat:[],turns:[],bot:false,busy:false,noai:false,go2:false};
const $=id=>document.getElementById(id),R=n=>'₹'+n.toLocaleString('en-IN');
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n/g,'<br>');
const cartN=()=>Object.values(S.cart).reduce((a,b)=>a+b,0),sub=()=>Object.entries(S.cart).reduce((a,[i,q])=>a+M.find(m=>m.id==i).p*q,0);
const ready=()=>!!(S.user&&S.table);
function toast(t){$('tst').innerHTML=`<div class="toast" role="status">${esc(t)}</div>`;clearTimeout(toast.t);toast.t=setTimeout(()=>$('tst').innerHTML='',2400)}
