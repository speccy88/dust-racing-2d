// SPDX-License-Identifier: GPL-3.0-or-later
// British Virgin Islands. Decorative geometry follows the supplied map, with room for gameplay.
import {prop} from './scenery.js'
const project=([x,y])=>[60+(x-100)*2.01,300+(y-200)*2.76]
// On sand only slot 13 is used for dust. Slots 12 and 15 hold scenery.
export const signs=[
 {name:'Anegada',file:'anegada-letters.webp',slot:12,width:142},
 {name:'Cow Wreck Beach',file:'cow-wreck-beach.webp',slot:15,width:134}
]
export function signSites(t){
 if(!t.moke)return [];
 const bay=t.landmarks.find(p=>p.name==='Cow Wreck Bay');
 return [t.at(-145,160),t.at(bay.s+36,-157)].map((point,i)=>({...point,...signs[i]}))
}
let pending;
export function loadSigns(){
 return pending??=Promise.all(signs.map(({file})=>new Promise(resolve=>{
  const img=new Image();
  img.onload=()=>resolve(img);
  img.onerror=()=>resolve(null);
  img.src=file
 })))
}
export function drawSignTiles(g,images){
 signs.forEach(({slot},index)=>{
  const img=images[index];
  // Occupy a full tile with a transparent gutter. Projection restores 3:1.
  g.save();g.translate(slot%4*256,Math.floor(slot/4)*128);
  g.clearRect(0,0,256,128);
  if(img){
   g.imageSmoothingQuality='high';
   g.fillStyle='rgba(66,38,13,.34)';
   g.beginPath();g.ellipse(130,113,119,10,0,0,Math.PI*2);g.fill();
   g.shadowColor='rgba(39,27,22,.55)';g.shadowBlur=4;g.shadowOffsetX=2;g.shadowOffsetY=4;
   g.drawImage(img,4,2,248,120)
  }
  g.restore()
 })
}
export function island(t,g,road,rnd,stroke,fill,local){
 const W=2800,H=1960,w=t.width;
 function shape(nodes,c,outline,sz=0){
  const p=new Path2D(),xy=nodes.map(project);
  for(let j=0;j<xy.length;j++){
   const [x,y]=xy[j],[u,v]=xy[(j+1)%xy.length],[a,b]=xy[(j+xy.length-1)%xy.length];
   if(!j)p.moveTo((a+x)/2,(b+y)/2);
   p.quadraticCurveTo(x,y,(x+u)/2,(y+v)/2)
  }
  p.closePath();if(sz)stroke(p,outline,sz);g.fillStyle=c;g.fill(p);return p
 }
 function blob(x,y,r,c,ry=r){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,r,ry,0,0,Math.PI*2);g.fill()
 }
 const sea=g.createLinearGradient(0,0,550,H);sea.addColorStop(0,'#09798b');sea.addColorStop(.5,'#16b9c1');sea.addColorStop(1,'#00778b');fill(sea,0,0,W,H);
 const coast=[[145,271],[212,229],[286,258],[372,224],[430,212],[574,264],[645,253],[685,274],[770,218],[919,210],[1040,246],[1112,323],[1199,343],[1267,467],[1330,539],[1408,707],[1365,758],[1266,678],[1137,601],[1042,562],[982,490],[855,488],[719,502],[632,464],[547,450],[485,437],[450,472],[415,412],[308,455],[280,402],[249,365],[166,336]];
 for(let [sz,c] of [[227,'#1ac5c1'],[156,'#3cd5c9'],[100,'#71e7d6'],[69,'#c4f6df'],[54,'#fff7d8']]){
  shape(coast,c,c,sz);stroke(road,c,2*w+sz+116)
 }
 for(let j=0;j<37000;j++)fill(rnd()>.3?'#eeffff46':'#02607929',rnd()*W,rnd()*H,1+rnd()*11,rnd()*1.9);
 const grass='#849c45';
 const land=shape(coast,grass,'#f6dda0',40);
 stroke(road,'#f2e2b1',2*w+148);stroke(road,grass,2*w+110);
 const ponds=[[[307,371],[373,315],[431,292],[515,327],[490,392],[405,390],[347,392]],[[576,376],[641,309],[754,331],[807,387],[728,447],[657,427],[598,416]],[[1134,567],[1205,584],[1266,645],[1243,666],[1201,626]],[[1303,603],[1322,615],[1360,662],[1310,643],[1291,685]]];
 const lagoons=ponds.map(ns=>shape(ns,'#64a8a4','#b2bd6d',13));
 for(let j=0;j<2200;j++){
  let x=rnd()*W,y=rnd()*H;
  if(lagoons.some(p=>g.isPointInPath(p,x,y)))fill('#f4ffe74d',x,y,14,1.4);
 }
 function foliage(x,y,r){
  blob(x+4,y+6,r*1.08,'#2531186a');
  const palette=[['#476324','#607b2d','#92a83c','#bdc65a'],['#334f25','#51722b','#729337','#9abc49'],['#415820','#6b8227','#99a541','#b4c854']][rnd()*3|0];
  for(let j=0;j<11;j++){
   let a=rnd()*6.28,d=Math.sqrt(rnd())*r*.85;
   const u=x+Math.cos(a)*d,v=y+Math.sin(a)*d,R=r*(.26+rnd()*.22);
   blob(u,v,R,palette[0]);blob(u-1,v-2,R*.89,palette[1]);blob(u-2,v-3,R*.62,palette[2]);blob(u-3,v-4,R*.31,palette[3])
  }
 }
 // Cache shrubs as small textures to limit work during track changes on tablets.
 const shrubs=[];
 const screen=g;
 for(let i=0;i<16;i++){
  const img=document.createElement('canvas');img.width=img.height=94;
  g=img.getContext('2d');foliage(45,45,27);shrubs.push(img)
 }
 g=screen;
 function scrub(x,y,r){
  const sz=r*3.5;g.drawImage(shrubs[Math.floor(rnd()*16)],x-sz/2,y-sz/2,sz,sz)
 }
 for(let j=0;j<5100;j++){
  const x=rnd()*W,y=rnd()*H;
  if(!g.isPointInPath(land,x,y)||lagoons.some(p=>g.isPointInPath(p,x,y)))continue;
  scrub(x,y,5+rnd()*23)
 }
 const geo=(x,y,a,f)=>{const [u,v]=project([x,y]);local({x:u,y:v,a},f)}
 // Runway beside the east end of Red Pond.
 geo(885,290,-.26,()=>{
  fill('#c1b988',-131,-28,262,56);fill('#5d6862',-128,-22,256,44);
  for(let i=-116;i<114;i+=30)fill('#f4ecd4',i,-1,15,2);
  for(let s of [-1,1])for(let j=-4;j<=4;j++)fill('#fff',s*113-9,j*4,18,2)
 });
 for(let [x,y] of [[407,356],[679,379],[703,360],[1308,634]]){
  for(let j=0;j<4;j++)geo(x+rnd()*26,y+rnd()*17,rnd()*.94-.47,()=>drawFlamingo(g))
 }
 for(let [x,y] of [[415,515],[481,534],[530,510],[316,526],[1180,735],[544,193],[1038,195]])geo(x,y,.1+rnd()*2,()=>newProp(g,'yacht',rnd));
 // Settlement and beach houses, with corrugated roofs.
 for(let i=0;i<35;i++)geo(1075+rnd()*103,383+rnd()*133,rnd()*.4,()=>{
   fill('#29391866',-18,-10,50,31);fill('#f1e4c2',-24,-17,49,34);
   fill(['#54bace','#e56851','#f3f0df','#299a91'][i%4],-23,-16,47,32);
   fill('#19295047',-23,0,47,15);for(let k=-20;k<23;k+=5)fill('#fff3',k,-15,1,31)
 });
 for(let s=0;s<t.length;s+=10){
  let side=rnd()>.5?1:-1,p=t.at(s,(w+61+rnd()*30)*side);
  if(rnd()<.09)local(p,()=>prop(g,'palm',rnd));else scrub(p.x,p.y,6+rnd()*12)
 }
 for(let s=15;s<t.length;s+=26){
  for(let dir of [-1,1]){
    const p=t.at(s,dir*(w+38+rnd()*12));scrub(p.x,p.y,8+rnd()*14)
  }
 }
 // Clear a sandy verge under each sign before drawing the road. Use a
 // separate seed to leave the surface and other island decorations intact.
 for(const {x,y,a,width} of signSites(t)){
  local({x,y,a},()=>{
   let seed=344;
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   const r=width*.55;
   blob(0,0,r+6,'#7d773a99',r+5);blob(0,0,r,'#d7bc80');
   for(let j=0;j<28;j++){
    const angle=j*Math.PI/14,px=Math.cos(angle)*r,py=Math.sin(angle)*r;
    blob(px*.82,py*.82,12+random()*9,'#f4deaa')
   }
   blob(0,0,r*.89,'#f4deaa');
   for(let j=0;j<180;j++){
    const angle=random()*Math.PI*2,d=Math.sqrt(random())*r*.94;
    blob(Math.cos(angle)*d,Math.sin(angle)*d,random()*1.8+.2,j%2?'#b3875152':'#fff8dcaa',.75)
   }
   for(const side of [-1,1])local({x:side*(r+5),y:-8,a:side*.7},()=>{
    g.scale(.72,.72);newProp(g,'palm',random)
   })
  })
 }
 // A sand lane throughout, with occasional patches of compacted gravel.
 stroke(road,'#bbae77',2*w+84);stroke(road,'#d5bf8b',2*w+74);stroke(road,'#ead3a2',2*w+42);stroke(road,'#f1dfba',2*w);
 for(let i=0;i<9500;i++){
  let d=(rnd()-.5)*2*(w+39),p=t.at(rnd()*t.length,d);
  fill(rnd()<.6?'#9370402c':'#fffdf077',p.x,p.y,1+rnd()*3.2,.55+rnd()*1.9)
 }
 for(let d of [-53,-34,-26,-12,9,31,51]){
  let p=new Path2D();for(let s=0;s<t.length;s+=11){const q=t.at(s,d+Math.sin(s*.018)*2);p.lineTo(q.x,q.y)}
  stroke(p,'#a5855a30',3.6,[55,3,21,4]);stroke(p,'#ab8c633f',1.2,[13,4])
 }
 for(let i=0;i<t.landmarks.length;i++){
  let s=t.landmarks[i].s;
  local(t.at(s,w+53),()=>{newProp(g,i%3===0?'stall':'parasol',rnd)});
  for(let side of [-1,1])local(t.at(s,side*(w+7)),()=>{
   fill('#44352161',1,0,6,17);fill('#fff',-2,-3,4,18);fill('#ea5023',-3,-4,6,8)
  })
 }
 for(let i=0;i<6;i++)local(t.at(-55-i*49,(i%2?1:-1)*26),()=>{
   for(const d of [-15,15])fill('#f9f4e4bb',-18,d,41,2);
   fill('#f9f4e4',21,-15,2,32)
 })
 local(t.at(0),()=>{
  for(let j=0;j<3;j++)for(let k=-8;k<8;k++)fill((j+k)%2?'#151b21':'#fff9e5',j*8-12,k*w/8,8,w/8+.5)
 });
}

