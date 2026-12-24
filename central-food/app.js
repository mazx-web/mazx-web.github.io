/* Moteur commun : carte, panier, réservation, espace commerçant (Mazx web) */
(function(){
const S=window.SHOP, RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(q,r=document)=>r.querySelector(q), $$=(q,r=document)=>[...r.querySelectorAll(q)];
const eur=n=>n.toFixed(2).replace('.',',')+' €';
const DAYS=['dim','lun','mar','mer','jeu','ven','sam'];
const toMin=h=>{const [a,b]=h.split(':').map(Number);return a*60+b};
const fmt=m=>String(Math.floor(m/60)).padStart(2,'0')+'h'+String(m%60).padStart(2,'0');
function todaySlots(d=new Date()){return (S.hours[DAYS[d.getDay()]]||[]).map(([a,b])=>[toMin(a),toMin(b)])}
function openState(){const d=new Date(),m=d.getHours()*60+d.getMinutes(),sl=todaySlots(d);
  for(const [a,b] of sl){if(m>=a&&m<b)return {open:true,txt:'Ouvert · ferme à '+fmt(b)}}
  const nx=sl.find(([a])=>a>m); if(nx)return {open:false,txt:'Fermé · ouvre à '+fmt(nx[0])};
  for(let i=1;i<8;i++){const dd=new Date(d);dd.setDate(d.getDate()+i);const s=todaySlots(dd);if(s.length)return {open:false,txt:'Fermé · ouvre '+(i===1?'demain':['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'][dd.getDay()])+' à '+fmt(s[0][0])}}
  return {open:false,txt:'Fermé'}}
function pickupOptions(){const out=[];const now=new Date();
  for(let day=0;day<2&&out.length<40;day++){const d=new Date(now);d.setDate(now.getDate()+day);const base=day===0?now.getHours()*60+now.getMinutes()+20:0;
    for(const [a,b] of todaySlots(d)){let t=Math.max(a,Math.ceil(base/15)*15);for(;t<=b-15;t+=15)out.push({v:(day?'Demain ':'Aujourd\'hui ')+fmt(t),l:(day?'Demain · ':'Aujourd\'hui · ')+fmt(t)})}}
  return out}

/* ---------- PAGE CLIENT ---------- */
if($('#menu-tabs')){
  const st=openState(),pill=$('#open-pill');if(pill){pill.textContent=st.txt;pill.classList.toggle('closed',!st.open)}
  // horaires
  const H=$('#hours');if(H){const names={lun:'Lundi',mar:'Mardi',mer:'Mercredi',jeu:'Jeudi',ven:'Vendredi',sam:'Samedi',dim:'Dimanche'};const td=DAYS[new Date().getDay()];
    H.innerHTML=['lun','mar','mer','jeu','ven','sam','dim'].map(k=>`<li${k===td?' class="today"':''}><span>${names[k]}</span><span>${(S.hours[k]||[]).length?S.hours[k].map(x=>x.join(' – ').replace(/:/g,'h')).join(' · '):'Fermé'}</span></li>`).join('')}
  // carte
  const tabs=$('#menu-tabs'),list=$('#menu-list'),cart=[];let cur=0;
  S.menu.forEach((c,i)=>{const b=document.createElement('button');b.className='tab';b.type='button';b.role='tab';b.textContent=c.cat;b.onclick=()=>show(i);tabs.appendChild(b)});
  const ind=document.createElement('span');ind.className='tab-ind';tabs.appendChild(ind);
  function place(){const b=tabs.querySelectorAll('.tab')[cur];if(!b)return;ind.style.width=b.offsetWidth+'px';ind.style.transform=`translateX(${b.offsetLeft}px)`}
  function show(i){cur=i;$$('.tab',tabs).forEach((b,j)=>b.setAttribute('aria-selected',j===i));place();
    const b=tabs.querySelectorAll('.tab')[i];if(tabs.scrollWidth>tabs.clientWidth)tabs.scrollTo({left:b.offsetLeft-24,behavior:RM?'auto':'smooth'});
    const c=S.menu[i];list.innerHTML=(c.note?`<p class="cat-note">${c.note}</p>`:'')+c.items.map((it,k)=>`<article class="dish" style="--d:${k*40}ms"><div><h3>${it.n}</h3>${it.d?`<p>${it.d}</p>`:''}</div><div class="dish-r"><span class="price">${it.p!=null?eur(it.p):'Prix en boutique'}</span><button class="add" type="button" data-i="${i}" data-k="${k}" aria-label="Ajouter ${it.n}">+</button></div></article>`).join('')}
  list.addEventListener('click',e=>{const b=e.target.closest('.add');if(!b)return;const it=S.menu[b.dataset.i].items[b.dataset.k];
    const nm=it.n+(it.d&&/pièce/.test(it.d)?' ('+it.d+')':'');const ex=cart.find(x=>x.n===nm);ex?ex.q++:cart.push({n:nm,p:it.p,q:1});b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');renderCart(true)});
  show(0);addEventListener('resize',place);document.fonts&&document.fonts.ready.then(place);
  // panier
  const bar=$('#cartbar'),drawer=$('#drawer');
  function totals(){let t=0,unk=0,n=0;cart.forEach(x=>{n+=x.q;x.p!=null?t+=x.p*x.q:unk+=x.q});return {t,unk,n}}
  function renderCart(bump){const {t,unk,n}=totals();bar.hidden=n===0;$('#cart-n').textContent=n;$('#cart-t').textContent=eur(t)+(unk?' +':'');
    if(bump&&!RM){bar.classList.remove('bump');void bar.offsetWidth;bar.classList.add('bump')}
    $('#cart-lines').innerHTML=cart.map((x,i)=>`<li><span class="q"><button type="button" data-m="${i}" aria-label="Retirer">−</button>${x.q}<button type="button" data-p="${i}" aria-label="Ajouter">+</button></span><span class="nm">${x.n}</span><span>${x.p!=null?eur(x.p*x.q):'—'}</span></li>`).join('')||'<li class="empty">Votre commande est vide.</li>';
    $('#cart-total').textContent=eur(t)+(unk?' + articles au prix boutique':'')}
  $('#cart-lines').addEventListener('click',e=>{const m=e.target.dataset.m,p=e.target.dataset.p;if(m!=null){cart[m].q--;if(!cart[m].q)cart.splice(m,1)}if(p!=null)cart[p].q++;renderCart();if(!cart.length&&S.menu.length)close()});
  const open=()=>{renderCart();fillSlots();drawer.hidden=false;requestAnimationFrame(()=>drawer.classList.add('on'));document.body.style.overflow='hidden'};
  const close=()=>{drawer.classList.remove('on');document.body.style.overflow='';setTimeout(()=>drawer.hidden=true,RM?0:350)};
  bar.addEventListener('click',open);$$('[data-open-resa]').forEach(b=>b.addEventListener('click',open));$$('[data-close]').forEach(b=>b.addEventListener('click',close));
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!drawer.hidden)close()});
  function fillSlots(){const sel=$('#f-slot');const o=pickupOptions();sel.innerHTML=o.length?o.map(x=>`<option>${x.v}</option>`).join(''):'<option>Dès que possible</option>'}
  renderCart();
  $('#resa-form').addEventListener('submit',async e=>{e.preventDefault();const f=e.target,msg=$('#f-msg');
    if(!f.prenom.value.trim()||!f.tel.value.trim()){msg.textContent='Indiquez votre prénom et votre téléphone.';return}
    if(!cart.length&&!f.note.value.trim()&&S.menu.length){msg.textContent='Ajoutez au moins un plat à votre commande.';return}
    const {t,unk}=totals();
    const order={id:Math.random().toString(36).slice(2,6).toUpperCase(),at:Date.now(),prenom:f.prenom.value.trim(),tel:f.tel.value.trim(),slot:f.slot.value,mode:f.mode.value,pers:f.pers?f.pers.value:'',note:f.note.value.trim(),items:cart.map(x=>({...x})),total:t,unk,status:'nouvelle'};
    const btn=f.querySelector('[type=submit]');btn.disabled=true;btn.textContent='Envoi…';
    try{const L=JSON.parse(localStorage.getItem(S.key)||'[]');L.unshift(order);localStorage.setItem(S.key,JSON.stringify(L.slice(0,50)))}catch(_){}
    let sent=false;for(let i=0;i<3&&!sent;i++){try{const r=await fetch('https://ntfy.sh/'+S.topic,{method:'POST',body:JSON.stringify(order),keepalive:true});sent=r.ok}catch(_){await new Promise(r=>setTimeout(r,800))}}
    $('#resa-step').hidden=true;$('#done-step').hidden=false;$('#done-id').textContent='#'+order.id;$('#done-slot').textContent=order.slot+' · '+order.mode;const ds=$('#done-sent');if(ds){ds.textContent=sent?'Reçue par le restaurant ✓':'Envoi impossible (réseau). Appelez le restaurant.';ds.style.color=sent?'#2fbf5b':'#e0533a'}
    cart.length=0;renderCart();btn.disabled=false;btn.textContent='Confirmer la réservation';f.reset()});
  $('#done-close').addEventListener('click',()=>{close();setTimeout(()=>{$('#resa-step').hidden=false;$('#done-step').hidden=true},400)});
  // reveal
  const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{threshold:.12});$$('.rv').forEach(el=>io.observe(el));
  const nav=$('.nav');const ns=()=>nav&&nav.classList.toggle('solid',scrollY>40);addEventListener('scroll',ns,{passive:true});ns();
}

