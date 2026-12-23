// Original circuit art. Painted once at load and sampled by the WebGPU track pipeline.
import {prop} from './scenery.js'
import {drawCar} from './vehicles.js'
import {colors} from './race.js'
export function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c
}
export const W=2800,H=1960;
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
 const soil=['#c87d47','#527e44','#29364e'][id],edge=['#d99c67','#b4aa8b','#52647a'][id];
 fill(soil,0,0,W,H);
 for(let i=0;i<700;i++)glow(rnd()*W,rnd()*H,30+rnd()*190,rnd()<.45?'#ffd96d24':'#181b382b');
 if(id){
  // Interior water and shore
  g.fillStyle=id===1?'#209897':'#142444';g.fill(road);
  g.save();g.clip(road);
  for(let i=0;i<22000;i++)fill(rnd()<.7?'#aefcf522':'#0409532c',rnd()*W,rnd()*H,3+rnd()*26,.4+rnd()*2);
  g.restore();stroke(road,id==1?'#f8dfb6':'#6e7791',w*2+221);
  stroke(road,soil,w*2+205)
 }
 for(let i=0;i<18500;i++){
  let x=rnd()*W,y=rnd()*H;if(id&&g.isPointInPath(road,x,y))continue;
  fill(rnd()<.5?'#35232e3d':'#ffe7a32d',x,y,rnd()*7+1,rnd()*3+1)
 }
 const types=[['rock','cactus','rock'],['pine','tree','pine','boulder'],['container','palm','boulder']][id];
 const cache={};function put(type,x,y,a=0,size=1){
  let key=type+(rnd()*4|0);let c=cache[key];
  if(!c){c=cache[key]=canvas(230,160);const p=c.getContext('2d');p.translate(115,80);prop(p,type,rnd)}
  local({x,y,a},()=>{g.scale(size,size);g.drawImage(c,-115,-80)})
 }
 for(let i=0;i<(id==2?420:1100);i++){
  const x=rnd()*W,y=rnd()*H,s=.4+rnd()*1.2,d=t.nearest(x,y).dist;
  if(d<w+80+35*s||Math.abs(x-1370)<490&&y<715||id&&g.isPointInPath(road,x,y))continue;
  put(types[rnd()*types.length|0],x,y,id===2?rnd()<.5?0:1.57:rnd()*.4-.2,s)
 }
 // Run-off, a double steel barrier, striped kerbs, aggregate and rubber.
 stroke(road,'#080d207a',2*w+136);stroke(road,'#bec1bb',2*w+126);
 stroke(road,'#55606b',2*w+120,[12,2]);stroke(road,edge,2*w+110);
 stroke(road,'#eff0de',2*w+32);stroke(road,id===2?'#208ce1':'#d7362e',2*w+32,[24,24]);
 stroke(road,'#18223142',2*w+32,[2,7]);
 stroke(road,'#f9f3dc',2*w+5);
 stroke(road,['#555257','#4d5357','#353d55'][id],2*w);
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
 if(id===2){
  fill('#12134049',0,0,W,H);
  for(let s=0;s<t.length;s+=170)for(let side of [-1,1]){
   let p=t.at(s,side*(w+60));glow(p.x,p.y,132,side===1?'#f803a860':'#00bfff80');glow(p.x,p.y,21,'#c8eeffb0')
  }
 }
 return m
}
export function sprites(){
 let c=canvas(1024,512),p=c.getContext('2d');
 for(let [i,color] of colors.entries())for(let b of [0,1]){
  const k=i+6*b;p.save();p.translate((k%4)*256+128,Math.floor(k/4)*128+64);p.scale(4,4);drawCar(p,color,[7,9,12,5,22,33][i],!!b);p.restore()
 }
 for(let [i,color] of ['#ddd9d1','#dcaa77','#232335','#ffce46'].entries()){
  let x=i*256+128;let g=p.createRadialGradient(x,448,0,x,448,61);g.addColorStop(0,color);g.addColorStop(1,color+'00');p.fillStyle=g;p.fillRect(x-64,384,128,128)
 }
 return c
}
