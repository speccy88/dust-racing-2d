// Original circuit art. Painted once at load and sampled by the WebGPU track pipeline.
import {prop} from './scenery.js'
import {drawCar} from './vehicles.js'
import {island,newProp,drawMoke,drawSignTiles} from './island.js'
import {colors} from './race.js'
export function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
export const W=2800,H=1960;
// Ground, shoulder, road, barriers, water and roadside objects for each environment.
const palettes=[
 ['#c87d47','#d99c67','#555257','#d7362e',null,['rock','cactus','rock']],
 ['#527e44','#b4aa8b','#4d5357','#d7362e','#209897',['pine','tree','pine','boulder']],
 ['#29364e','#52647a','#353d55','#208ce1','#142444',['container','palm','boulder']],
 ['#477547','#a89c88','#474e4c','#e73a2d','#096486',['pine','pine','boulder']],
 ['#a69337','#d5a678','#49464a','#ee622b',null,['maple','pine','maple','maple']],
 ['#c3d8e7','#a9bed0','#566674','#2272bf',null,['snowpine','snowpine','boulder']],
 ['#efdc99','#cca477','#846147','#f46933','#0fc9b9',['parasol','palm','palm']],
 ['#83a853','#a9a983','#545058','#ea4922','#196f9e',['windmill','tree','boulder']],
 ['#a7796a','#c3a596','#45425e','#f45c90','#28466b',['container','stall','palm']],
 ['#99ac56','#cdc38d','#625352','#b42524',null,['vine','vine','tree']],
 ['#6294ba','#acd6e8','#41546e','#43b7ff','#1b506e',['ice','snowpine','ice']],
 ['#563739','#846165','#3b3441','#ff441c','#ec5721',['basalt','boulder','basalt']]
];
export function terrainColor(t){return t.moke?'#067785':palettes[t.id][0]}
export function usesLights(t){return [2,10,11].includes(t.id)}
export function paint(t){
 let seed=1240+t.id;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let m=canvas(W,H),g=m.getContext('2d',{alpha:false}),id=t.id,w=t.width;
 const fill=(c,...p)=>{g.fillStyle=c;g.fillRect(...p)}
 const local=(p,f)=>{g.save();g.translate(p.x,p.y);g.rotate(p.a||0);f();g.restore()};
 const path=(offset=0)=>{
  const p=new Path2D();for(let o of t.pts)p.lineTo(o.x-offset*Math.sin(o.a),o.y+offset*Math.cos(o.a));p.closePath();return p
 };
 const road=path();g.lineJoin='round';
 function stroke(p,c,l,d=[]){g.lineWidth=l;g.strokeStyle=c;g.setLineDash(d);g.stroke(p);g.setLineDash([])}
 function glow(x,y,r,c){
   let f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,c);f.addColorStop(1,c.slice(0,7)+'00');fill(f,x-r,y-r,r*2,r*2)
 }
 if(t.moke){island(t,g,road,rnd,stroke,fill,local);return m}
 const [soil,edge,asphalt,kerb,water,types]=palettes[id];
 fill(soil,0,0,W,H);
 for(let i=0;i<700;i++)glow(rnd()*W,rnd()*H,30+rnd()*190,rnd()<.45?'#ffd96d24':'#181b382b');
 if(water){
  // Interior water and shore
  g.fillStyle=water;g.fill(road);
  g.save();g.clip(road);
  for(let i=0;i<22000;i++)fill(rnd()<.7?'#aefcf522':'#0409532c',rnd()*W,rnd()*H,3+rnd()*26,.4+rnd()*2);
  g.restore();stroke(road,id===11?'#ffb02a':id===2?'#6e7791':'#f8dfb6',w*2+221);
  stroke(road,soil,w*2+205)
 }
 for(let i=0;i<18500;i++){
  let x=rnd()*W,y=rnd()*H;if(water&&g.isPointInPath(road,x,y))continue;
  fill(rnd()<.5?'#35232e3d':'#ffe7a32d',x,y,rnd()*7+1,rnd()*3+1)
 }
 const custom=new Set(['parasol','windmill','ice','stall','basalt','maple','snowpine','vine','yacht']);
 const cache={};function put(type,x,y,a=0,size=1){
  let key=type+(rnd()*4|0);let c=cache[key];
  if(!c){c=cache[key]=canvas(230,160);const p=c.getContext('2d');p.translate(115,80);(custom.has(type)?newProp:prop)(p,type,rnd)}
  local({x,y,a},()=>{g.scale(size,size);g.drawImage(c,-115,-80)})
 }
 for(let i=0;i<(id==2?420:1100);i++){
  const x=rnd()*W,y=rnd()*H,s=.4+rnd()*1.2,d=t.nearest(x,y).dist;
  if(d<w+80+35*s||Math.abs(x-1370)<490&&y<715||water&&g.isPointInPath(road,x,y))continue;
  let type=types[rnd()*types.length|0];
  put(type,x,y,id===2?rnd()<.5?0:1.57:rnd()*.4-.2,s)
 }
 if(id===8){
  for(let x=350;x<W-300;x+=105)for(let y=400;y<H-200;y+=150)
    if(g.isPointInPath(road,x,y)&&t.nearest(x,y).dist>w+155&&rnd()<.73)put('yacht',x,y,.3+rnd()*.2,1.33);
 }
 if(id===9){
  for(let x=90;x<W;x+=62)for(let y=50;y<H;y+=43)
   if(t.nearest(x,y).dist>w+108)put('vine',x,y,.1,1)

 }
 // Run-off, a double steel barrier, striped kerbs, aggregate and rubber.
 stroke(road,'#080d207a',2*w+136);stroke(road,'#bec1bb',2*w+126);
 stroke(road,'#55606b',2*w+120,[12,2]);stroke(road,edge,2*w+110);
 stroke(road,'#eff0de',2*w+32);stroke(road,kerb,2*w+32,[24,24]);
 stroke(road,'#18223142',2*w+32,[2,7]);
 stroke(road,'#f9f3dc',2*w+5);
 stroke(road,asphalt,2*w);
 for(let i=0;i<80;i++){
  let off=(rnd()-.5)*w*1.98;
  stroke(path(off),rnd()<.55?'#1518290e':'#dddfe608',rnd()*6)
 }
 for(let x of [-1,1]){
  stroke(path(x*(w-5)),'#ecebdb',2.7);
  for(let j=0;j<4;j++)stroke(path(x*(w*.31+19*(j%2)+rnd()*4)),'#19182329',3+rnd()*5,[30+rnd()*160,30+rnd()*150]);
  stroke(path(x*(w+59)),'#f34931',5,[72,72])
 }
 // Gravel, roughness and short streaks along the racing line.
 let noise=canvas(256,256),ng=noise.getContext('2d'),data=ng.createImageData(256,256);
 for(let k=0;k<data.data.length;k+=4){let l=rnd()<.52?0:255;data.data[k]=l;data.data[k+1]=l;data.data[k+2]=l;data.data[k+3]=rnd()*18}
 ng.putImageData(data,0,0);fill(g.createPattern(noise,'repeat'),0,0,W,H);
 for(let i=0;i<6;i++)local(t.at(-55-i*49,(i%2?1:-1)*32),()=>{
  for(let sign of [-1,1])fill('#ffffffa0',-20,sign*16,44,2);fill('#ffffffcd',23,-16,2,34)
 });
 local(t.at(0),()=>{
   fill('#f5f5e4',-13,-w,26,2*w);
   for(let j=0;j<3;j++)for(let k=-12;k<12;k++)if((j+k)%2)fill('#121625',-12+j*8,k*w/12,8,w/12+1)
 })
 for(let s of [-260,-52,156,364]){
   let p=t.at(s,-w-119);put('grandstand',p.x,p.y,p.a,.95)
 }
 for(let s of [70,250,430]){
   let p=t.at(s,w+119);put(s===430?'tent':'garage',p.x,p.y,p.a,.95)
 }
 for(let s=0;s<t.length;s+=170)for(let sign of [-1,1]){
  const p=t.at(s,sign*(w+60));local(p,()=>{
   fill('#152139ad',-3,-3,12,12);fill('#25303c',-5,-5,10,10);fill('#ffe989',-4,-4,7,7)
  })
 }
 for(let s=200;s<t.length;s+=400){
  let p=t.at(s),q=t.at(s+160),curve=Math.sin(q.a-p.a);if(Math.abs(curve)<.23)continue;
  local(t.at(s,-Math.sign(curve)*(w+35)),()=>{
    fill('#191e29',-33,-9,66,18);g.strokeStyle='#ffca2e';g.lineWidth=4;
    for(let x of [-22,0,22]){g.beginPath();g.moveTo(x-4,-6);g.lineTo(x+3,0);g.lineTo(x-4,6);g.stroke()}
  })
 }
 if(usesLights(t)){
  fill('#12134049',0,0,W,H);
  for(let s=0;s<t.length;s+=170)for(let side of [-1,1]){
   let p=t.at(s,side*(w+60));glow(p.x,p.y,132,id===11?'#ff4c148a':id===10?'#41ffd078':side===1?'#f803a860':'#00bfff80');glow(p.x,p.y,21,'#c8eeffb0')
  }
 }
 return m
}
export function sprites(moke=false,images=[]){
 const density=moke&&window.devicePixelRatio>1?2:1;
 let c=canvas(1024*density,512*density),p=c.getContext('2d');p.scale(density,density);
 for(let [i,color] of colors.entries())for(let b of [0,1]){
  const k=i+6*b;p.save();p.translate((k%4)*256+128,Math.floor(k/4)*128+64);p.scale(4,4);(moke?drawMoke:drawCar)(p,color,[7,9,12,5,22,33][i],!!b);p.restore()
 }
 for(let [i,color] of ['#ddd9d1','#dcaa77','#232335','#ffce46'].entries()){
  let x=i*256+128;let g=p.createRadialGradient(x,448,0,x,448,61);g.addColorStop(0,color);g.addColorStop(1,color+'00');p.fillStyle=g;p.fillRect(x-64,384,128,128)
 }
 if(moke)drawSignTiles(p,images);
 return c
}