/* ---------- ESPACE COMMERÇANT ---------- */
if($('#orders')){
  const box=$('#orders'),seen=new Set(),orders=[];let first=true;
  const st=(()=>{try{return JSON.parse(localStorage.getItem(S.key+'-st')||'{}')}catch(_){return {}}})();
  const saveSt=()=>{try{localStorage.setItem(S.key+'-st',JSON.stringify(st))}catch(_){}};
  function ping(){try{const a=new (window.AudioContext||window.webkitAudioContext)();[880,1320].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=f;o.connect(g);g.connect(a.destination);g.gain.setValueAtTime(.0001,a.currentTime+i*.18);g.gain.exponentialRampToValueAtTime(.3,a.currentTime+i*.18+.02);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+i*.18+.25);o.start(a.currentTime+i*.18);o.stop(a.currentTime+i*.18+.3)})}catch(_){}}
  function add(o,live){if(!o||!o.id||seen.has(o.id))return;seen.add(o.id);orders.push(o);orders.sort((a,b)=>b.at-a.at);render(live&&o.id);if(live&&!first){ping();if(navigator.vibrate)navigator.vibrate(200)}}
  const eu=n=>n.toFixed(2).replace('.',',')+' €';
  function summary(){const today=new Date().toDateString();const td=orders.filter(o=>new Date(o.at).toDateString()===today);
    const ok=td.filter(o=>['acceptee','prete'].includes(st[o.id]));let tot=0,unk=0;ok.forEach(o=>{tot+=o.total||0;unk+=o.unk||0});
    const c=k=>td.filter(o=>(st[o.id]||'nouvelle')===k).length;const S=$('#sum');if(!S)return;
    S.innerHTML=`<div class="sum-main"><span>Total du jour</span><b>${eu(tot)}</b><small>${ok.length} commande(s) acceptée(s)${unk?' · + articles au prix boutique':''}</small></div>
    <div class="sum-k"><b>${c('nouvelle')}</b><span>en attente</span></div><div class="sum-k"><b>${c('acceptee')}</b><span>en préparation</span></div><div class="sum-k"><b>${c('prete')}</b><span>prêtes</span></div><div class="sum-k"><b>${c('refusee')}</b><span>refusées</span></div>`}
  function render(fresh){summary();const n=orders.filter(o=>(st[o.id]||'nouvelle')==='nouvelle').length;$('#count').textContent=n;document.title=(n?'('+n+') ':'')+'Espace commerçant · '+S.name;
    box.innerHTML=orders.length?orders.map(o=>{const s=st[o.id]||'nouvelle';return `<article class="order s-${s}${o.id===fresh?' fresh':''}"><header><b>#${o.id}</b><span class="when">${o.slot}</span><span class="badge">${{nouvelle:'Nouvelle',acceptee:'Acceptée',prete:'Prête',refusee:'Refusée'}[s]}</span></header>
      <p class="who">${esc(o.prenom)} · <a href="tel:${esc(o.tel)}">${esc(o.tel)}</a> · ${esc(o.mode)}${o.pers?' · '+esc(o.pers)+' pers.':''}</p>
      ${o.items&&o.items.length?`<ul>${o.items.map(i=>`<li><span>${i.q} × ${esc(i.n)}</span><span>${i.p!=null?(i.p*i.q).toFixed(2).replace('.',',')+' €':''}</span></li>`).join('')}</ul>`:''}
      ${o.note?`<p class="note">« ${esc(o.note)} »</p>`:''}
      ${o.items&&o.items.length?`<p class="tot">Total : ${o.total.toFixed(2).replace('.',',')} €${o.unk?' + prix boutique':''}</p>`:''}
      <footer>${s==='nouvelle'?`<button class="no" data-id="${o.id}" data-s="refusee" type="button">Refuser</button><button data-id="${o.id}" data-s="acceptee" type="button">Accepter</button>`:s==='acceptee'?`<button class="no" data-id="${o.id}" data-s="refusee" type="button">Refuser</button><button class="go" data-id="${o.id}" data-s="prete" type="button">Commande prête</button>`:`<button data-id="${o.id}" data-s="nouvelle" type="button">Annuler</button>`}</footer></article>`}).join(''):'<p class="wait">En attente de réservations… Laissez cette page ouverte : chaque nouvelle réservation apparaît ici en direct, avec un son.</p>'}
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  box.addEventListener('click',e=>{const b=e.target.closest('button[data-id]');if(!b)return;if(b.dataset.s==='refusee'&&!b.dataset.c){b.dataset.c=1;b.textContent='Confirmer le refus';return}st[b.dataset.id]=b.dataset.s;saveSt();render()});
  try{JSON.parse(localStorage.getItem(S.key)||'[]').forEach(o=>add(o,false))}catch(_){}
  fetch('https://ntfy.sh/'+S.topic+'/json?poll=1&since=24h').then(r=>r.text()).then(t=>{t.split('\n').forEach(l=>{try{const m=JSON.parse(l);if(m.event==='message')add(JSON.parse(m.message),false)}catch(_){}});render()}).catch(()=>{}).finally(()=>{first=false});
  let es;function connect(){try{es=new EventSource('https://ntfy.sh/'+S.topic+'/sse');es.onmessage=e=>{try{const m=JSON.parse(e.data);if(m.event==='message')add(JSON.parse(m.message),true)}catch(_){}};es.onopen=()=>{$('#live').classList.add('ok');$('#live-t').textContent='En direct'};es.onerror=()=>{$('#live').classList.remove('ok');$('#live-t').textContent='Reconnexion…'}}catch(_){}}
  connect();let lastT=Math.floor(Date.now()/1000)-86400;
  async function poll(){try{const r=await fetch('https://ntfy.sh/'+S.topic+'/json?poll=1&since='+lastT,{cache:'no-store'});const t=await r.text();$('#live').classList.add('ok');$('#live-t').textContent='En direct';t.split('\n').forEach(l=>{try{const m=JSON.parse(l);if(m.event==='message'){lastT=Math.max(lastT,m.time);add(JSON.parse(m.message),!first)}}catch(_){}})}catch(_){$('#live').classList.remove('ok');$('#live-t').textContent='Pas de connexion internet'}}
  setInterval(poll,4000);addEventListener('storage',e=>{if(e.key===S.key){try{JSON.parse(e.newValue||'[]').forEach(o=>add(o,true))}catch(_){}}});
  $('#sound').addEventListener('click',()=>{ping();$('#sound').textContent='Son activé ✓'});
  render();
}
})();
