// Guest rewards loop: welcome offer → claim form → rewards wallet → reminders → rating → referral.
// No backend: guest profiles live in this browser's localStorage, so staff see them only on the same device.
// Reminders are prepared as ready-to-send WhatsApp messages for staff; nothing is sent automatically.

const GUEST_KEY='zaika.guests.v1',ME_KEY='zaika.me.v1',OFFER_KEY='zaika.offer.v1';
const RW_DAY=864e5,RW_VALID_DAYS=14,RW_REF_PCT=10,RW_REF_CAP=150;
const RW_TYPES={
 appetizer:{label:'Free appetizer',cat:'Starters',noun:'starter',icon:'🥗'},
 dessert:{label:'Free dessert',cat:'Sweets',noun:'dessert',icon:'🍮'},
 pct:{label:RW_REF_PCT+'% off your first order',icon:'🤝'}
};
const RW_MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const RW_ALPHA='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I so codes are easy to read out
const rwNow=()=>Date.now();

function rwRefFromUrl(){try{const r=(new URLSearchParams(location.search).get('ref')||'').toUpperCase();return/^FR-[A-Z0-9]{4}$/.test(r)?r:''}catch(e){return''}}
Object.assign(S,{ov:null,offerSkip:false,useRw:true,delAsk:false,ref:rwRefFromUrl()});

// ---------- storage ----------
function rwLoad(){try{const l=JSON.parse(localStorage.getItem(GUEST_KEY)||'[]');return Array.isArray(l)?l:[]}catch(e){return[]}}
function rwSave(l){try{localStorage.setItem(GUEST_KEY,JSON.stringify(l));return true}catch(e){return false}}
function rwMe(){try{const id=localStorage.getItem(ME_KEY);return(id&&rwLoad().find(g=>g.id===id))||null}catch(e){return null}}
function rwPut(g){const l=rwLoad(),i=l.findIndex(x=>x.id===g.id);if(i>=0)l[i]=g;else l.unshift(g);return rwSave(l)}
const rwSeen=()=>{try{return!!localStorage.getItem(OFFER_KEY)}catch(e){return false}};

// ---------- small helpers ----------
function rwRand(n){let a=new Uint8Array(n);try{crypto.getRandomValues(a)}catch(e){a=a.map(()=>Math.random()*256)}return Array.from(a,b=>RW_ALPHA[b%RW_ALPHA.length]).join('')}
const rwInit=n=>((String(n).match(/[A-Za-z]+/g)||[]).map(w=>w[0]).join('').toUpperCase()+'XX').slice(0,2);
const rwToday=()=>{const d=new Date(rwNow());d.setHours(0,0,0,0);return d};
const rwNextDay=()=>{const d=rwToday();d.setDate(d.getDate()+1);return d.getTime()};
const rwFmt=t=>new Date(t).toLocaleDateString('en-IN',{day:'numeric',month:'short'});
const rwDaysTo=d=>Math.round((d-rwToday())/RW_DAY);
const rwValidMD=(m,d)=>{const t=new Date(2000,m-1,d);return t.getMonth()===m-1&&t.getDate()===d}; // 2000 is a leap year, so 29 Feb is allowed
function rwNextBday(b){const m=/^(\d\d)-(\d\d)$/.exec(b||'');if(!m)return null;const t=rwToday();let d=new Date(t.getFullYear(),+m[1]-1,+m[2]);if(d<t)d=new Date(t.getFullYear()+1,+m[1]-1,+m[2]);return d}
const rwBdayText=b=>{const m=/^(\d\d)-(\d\d)$/.exec(b||'');return m?(+m[2])+' '+RW_MONTHS[+m[1]-1]:''};

// ---------- rewards ----------
function rwMake(g,type,o){const t=rwNow();return Object.assign({type,code:rwInit(g.name)+'-'+rwRand(4),issuedAt:t,validFrom:t,expiresAt:t+RW_VALID_DAYS*RW_DAY,usedAt:null},o||{})}
function rwState(r){const t=rwNow();return r.usedAt?'used':t>r.expiresAt?'expired':t<r.validFrom?'soon':'active'}
const rwLeft=r=>Math.max(0,Math.ceil((r.expiresAt-rwNow())/RW_DAY));
// A birthday dessert is issued once the birthday is within 7 days; it lasts until 7 days after.
function rwSync(g){const d=rwNextBday(g.bday);if(!d||rwDaysTo(d)>7)return g;const y=d.getFullYear();
 if(g.rewards.some(r=>r.type==='dessert'&&r.year===y))return g;
 g.rewards.push(rwMake(g,'dessert',{year:y,expiresAt:d.getTime()+8*RW_DAY}));rwPut(g);return g}
