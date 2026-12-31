// SPDX-License-Identifier: GPL-3.0-or-later
import {init} from './physics.js'
import {tracks,makeTrack,grid,simulate,colors,recover} from './race.js'
import {createRenderer} from './render.js'
import {signs,loadSigns} from './island.js'
const $=id=>document.getElementById(id)
const glyphs={
 flag:'<path fill="currentColor" stroke="none" d="M2 2h2v20H2zM5 2h18v13H5z"/><path stroke="none" fill="#ffcd33" d="M5 2h4.5v4H5zM14 2h4.5v4H14zM9.5 6H14v4.5H9.5zM18.5 6H23v4.5h-4.5zM5 10.5h4.5V15H5zM14 10.5h4.5V15H14z"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
 full:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
 exit:'<path d="M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4"/>',
 settings:'<circle cx="12" cy="12" r="3.3"/><path d="M10 2h4l.7 2.1 1.9.8 2-.9 2.8 2.9-1 2 .8 2 1.3.5v3.1l-2 .6-.9 1.8 1 1.8-2.7 2.5-2-.9-1.8.7-.4 1.1h-3.5l-.7-1.9-1.8-.8-2 .9-2.7-2.8 1-2-.9-2L1.7 13V10l2-.7.8-1.9-.9-1.8L6.3 3l2 .9 1.2-.5Z" transform="translate(.7 .7) scale(.94)"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',check:'<path d="m5 12 4 4 10-10" stroke-width="3"/>',
 recover:'<path d="M3 11a9 9 0 1 1 3 8M3 4v7h7"/>',
 pause:'<path stroke-width="5" d="M8 5v14m8-14v14"/>',
 laps:'<path d="M4 22V3q4-2 8 0t9 0v11q-4 2-9 0t-8 0"/>',
 drivers:'<path d="M3 19v-5a9 9 0 1 1 18 0v5l-4 2H7zM4 10h16l-3 6H7Z"/>',
 left:'<path stroke-width="3.5" d="M15 5 8 12l7 7"/>',right:'<path stroke-width="3.5" d="m9 5 7 7-7 7"/>',
 gas:'<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M10 6v12m4-12v12"/>',
 brake:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="m6 10 1-1m4 1 1-1m4 1 1-1M6 15l1-1m4 1 1-1m4 1 1-1"/>'
}
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+glyphs[name]+'</svg>';
document.querySelectorAll('[data-icon]').forEach(e=>e.innerHTML=icon(e.dataset.icon))
const prefs={id:12,sound:true,laps:3,assist:true,auto:false,chase:true,solo:false,times:{},level:1};
try{Object.assign(prefs,JSON.parse(localStorage.getItem('dust-track-1')))}catch{}
function save(){try{localStorage.setItem('dust-track-1',JSON.stringify(prefs))}catch{}}
const clock=v=>Math.floor(v/60)+':'+(Math.floor(v)%60+'').padStart(2,'0')+'.'+(Math.floor(v*100)%100+'').padStart(2,'0')
const circuits=tracks.map((_,i)=>makeTrack(i))
let mode='home',view='',t,cars,race,timer,engine,renderer,gpuName='Détection en cours',last=0,acc=0,loading=false;
let pointers=new Map(),keys=new Set(),back,toast;
const note=msg=>{clearTimeout(toast);$('notice').textContent=msg;$('notice').hidden=false;toast=setTimeout(()=>$('notice').hidden=true,3200)}
function clear(){pointers.clear();keys.clear();visualKeys()}
// Display order is independent from the IDs used for saved times.
const order=[12,0,1,2,3,4,5,6,7,8,9,10,11];
const slug=c=>c.name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,'-');
const requested=new URL(location.href).searchParams.get('circuit');
const direct=circuits.find(c=>slug(c)===requested);
if(direct)prefs.id=direct.id;
if(!order.includes(prefs.id))prefs.id=12;
let first=order.indexOf(prefs.id);
const item=i=>order[((i%order.length)+order.length)%order.length];
function pick(id,move=true){
 prefs.id=id;
 if(move)first=order.indexOf(id);
 const address=new URL(location.href);address.searchParams.set('circuit',slug(circuits[id]));
 try{history.replaceState(null,'',address)}catch{}
 save();menu();ping(480,.075)
}
function card(i){
 const c=circuits[i],path=c.pts.filter((_,j)=>j%3===0).map(p=>Math.round(p.x)+','+Math.round(p.y)).join(' ');
 const kind=c.moke?'isle':i>=3?'extra':'classic';
 const sub=c.moke?'Moke · Sable':c.grade;
 const style='--x:'+(i%3)*50+'%;--y:'+(i<3?i:Math.floor((i-3)/3))*50+'%';
 return '<button class="track '+kind+'" style="'+style+'" data-track="'+i+'" aria-pressed="'+(i===prefs.id)+'"><svg viewBox="'+(c.moke?'240 70 1970 1330':'150 120 2500 1660')+'" aria-hidden="true"><polygon points="'+path+'" fill="none" stroke="currentColor" stroke-width="86" stroke-linejoin="round"/></svg><div><strong>'+c.name+'</strong><small>'+sub+'</small></div><span class="check">'+icon('check')+'</span></button>'
}
function menu(){
 $('home').classList.toggle('tropical',!!circuits[prefs.id].moke)
 if(circuits[prefs.id].moke)loadSigns()
 $('sound').innerHTML=icon(prefs.sound?'sound':'mute');$('sound').setAttribute('aria-pressed',prefs.sound)
 $('lapsText').textContent=prefs.laps===1?'1 tour':prefs.laps+' tours';$('carsText').textContent=prefs.solo?'Solo':'6 pilotes';
 $('tracks').innerHTML=[0,1,2].map(k=>card(item(first+k))).join('');
 $('start').setAttribute('aria-label','Départ · '+circuits[prefs.id].name)
}
function catalogue(){
 dialog('tracks','Choix du circuit','<div id="catalogue">'+order.map(card).join('')+'</div>',hide);
 $('catalogue').onclick=e=>{
  const el=e.target.closest('[data-track]');if(!el)return;
  hide();pick(+el.dataset.track)
 }
}
$('browse').onclick=catalogue;
function advance(d){first+=d;pick(item(first),false)}
$('prevTrack').onclick=()=>advance(-3);
$('nextTrack').onclick=()=>advance(3);
let startTouch=null,suppressUntil=0;
$('tracks').onpointerdown=e=>{startTouch=[e.clientX,e.clientY,e.pointerId]};
window.addEventListener('pointerup',e=>{
 if(!startTouch||startTouch[2]!==e.pointerId)return;
 const dx=e.clientX-startTouch[0],dy=e.clientY-startTouch[1];startTouch=null;
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){
  suppressUntil=performance.now()+280;advance(dx<0?3:-3)
 }
});
$('tracks').onpointercancel=()=>startTouch=null;
$('tracks').onclick=e=>{
 if(performance.now()<suppressUntil)return;
 const el=e.target.closest('[data-track]');if(el)pick(+el.dataset.track,false)
}
menu()
const ready=Promise.all([init(),createRenderer($('viewport'),n=>gpuName=n)]).then(([,r])=>renderer=r).catch(e=>{console.error(e);return false});
function enable(){
 if(!prefs.sound)return;
 try{
  if(!engine){
   const ac=new (window.AudioContext||window.webkitAudioContext)(),master=ac.createGain(),osc=ac.createOscillator(),low=ac.createBiquadFilter();
   osc.type='sawtooth';osc.frequency.value=48;low.frequency.value=320;master.gain.value=0;osc.connect(low).connect(master).connect(ac.destination);osc.start();
   engine={ac,master,osc,low}
  }
  if(engine.ac.state!=='running')engine.ac.resume()
 }catch{}
}
function ping(freq,d=.14,type='sine'){
 if(!prefs.sound)return;enable();if(!engine)return;const a=engine.ac,o=a.createOscillator(),g=a.createGain();
 o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.085,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+d);
 o.connect(g).connect(a.destination);o.start();o.stop(a.currentTime+d)
}
function audio(v=0,gas=0){
 if(!engine)return;const {ac,osc,master,low}=engine,now=ac.currentTime;
 const rate=Math.abs(v),gear=Math.floor(rate/104);
 osc.frequency.setTargetAtTime(45+rate*.6-gear*38+gas*12,now,.07);
 low.frequency.setTargetAtTime(180+rate*1.18,now,.07);
 master.gain.setTargetAtTime(mode==='racing'&&prefs.sound?.038+gas*.018:0,now,.045)
}
$('sound').onclick=()=>{prefs.sound=!prefs.sound;save();menu();ping(550)}
const fs=$('fullscreen'),root=document.documentElement;
if(!root.requestFullscreen&&!root.webkitRequestFullscreen)fs.hidden=true;
fs.onclick=async()=>{try{if(document.fullscreenElement||document.webkitFullscreenElement)await(document.exitFullscreen||document.webkitExitFullscreen).call(document);else await(root.requestFullscreen||root.webkitRequestFullscreen).call(root)}catch{note('Pour le plein écran, ajoutez le jeu à l’écran d’accueil de Safari.')}}
function screenIcon(){let on=!!(document.fullscreenElement||document.webkitFullscreenElement);fs.innerHTML=icon(on?'exit':'full');fs.setAttribute('aria-label',on?'Quitter le plein écran':'Plein écran')}
document.addEventListener('fullscreenchange',screenIcon);document.addEventListener('webkitfullscreenchange',screenIcon)
function dialog(name,title,html,cb){
 $('panel').classList.toggle('signView',name==='sign')
 view=name;back=cb;$('panel').classList.toggle('large',name==='tracks');$('cover').hidden=false;$('panelTitle').textContent=title;$('content').innerHTML=html;$('panel').scrollTop=0;$('close').onclick=cb;clear()
}
function hide(){view='';$('cover').hidden=true;clear()}
const action=(id,label,primary=false)=>'<button id="'+id+'" class="'+(primary?'primary':'secondary')+'">'+label+'</button>';
function settings(){
 const flag=(key,title)=>'<label>'+title+'<input id="p'+key+'" type="checkbox" '+(prefs[key]?'checked':'')+'></label>';
 const choice=(k,title,a)=>'<label>'+title+'<select id="p'+k+'">'+a.map(([value,txt])=>'<option value="'+value+'" '+(prefs[k]==value?'selected':'')+'>'+txt+'</option>').join('')+'</select></label>';
 const paused=mode==='paused';
 let body=paused?'':choice('laps','Nombre de tours',[[1,'1'],[3,'3'],[5,'5'],[10,'10']])+choice('level','Adversaires',[[.87,'Débutants'],[1,'Standard'],[1.13,'Experts']])+flag('solo','Contre-la-montre en solo');
 body+=flag('chase','Caméra orientée vers la route')+flag('auto','Accélération automatique')+flag('assist','Aide à la direction')+flag('sound','Son')+action('help','Commandes et crédits')+action('done','Valider',true)+'<div class="meta">Rendu <span>'+gpuName+'</span></div>';
 const exit=()=>{menu();paused?pauseMenu():hide()};
 dialog('prefs','Réglages',body,exit)
 $('content').querySelectorAll('input,select').forEach(el=>el.onchange=()=>{prefs[el.id.slice(1)]=el.type==='checkbox'?el.checked:+el.value;save();menu();if(prefs.sound)enable()})
 $('done').onclick=exit;$('help').onclick=help
}
$('settings').onclick=$('format').onclick=settings;
function help(){
 dialog('help','Pilotage',
 '<p>Sur Anegada, les six pilotes courent en Moke sur le sable. Sur les douze autres circuits, ils conduisent des GT. Dirigez la voiture rouge du pouce gauche. Glissez d’un bouton à l’autre pour changer de direction. À droite, la pédale jaune accélère. Maintenez le frein rouge à l’arrêt pour reculer.</p><p>La flèche circulaire replace la voiture sur la piste. Tournez l’iPad en paysage pour mieux voir les virages.</p><p>Au clavier, utilisez les flèches ou WASD. R replace la voiture, P ou Échap met la course en pause.</p><p>Meilleurs tours sur cet appareil</p>'+circuits.map(c=>'<div class="row">'+c.name+'<span>'+(prefs.times[c.id]?clock(prefs.times[c.id]):'—')+'</span></div>').join('')+
 '<p>Adaptation Web du code de <a href="https://github.com/juzzlin/DustRacing2D/tree/d36b50638685e871c688d421569ccc5384c239a6" target="_blank" rel="noopener">Dust Racing 2D</a> de Jussi Lind. Boîte de vitesses en C++, calculs de conduite et pilotage adaptés. Circuits et visuels propres à cette édition.</p><p><a href="source.zip" download>Code source</a> · <a href="COPYING.txt" target="_blank">GPL v3 ou ultérieure</a></p>'+action('prev','Retour',true),settings)
 $('prev').onclick=settings
}
function home(){mode='home';hide();audio();menu();$('home').hidden=false;$('play').hidden=true;$('viewport').hidden=true}
async function start(){
 if(loading)return;loading=true;enable();ping(440,.09);
 $('start').querySelector('strong').textContent='CHARGEMENT';
 try{
  const r=await ready;if(!r)throw Error('Module indisponible');
  await new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res)));
  const circuit=circuits[prefs.id],images=circuit.moke?await loadSigns():[];
  t=circuit;cars=grid(t);if(prefs.solo)cars=[cars[0]];
  race={time:0,laps:prefs.laps,level:prefs.level};timer=3.08;acc=0;
  renderer.load(t,images);hide();$('home').hidden=true;$('play').hidden=false;$('viewport').hidden=false;
  mode='count';last=performance.now();hud();renderer.draw(t,cars,0,0,prefs.chase);$('tag').style.top=prefs.chase?'51%':'37%';
 }catch(e){home();console.error(e);note('Chargement impossible. Rechargez le jeu pour réessayer.')}
 finally{loading=false;$('start').querySelector('strong').textContent='DÉPART'}
}
$('start').onclick=start
let pausedMode;
function pause(){if(mode!=='racing'&&mode!=='count')return;pausedMode=mode;mode='paused';audio();pauseMenu()}
function resume(){mode=pausedMode;last=performance.now();hide();enable()}
function signPreview(index){
 const {name,file}=signs[index];
 const restore=()=>{pauseMenu();$('sign'+index).focus({preventScroll:true})};
 dialog('sign',name,'<div class="signArt"><img src="'+file+'" alt="'+name+'"></div>',restore)
 $('close').focus({preventScroll:true})
}
function pauseMenu(){
 const gallery=t.moke?'<div class="signStrip">'+signs.map(({name,file},i)=>
  '<button class="signArt" id="sign'+i+'" aria-label="Agrandir le panneau '+name+'"><img src="'+file+'" alt=""><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/></svg></button>'
 ).join('')+'</div>':'';
 dialog('pause','Pause · '+t.name,gallery+action('resume','Reprendre',true)+action('again','Recommencer')+action('prefs','Réglages')+action('leave','Choix du circuit'),resume)
 if(t.moke)signs.forEach((_,i)=>$('sign'+i).onclick=()=>signPreview(i))
 $('resume').onclick=resume;$('again').onclick=start;$('prefs').onclick=settings;$('leave').onclick=home
}
$('pause').onclick=pause;
function rescue(){if(mode==='racing'){recover(t,cars[0]);ping(335,.1);clear()}}
$('rescue').onclick=rescue;
function finish(){
 mode='finished';audio();ping(704,.38);setTimeout(()=>ping(940,.6),125)
 let me=cars[0],record=!prefs.times[t.id]||me.best<prefs.times[t.id];
 if(record){prefs.times[t.id]=me.best;save()}
 let title=prefs.solo?'Arrivée':me.rank===1?'Victoire':me.rank+'ᵉ place';
 dialog('results',title,'<p>'+t.name+' · '+clock(me.time)+'</p><div class="row">'+(record?'Nouveau record du tour':'Meilleur tour')+'<span class="active">'+clock(me.best)+'</span></div>'+
 (prefs.solo?'':[...cars].sort((a,b)=>a.rank-b.rank).map(c=>'<div class="row '+(!c.i?'active':'')+'"><span>'+c.rank+' · '+c.driver+'</span>'+(c.time?clock(c.time):'En piste')+'</div>').join(''))+action('next','Circuit suivant',true)+action('again','Rejouer')+action('leave','Choix du circuit'),home)
 $('next').onclick=()=>{pick(item(order.indexOf(t.id)+1));start()};$('again').onclick=start;$('leave').onclick=home
}
const drives=[...document.querySelectorAll('[data-drive]')],bindings={ArrowUp:'gas',ArrowDown:'brake',ArrowRight:'right',ArrowLeft:'left',KeyW:'gas',KeyS:'brake',KeyA:'left',KeyD:'right',Space:'brake'};
function read(v){return keys.has(v)||[...pointers.values()].some(p=>p.key===v)}
function visualKeys(){for(let e of drives)e.classList.toggle('on',read(e.dataset.drive))}
for(let b of drives){
 b.onpointerdown=e=>{
  e.preventDefault();b.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId,{key:b.dataset.drive,side:b.parentElement});visualKeys()
 };
 b.onpointermove=e=>{
  const a=pointers.get(e.pointerId);if(!a)return;
  const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-drive]');
  if(hit&&hit.parentElement===a.side)a.key=hit.dataset.drive;
  else{const r=a.side.getBoundingClientRect();if(e.clientX<r.left-32||e.clientX>r.right+32||e.clientY<r.top-36||e.clientY>r.bottom+44)a.key=null}
  visualKeys()
 };
 b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>{pointers.delete(e.pointerId);visualKeys()}
}
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'||e.code==='KeyP'){if(!e.repeat)view?back():pause();return}
 if(view)return;
 if(mode==='home'){if(e.code==='ArrowLeft'||e.code==='ArrowRight'){pick(item(order.indexOf(prefs.id)+(e.code==='ArrowRight'?1:-1)));return}if(e.code==='Enter'&&!e.target.closest('button'))start();return}
 if(e.code==='KeyR'&&!e.repeat)rescue();
 if(bindings[e.code]){keys.add(bindings[e.code]);e.preventDefault();visualKeys()}
})
window.addEventListener('keyup',e=>{keys.delete(bindings[e.code]);visualKeys()})
window.addEventListener('blur',()=>{clear();pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();clear()}})
document.addEventListener('contextmenu',e=>e.preventDefault());
function hud(){
 const me=cars[0],num=me.rank;
 const caption=$('locationName');caption.hidden=!t.moke;
 if(t.moke){
  const d=Math.max(0,me.s)%t.length;
  let name='Setting Point';
  for(let p of t.landmarks)if(p.s<=d)name=p.name;
  const place=mode==='count'?'Anegada · Îles Vierges britanniques':name;
  if(caption.textContent!==place)caption.textContent=place;
 }
 $('pos').textContent=prefs.solo?'1/1':num+'/6';$('lap').textContent=Math.min(me.lap+1,race.laps)+'/'+race.laps;
 $('time').textContent=clock(race.time);$('speed').firstChild.textContent=(me.gear===-1?'R ':'')+Math.round(Math.abs(me.speed)*.442)
 $('tag').hidden=mode!=='count';
 const count=$('count');count.className='';count.textContent=mode==='count'?Math.min(3,Math.ceil(timer)):race.time<.65?'PARTEZ !':'';
 if(mode==='racing'&&race.time>.7&&me.wrong){count.textContent='Sens inverse';count.className='warn'}
 const g=$('map').getContext('2d');g.clearRect(0,0,360,220);g.lineJoin='round';g.beginPath();
 const sx=t.moke?.174:.14,ox=t.moke?-32:-15,oy=t.moke?-10:-23;
 for(let p of t.pts)g.lineTo(p.x*sx+ox,p.y*sx+oy);g.closePath();g.lineWidth=9;g.strokeStyle='#e9ecf3ad';g.stroke();
 for(let c of [...cars].reverse()){
  g.fillStyle=colors[c.i];g.beginPath();g.arc(c.x*sx+ox,c.y*sx+oy,c.i?7:11,0,Math.PI*2);g.fill();g.lineWidth=c.i?2:4;g.strokeStyle=c.i?'#0a1824':'white';g.stroke()
 }
}
function loop(now){
 requestAnimationFrame(loop);
 if(mode!=='count'&&mode!=='racing')return;
 const dt=Math.min(.1,(now-last)*.001);last=now;
 if(mode==='count'){
  let k=Math.ceil(timer);timer-=dt;
  if(Math.ceil(timer)<k)ping(timer>0?440:880,timer>0?.13:.45);
  if(timer<=0){mode='racing';acc=0}
 }else{
  const brake=+read('brake'),gas=+(!!(prefs.auto||read('gas'))&&!brake);
  let input={steer:Number(read('right'))-Number(read('left')),brake,gas,assist:prefs.assist};
  acc+=dt;
  while(acc>=1/60){simulate(t,cars,race,input);acc-=1/60;if(cars[0].time){finish();break}}
  if(race.hit){ping(85,.13,'triangle');race.hit=0}
  audio(cars[0].speed,gas)
 }
 renderer.draw(t,cars,race.time,dt,prefs.chase);hud()
}
requestAnimationFrame(loop)