export function newProp(c,type,rand=Math.random){
const s='#10223155',w='#fffdea',r=(f,...a)=>{c.fillStyle=f;c.fillRect(...a)},o=(f,x,y,z)=>{c.fillStyle=f;c.beginPath();c.arc(x,y,z,0,6.284);c.fill()},p=(f,...a)=>{c.fillStyle=f;c.beginPath();for(let i=0;i<a.length;i+=2)c.lineTo(a[i],a[i+1]);c.closePath();c.fill()};
c.save();o(s,7,9,20);switch(type){
case 'palm':for(let i=0;i<10;i++){c.rotate(.63);p('#234e1f',0,0,17,-5,36,5,14,3);p(i%2?'#95b739':'#619d32',0,0,20,-5,36,5);p('#c6db61',0,0,22,-3,8,0);for(let j=0;j<3;j++)p('#224b299c',8+j*4,-4,11+j*4,0,10+j*4,-3)}o('#d4aa2c',0,0,3);break;
case 'maple':for(let i=0;i<40;i++){let d=21*Math.sqrt((40-i)/40),x=d*Math.cos(i*2.4),y=d*Math.sin(i*2.4);o('#99232b',x,y,7);o(rand()<.5?'#ef5017':'#ff821b',x-1,y-2,6);o('#ffd134',x-3,y-4,2)}break;
case 'pine':case 'snowpine':for(let l=29;l>4;l-=7){for(let j=0;j<10;j++){c.rotate(.628);p('#185060',0,0,l*.62,-6,l,0,l*.64,5);p(type==='pine'?j<5?'#2e763f':'#649744':j<5?'#b9dbf1':w,1,0,l*.58,-5,l-2,0,l*.58,2)}c.rotate(.32)}break;
case 'basalt':case 'ice':{let ice=type==='ice';for(let i=0;i<6;i++){c.rotate(1.2);p(ice?'#418ba9':'#212232',-9,0,5,-24,17,-9,9,5);p(ice?'#98def7':'#595760',-9,0,5,-24,7,-7);p(ice?w:'#787789',-8,0,5,-24,0,-8)}if(!ice)p('#ff7920',-18,-15,0,0,6,-7,19,12,5,-3,0,4);break}
case 'parasol':for(let x of [-16,16]){r(w,x-6,-6,12,31);r('#4bb9cc',x-3,-4,6,27);r(w,x-4,2,8,3)}c.translate(0,-11);for(let i=0;i<12;i++){c.rotate(.5236);p(i%2?w:'#e63929',0,0,18,-5,18,5)}o('#ffda61',0,0,3);break;
case 'stall':for(let x of [-15,15]){r('#633527',x-13,-22,26,49);for(let i=-20;i<20;i+=5)r(i%10?w:x<0?'#ed4227':'#30bcaa',x-13,i,26,5);r(s,x,-20,13,40);for(let j=-9;j<=9;j+=5)o('#ffbf2a',x+j,23,2)}break;
case 'vine':for(let y of [-12,12]){r('#79562b',-29,y-2,58,4);for(let x=-23;x<24;x+=5){o('#224029',x,y,6);o('#75a239',x-1,y-2,5);o('#61304a',x,y+2,2)}}break;
case 'windmill':for(let i=0;i<3;i++){c.rotate(2.094);p(w,0,-2,9,-4,34,-1,34,1,8,3);r('#e54730',26,-2,4,3)}o('#778f9a',0,0,6);o(w,-1,-1,4);break;
case 'yacht':p(w,0,-33,11,-12,11,28,-11,28,-11,-12);r('#b78651',-8,10,16,16);r('#154467',-8,-11,16,20);r('#ecf8fa',-6,-6,12,18);r('#6494ba',-3,-4,6,6);r(w,-7,19,14,5);break;
}c.restore()}
export function drawMoke(g,color,number,braking=false){
 g.save(); const b=(c,x,y,w,h,r=0)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,r);g.fill()},f=(...a)=>{let k=g.createLinearGradient(0,-9,0,9);a.forEach((v,i)=>k.addColorStop(i/(a.length-1),v));return k},ink='#0d1722',chrome=f('#7592ab','#fff','#628191','#d9ecf0','#566878'),shine=f('#fff8d675','#ffffff2b','#fff9f000','#5c000632','#2d111761');
 b('#30211c2b',-19,-9,45,23,4);b('#301a1955',-18,-9,42,22,3);b('#28192175',-17.5,-9,40,20.5,2.5);
 for(const s of [-1,1])for(const x of [-12,13]){b(ink,x-4.7,s*9-2.1,9.4,4.2,1.25);for(let j=-3;j<=3;j++)b('#39414a',x+j*1.13,s*9-1.8,.36,3.6)}
 b(ink,-18.7,-9.9,38.7,19.8,1.2);b(color,-18.1,-9.3,37.7,18.6,.8);b(shine,-18.1,-9.3,37.7,18.6,.8);b('#211b1e',-16,-7.5,22,15,1.5);
 for(const s of [-1,1]){b(ink,-17.6,s*9.55-.58,36.7,1.16,.36);b(color,-17.5,s*9.5-.36,36.4,.75,.3);b('#fff8d799',-17.2,s*9.5-.38,35.8,.27);for(const x of [-14,-5,4])b('#aaadb5',x,s*7.5-1.2,.8,2.4)}
 b(ink,20,-9.5,1.55,19,.48);b(chrome,20.55,-9.3,.73,18.6,.36);b('#1f2933',8,-6.93,10.98,13.86,.61);b(color,8.26,-6.45,10.55,12.9,.56);b(shine,8.26,-6.45,10.55,12.9,.56);b('#fffbdf9e',9,-6.39,9.42,.45);
 for(let i=0;i<4;i++)b('#48141894',9.25+i*.82,-3,.42,6);b('#0d1320',18.7,-4.95,1.45,9.9,.3);for(let i=-4;i<=4;i++)b('#697580',18.82,i-.18,.97,.36);
 for(const s of [-1,1]){b(ink,17.94,s*6.86-1.56,2.65,3.12,1.25);b('#fdf5c9',18.42,s*6.86-1.26,1.98,2.52,.99);b('#fff',19.22,s*6.86-.89,1.18,1.78,.59);b('#ffb93a',18.1,s*8.76-.49,1.32,.98,.3);b('#202630',5.73,s*9.6-2.26,.75,4.52,.35);b(ink,4.45,s*11.9-.86,2.63,1.72,.71);b('#aec9d8',4.68,s*11.9-.62,1.13,1.08,.46)}
 b('#cdd8dd',3.45,-8.75,4.27,17.5,.31);b(ink,3.56,-8.43,3.95,16.86,.18);b(f('#7fa9c4','#1b4258','#102c43','#5292af'),3.75,-8,3.26,16);b('#e2edf2',7.22,-8.4,.39,16.8);b(ink,-19.5,-9.5,1.43,19,.48);b(chrome,-19.4,-9.1,.56,18.2,.21);
 b('#1d0b0a6b',-15.1,-7.7,20.8,17.9,1.1);b('#0a111e',-16.1,-8.86,20.35,17.72,.89);b(f('#637183','#26303d','#192230','#222b37','#10141c'),-15.8,-8.56,19.7,17.12,.82);
 for(const side of [-1,1]){b('#8593a38a',-15,side*7.76-.13,17.9,.26);for(let x=-14;x<4;x+=3.8)b('#bac7d4a8',x,side*8.27-.13,.38,.26)}
 for(const x of [-14.75,-7,2.45]){b('#060a1266',x+.39,-7.97,.79,15.94);b('#b4c2d044',x,-7.97,.38,15.94)}
 b(ink,-21.55,-4.2,5.2,8.4,1.25);for(let j=-3;j<=3;j++)b('#68707899',-21.03,j-.16,3.98,.32);
 for(let s of [-1,1]){b('#59111d',-18.5,6.82*s-1.2,1.87,2.4,.44);b(braking?'#fff3cb':'#fa3342',-18.39,6.82*s-.97,1.32,1.94,.43);if(braking){const l=g.createRadialGradient(-18.64,6.82*s,0,-18.64,6.82*s,6);l.addColorStop(0,'#ffecd7');l.addColorStop(.24,'#ff2116e3');l.addColorStop(1,'#ff151500');b(l,-25,6.82*s-6,13,12)}}g.restore()
}
function drawFlamingo(g){g.save();const oval=(c,x,y,w,h,a=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill()},line=(c,w,...xy)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(xy[0],xy[1]);for(let k=2;k<xy.length;k+=2)g.lineTo(xy[k],xy[k+1]);g.stroke()};g.strokeStyle='#e6fffa94';g.lineWidth=.62;for(let w of [11,14]){g.beginPath();g.ellipse(-1,3,w,w*.5,0,.31,2.83);g.stroke()}oval('#153c547a',-1,4,9,4);line('#b9475b',1.1,-4,2,-6,9,-4,11);line('#b9475b',1.1,-1,2,4,7,2,10);oval('#783335',-5,-1,8,3.4,-.21);oval('#ff8193',-3,-1.2,7.6,4.7,-.26);oval('#f43a68',-5,-1.9,5.9,2.3,-.18);oval('#ffadad',-4,-3.4,4.9,.9,-.2);g.beginPath();g.moveTo(2,0);g.bezierCurveTo(12,-1,-1,-12,8,-11);g.strokeStyle='#fa5377';g.lineWidth=3;g.stroke();oval('#ff92a4',8.6,-10.8,2.8,2.2);oval('#211323',9.45,-11.2,.49,.49);line('#ffd3ba',2,10.5,-10.5,13,-9.6);line('#232533',1.9,13,-9.6,13.55,-7.6);g.restore()}