// What a reward is worth on the current cart (one unit of the cheapest matching dish, or a capped percentage).
function rwValue(r){if(r.type==='pct')return Math.min(RW_REF_CAP,Math.round(sub()*RW_REF_PCT/100));
 const cat=RW_TYPES[r.type].cat,ps=Object.entries(S.cart).map(([i,q])=>M.find(x=>x.id==i)).filter(m=>m&&m.c===cat).map(m=>m.p);return ps.length?Math.min(...ps):0}
function rwPick(){const g=rwMe();if(!g)return null;rwSync(g);let best=null;
 g.rewards.forEach(r=>{if(rwState(r)!=='active')return;const amt=rwValue(r);if(amt>0&&(!best||amt>best.amt))best={r,amt}});return best}
function rwDiscount(){const p=rwPick();return p&&S.useRw?{amt:p.amt,code:p.r.code,type:p.r.type}:{amt:0}}
function rwConsume(dc){if(!dc.amt)return;const g=rwMe(),r=g&&g.rewards.find(x=>x.code===dc.code);if(r){r.usedAt=rwNow();rwPut(g)}}
// Extra order fields; only defined values, because Firestore rejects undefined.
function rwOrderExtra(dc){if(!dc.amt)return{};const g=rwMe(),o={reward:dc.code,disc:dc.amt};if(dc.type==='pct'&&g&&g.refBy)o.ref=g.refBy;return o}

// ---------- reminders ----------
function rwMessages(g){const first=g.name.split(' ')[0],out=[],app=g.rewards.find(r=>r.type==='appetizer'),b=rwNextBday(g.bday);
 out.push([`Welcome to Zaika, ${first}!`,app?`Your free appetizer (${app.code}) unlocks on ${rwFmt(app.validFrom)}.`:'']);
 if(b&&rwDaysTo(b)<=7)out.push(['Your birthday is coming up!','We have a special gift waiting for you: a free dessert.']);
 if(app&&rwState(app)==='active'&&rwLeft(app)<=7)out.push([`${first}, we still owe you that free appetizer!`,`Your reward is available for another ${rwLeft(app)} day${rwLeft(app)===1?'':'s'}.`]);
 if(g.rewards.some(r=>r.usedAt))out.push(['Bring a friend and enjoy a special discount together.']);
 return out.map(m=>m.filter(Boolean))}
// The next message staff should send this guest (birthday first, then the expiring reward), or null.
function rwDue(g){const first=g.name.split(' ')[0],sent=g.sent||[],b=rwNextBday(g.bday);
 if(b&&rwDaysTo(b)<=7){const key='birthday-'+b.getFullYear(),d=g.rewards.find(r=>r.type==='dessert'&&r.year===b.getFullYear());
  if(!sent.includes(key)&&d)return{key,kind:'Birthday',text:`Hi ${first}! Your birthday is coming up 🎉 We have a special gift waiting for you at Zaika: a free dessert (code ${d.code}), valid until ${rwFmt(d.expiresAt-RW_DAY)}.`}}
 const a=g.rewards.find(r=>r.type==='appetizer'&&rwState(r)==='active'&&rwLeft(r)<=7);
 if(a&&!sent.includes('expiry-'+a.code))return{key:'expiry-'+a.code,kind:'Reward',text:`Hi ${first}, we still owe you that free appetizer! Your reward ${a.code} is available for another ${rwLeft(a)} day${rwLeft(a)===1?'':'s'}. Show this message at Zaika.`};
 return null}

// ---------- overlay: offer → form → done ----------
const rwAsk=()=>`<div class="ovl"><div class="mdl" role="dialog" aria-modal="true" aria-labelledby="rwt"><button class="nb x" data-s="rwx" aria-label="Close">✕</button><div class="gift">🎁</div><small class="sub">${S.ref?'A FRIEND INVITED YOU':'A GIFT BEFORE YOU ORDER'}</small><h2 id="rwt">Would you like a<br><em>free appetizer</em><br>on your next visit?</h2>${S.ref?`<p class="sub">Plus ${RW_REF_PCT}% off your first order.</p>`:''}<button class="btn" data-s="rwyes">Yes, please!</button><button class="nb" data-s="rwlater">Maybe later</button></div></div>`;
function rwForm(){const u=S.user||{},nm=u.name&&u.name!=='Guest'?u.name:'';
 return`<div class="ovl"><div class="mdl" role="dialog" aria-modal="true" aria-labelledby="rwt"><button class="nb x" data-s="rwx" aria-label="Close">✕</button><h2 id="rwt">Claim your reward</h2><p class="sub">Tell us a little about you.</p>
 <label for="rw-nm">Name</label><input class="in" id="rw-nm" autocomplete="name" value="${esc(nm)}">
 <label for="rw-ph">Mobile number</label><input class="in" id="rw-ph" type="tel" inputmode="numeric" autocomplete="tel" placeholder="10-digit mobile">
 <label for="rw-em">Email (optional)</label><input class="in" id="rw-em" type="email" autocomplete="email" value="${esc(S.em||'')}">
 <label for="rw-mo">Birthday (optional, for a birthday gift)</label><div class="two"><select class="in" id="rw-mo" aria-label="Birthday month"><option value="">Month</option>${RW_MONTHS.map((m,i)=>`<option value="${i+1}">${m}</option>`).join('')}</select><select class="in" id="rw-dy" aria-label="Birthday day"><option value="">Day</option>${Array.from({length:31},(_,i)=>`<option value="${i+1}">${i+1}</option>`).join('')}</select></div>
 <label class="ck"><input type="checkbox" id="rw-ok"><span>I agree to receive reward and birthday messages from Zaika. Staff can delete my details any time.</span></label>
 <p class="warn" role="alert" id="rw-err"></p><button class="btn" data-s="rwgo">Get my reward</button></div></div>`}
function rwDoneV(){const g=rwMe();if(!g)return'';const a=g.rewards.find(r=>r.type==='appetizer');
 return`<div class="ovl"><div class="mdl" role="dialog" aria-modal="true" aria-labelledby="rwt"><div class="gift">🎉</div><h2 id="rwt">You’re in, ${esc(g.name.split(' ')[0])}!</h2>${a?`<div class="wal"><div class="wi">${RW_TYPES.appetizer.icon}</div><div class="wm"><b>Free appetizer</b><small>${a.code}</small></div><div class="wd">Unlocks ${rwFmt(a.validFrom)}</div></div>`:''}<p class="sub">It’s saved in Rewards and applies at checkout on your next visit.${g.refBy?` Your ${RW_REF_PCT}% friend discount works on this visit.`:''}</p><button class="btn" data-s="rwdone">Start ordering</button></div></div>`}
function ovR(){const el=$('ovl');if(!el)return;
 if(!S.ov&&S.v==='menu'&&ready()&&!rwMe()&&!rwSeen()&&!S.offerSkip)S.ov='ask';
 el.innerHTML=S.ov==='ask'?rwAsk():S.ov==='form'?rwForm():S.ov==='done'?rwDoneV():'';
 const open=!!S.ov;['main','cbar','bot'].forEach(id=>{const n=$(id);if(n){if(open)n.setAttribute('inert','');else n.removeAttribute('inert')}});
 if(open){const f=el.querySelector('input,.btn');if(f)f.focus()}}

function rwClaim(){const v=id=>($(id)||{}).value||'',err=m=>{$('rw-err').textContent=m};
 const name=v('rw-nm').trim().slice(0,60),email=v('rw-em').trim(),mo=+v('rw-mo'),dy=+v('rw-dy');
 let ph=v('rw-ph').replace(/[\s()-]/g,'');if(ph.length>10)ph=ph.replace(/^(\+91|91|0)/,'');
 if(!name)return err('Please enter your name.');
 if(!/^[6-9]\d{9}$/.test(ph))return err('Enter a valid 10-digit mobile number.');
 if(email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return err('That email doesn’t look right.');
 if(!!mo!==!!dy)return err('Choose both month and day, or leave the birthday blank.');
 if(mo&&!rwValidMD(mo,dy))return err('That birthday date doesn’t exist.');
 if(!$('rw-ok').checked)return err('Please tick the box to get your reward messages.');
 const p2=n=>String(n).padStart(2,'0'),g={id:'g-'+rwNow().toString(36)+rwRand(3),name,phone:ph,email,bday:mo?p2(mo)+'-'+p2(dy):'',consentAt:rwNow(),refCode:'FR-'+rwRand(4),refBy:S.ref||'',rewards:[],sent:[],joinedAt:rwNow()};
 const t=rwNextDay();g.rewards.push(rwMake(g,'appetizer',{validFrom:t,expiresAt:t+RW_VALID_DAYS*RW_DAY}));
 if(g.refBy)g.rewards.push(rwMake(g,'pct',{expiresAt:rwNow()+30*RW_DAY}));
 let ok=rwPut(g);try{localStorage.setItem(ME_KEY,g.id);localStorage.setItem(OFFER_KEY,'1')}catch(e){ok=false}
 if(!ok||!rwMe())return err('Couldn’t save on this device. Turn off private browsing and try again.');
 S.ov='done';ovR()}

// ---------- guest screens ----------
function rwWallet(r,g){const st=rwState(r),d=RW_TYPES[r.type],tag=st==='used'?'REDEEMED':st==='expired'?'EXPIRED':st==='soon'?'Unlocks '+rwFmt(r.validFrom):rwLeft(r)+' day'+(rwLeft(r)===1?'':'s')+' left';
 return`<div class="wal ${st}"><div class="wi">${d.icon}</div><div class="wm"><b>${d.label}</b><small>${esc(g.name)} · ${r.code}</small></div><div class="wd">${tag}</div></div>`}
function rewardsV(){const g=rwMe();
 if(!g)return`<section><h2>Rewards</h2><div class="fc" style="text-align:center"><div class="gift">🎁</div><b>Free appetizer on your next visit</b><p>Tell us a little about you and we’ll save it for you.${S.ref?` Plus ${RW_REF_PCT}% off your first order.`:''}</p><button class="btn" data-s="rwopen">Claim my reward</button></div></section>`;
 rwSync(g);const order={active:0,soon:1,expired:2,used:3},rs=[...g.rewards].sort((a,b)=>order[rwState(a)]-order[rwState(b)]);
 return`<section><h2>Hi ${esc(g.name.split(' ')[0])} 👋</h2><h3>Your rewards</h3>${rs.map(r=>rwWallet(r,g)).join('')}<p class="sub">Rewards apply automatically at checkout when your cart has a matching dish. Staff can also redeem a code at the table.</p>
 <h3>Messages</h3><div>${rwMessages(g).map(m=>`<div class="mgrp">${m.map(l=>`<div class="mb">${esc(l)}</div>`).join('')}</div>`).join('')}</div>
 <div class="fc" style="text-align:center"><small class="sub">BRING A FRIEND</small><div class="gift">🤝</div><b>${RW_REF_PCT}% off for your friend</b><p>They get ${RW_REF_PCT}% off their first order (up to ${R(RW_REF_CAP)}). Your code: <b>${g.refCode}</b></p><button class="btn" data-s="rwshare">Share with a friend</button></div>
 <p class="sub" style="margin-top:16px">Your details are stored on this device only.</p>${S.delAsk?'<button class="btn ghost" data-s="rwdel2">Tap again to delete my details</button>':'<button class="nb" data-s="rwdel">Delete my details</button>'}</section>`}
async function rwShare(){const g=rwMe();if(!g)return;
 const url=location.href.split(/[?#]/)[0]+'?ref='+g.refCode,text=`${g.name.split(' ')[0]} invited you to Zaika! Scan the table QR, order from your seat and get ${RW_REF_PCT}% off your first order (up to ₹${RW_REF_CAP}). ${url}`;
 if(navigator.share){try{await navigator.share({title:'Zaika',text});return}catch(e){if(e&&e.name==='AbortError')return}}
 window.open('https://wa.me/?text='+encodeURIComponent(text),'_blank','noopener')}
const rwBtn=()=>`<button class="nb" data-s="go" data-v="rewards">Rewards</button>`;

// ---------- checkout ----------
function rwCheckout(dc){const g=rwMe();
 if(!g)return`<div class="bar"><span>🎁 Free appetizer on your next visit</span><button class="nb pr" data-s="rwopen">Claim</button></div>`;
 const p=rwPick();
 if(p&&S.useRw)return`<div class="line"><span>🎁 ${RW_TYPES[p.r.type].label} (${p.r.code})</span><span>−${R(p.amt)} <button class="nb" data-s="rwtog">Remove</button></span></div>`;
 if(p)return`<div class="bar"><span>🎁 You have ${RW_TYPES[p.r.type].label.toLowerCase()} (−${R(p.amt)})</span><button class="nb pr" data-s="rwtog">Apply</button></div>`;
 const soon=g.rewards.find(r=>rwState(r)==='soon'),act=g.rewards.find(r=>rwState(r)==='active'&&r.type!=='pct');
 if(act)return`<p class="sub">🎁 Add a ${RW_TYPES[act.type].noun} to use your ${RW_TYPES[act.type].label.toLowerCase()}.</p>`;
 if(soon)return`<p class="sub">🎁 Your ${RW_TYPES[soon.type].label.toLowerCase()} unlocks on ${rwFmt(soon.validFrom)}.</p>`;
 return''}

// ---------- rating after the meal ----------
function saveRating(patch){const o=S.last;if(!o)return;
 if(o._id&&S.all.some(x=>x._id===o._id))upd(o._id,patch);
 else{Object.assign(o,patch);if(S.db&&o._id&&!String(o._id).startsWith('local-'))S.db.collection('orders').doc(o._id).update(patch).catch(()=>{})}}
function rateCard(o){if(o.status!=='served')return'';const g=rwMe(),who=esc((g?g.name:o.by||'').split(' ')[0]);
 const stars=`<div class="stars" role="radiogroup" aria-label="Rate your experience">${[1,2,3,4,5].map(n=>`<button class="${o.rating>=n?'on':''}" data-s="star" data-v="${n}" role="radio" aria-checked="${o.rating===n}" aria-label="${n} star${n>1?'s':''}">★</button>`).join('')}</div>`;
 if(!o.rating)return`<div class="fc" style="text-align:center"><b>Thanks for dining${who?', '+who:''}!</b><p>How was your experience?</p>${stars}</div>`;
 if(o.rating<=3&&!o.fb)return`<div class="fc" style="text-align:center"><b>Sorry it wasn’t great.</b>${stars}<p>What could we do better? Only the staff will see this.</p><textarea class="in" id="rw-fb" rows="3" maxlength="300" aria-label="What could we do better"></textarea><button class="btn" data-s="fb">Send feedback</button></div>`;
 return`<div class="fc" style="text-align:center"><b>Thank you for rating us ${o.rating}★</b>${stars}${o.rating>=4?`<p>Enjoyed it? <button class="nb pr" data-s="go" data-v="rewards">Bring a friend</button></p>`:''}</div>`}

// ---------- staff: guests tab + tonight extras ----------
function rwStaffAction(g,r){const st=rwState(r);
 if(st==='active')return`<button class="btn ghost" data-s="rwrdm" data-v="${g.id}|${r.code}">Redeem</button>`;
 if(st==='soon')return`<span class="sub">Unlocks ${rwFmt(r.validFrom)}</span> <button class="nb" data-s="rwunl" data-v="${g.id}|${r.code}">Unlock now</button>`;
 return st==='used'?'<span class="rb">Redeemed</span>':'<span class="sub">Expired</span>'}
function guestsV(){const refs={};S.all.forEach(o=>{if(o.ref)refs[o.ref]=(refs[o.ref]||0)+1});
 const head='<p class="sub">Guests who claimed the welcome reward on this device. “Message” opens WhatsApp with the text filled in; nothing is sent automatically.</p>',gs=rwLoad().map(rwSync);
 if(!gs.length)return head+'<p class="empty">No guests yet. They appear here after claiming the welcome reward.</p>';
 return head+gs.map(g=>{const due=rwDue(g),n=refs[g.refCode]||0;
  return`<div class="ord"><div class="line"><b>${esc(g.name)}</b><span class="sub">${esc(g.phone)}${g.bday?' · 🎂 '+rwBdayText(g.bday):''}</span></div>${g.rewards.map(r=>`<div class="line"><span>${RW_TYPES[r.type].icon} ${RW_TYPES[r.type].label} · ${r.code}</span><span>${rwStaffAction(g,r)}</span></div>`).join('')}<div class="line"><span class="sub">Friends referred: ${n}</span>${n>(g.refGranted||0)?`<button class="btn ghost" data-s="rwgrant" data-v="${g.id}">Give referral reward</button>`:''}</div><div class="cta" style="margin:8px 0 0">${due?`<button class="btn" data-s="rwwa" data-v="${g.id}">${due.kind} message · WhatsApp</button>`:'<span class="sub">No message due</span>'}</div></div>`}).join('')}
function rwRatingCard(all){const rs=all.filter(o=>o.rating),avg=rs.length?(rs.reduce((a,o)=>a+o.rating,0)/rs.length).toFixed(1):'–';
 return`<div class="fc"><b style="font-size:26px">${avg}${rs.length?'★':''}</b><p>Avg rating${rs.length?' ('+rs.length+')':''}</p></div>`}
function rwLowList(all){const l=all.filter(o=>o.rating&&o.rating<=3&&o.fb);
 return l.length?`<h3>Needs attention</h3>${l.map(o=>`<div class="ord"><div class="line"><b>Table ${o.table} · #${o.no} · ${o.rating}★</b><span class="sub">${esc(o.by||'')}</span></div><div>${esc(o.fb)}</div></div>`).join('')}`:''}

// ---------- events (called first by the global click handler) ----------
function rwStaffReward(v,fn){const[id,code]=v.split('|'),g=rwLoad().find(x=>x.id===id),r=g&&g.rewards.find(x=>x.code===code);if(r){fn(r,g);rwPut(g);$('stf').innerHTML=stf()}}
function rwClick(a,v){switch(a){
 case'rwyes':case'rwopen':S.ov='form';ovR();return true;
 case'rwlater':case'rwx':S.offerSkip=true;S.ov=null;ovR();return true;
 case'rwgo':rwClaim();return true;
 case'rwdone':S.ov=null;render();return true;
 case'rwtog':S.useRw=!S.useRw;refresh();return true;
 case'rwshare':rwShare();return true;
 case'rwdel':S.delAsk=true;$('main').innerHTML=rewardsV();return true;
 case'rwdel2':{const id=(rwMe()||{}).id;rwSave(rwLoad().filter(g=>g.id!==id));try{localStorage.removeItem(ME_KEY);localStorage.removeItem(OFFER_KEY)}catch(e){}S.delAsk=false;toast('Your details were deleted');$('main').innerHTML=rewardsV();return true}
 case'star':saveRating({rating:+v});if(S.v==='done')$('main').innerHTML=done2();return true;
 case'fb':{const t=(($('rw-fb')||{}).value||'').trim().slice(0,300);saveRating({fb:t||'(no comment)'});if(S.v==='done')$('main').innerHTML=done2();toast('Thanks, we’ll look into it');return true}
 case'rwrdm':rwStaffReward(v,r=>{r.usedAt=rwNow();r.usedBy='staff'});return true;
 case'rwunl':rwStaffReward(v,r=>{r.validFrom=rwNow()});return true;
 case'rwgrant':{const g=rwLoad().find(x=>x.id===v);if(g){g.rewards.push(rwMake(g,'pct',{expiresAt:rwNow()+30*RW_DAY}));g.refGranted=(g.refGranted||0)+1;rwPut(g);$('stf').innerHTML=stf()}return true}
 case'rwwa':{const g=rwLoad().find(x=>x.id===v),d=g&&rwDue(g);if(d){window.open('https://wa.me/91'+g.phone+'?text='+encodeURIComponent(d.text),'_blank','noopener');g.sent=[...(g.sent||[]),d.key];rwPut(g);$('stf').innerHTML=stf()}return true}
 default:return false}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&S.ov&&S.ov!=='done'){S.offerSkip=true;S.ov=null;ovR()}});
// Another tab (e.g. staff redeeming a code) changed guest data: refresh what's on screen.
window.addEventListener('storage',e=>{if(e.key!==GUEST_KEY)return;if(S.v==='rewards')$('main').innerHTML=rewardsV();if(S.v==='staff'&&S.st==='guests'&&$('stf'))$('stf').innerHTML=stf()});
