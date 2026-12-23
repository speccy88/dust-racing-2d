// SPDX-License-Identifier: GPL-3.0-or-later
import {step,aiSteer} from './physics.js';
export const tracks=[
 {name:'Canyon rouge',grade:'Facile',width:98,nodes:[[1400,415],[2030,415],[2320,550],[2400,880],[2210,1100],[2040,1150],[1850,1490],[1440,1540],[1100,1370],[650,1430],[390,1170],[415,750],[645,460],[970,415]]},
 {name:'Lac Boréal',grade:'Intermédiaire',width:90,nodes:[[1400,360],[2070,360],[2380,525],[2390,800],[2090,910],[2260,1330],[1930,1550],[1590,1530],[1390,1190],[1130,1230],[950,1530],[550,1510],[355,1190],[680,920],[445,590],[680,360],[1080,360]]},
 {name:'Port de nuit',grade:'Difficile',width:83,nodes:[[1660,345],[2140,345],[2420,540],[2390,1270],[2230,1500],[1965,1460],[1920,900],[1670,860],[1460,1510],[1130,1500],[1040,1030],[780,1060],[640,1500],[360,1380],[370,460],[720,405],[1020,680],[1260,345]]}
];
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const colors=['#ef321a','#1391fa','#ffbe0a','#38cf97','#9736ed','#f2f3f5'];
const drivers=['Vous','M. Duval','L. Roy','N. Vidal','A. Costa','S. Kato'];
// Cubic centre-line with fixed arc-length samples. Progress is continuous across the line.
export function makeTrack(id){
 let spec=tracks[id],ns=spec.nodes,N=ns.length,raw=[],length=0;
 for(let i=0;i<N;i++){
  const [a,b,c,d]=[-1,0,1,2].map(j=>ns[(i+j+N)%N]);
  for(let k=0;k<120;k++){
   const t=k/120, xy=j=>b[j]+.5*t*((c[j]-a[j])+t*((2*a[j]-5*b[j]+4*c[j]-d[j])+t*(3*(b[j]-c[j])+d[j]-a[j])));
   raw.push({x:xy(0),y:xy(1)})
  }
 }
 raw.push({...raw[0]}); raw.forEach((p,i)=>{if(i)length+=Math.hypot(p.x-raw[i-1].x,p.y-raw[i-1].y);p.s=length});
 const count=Math.round(length/9),ds=length/count,pts=[];let j=1;
 for(let i=0;i<count;i++){
  let s=i*ds;while(raw[j].s<s)j++;
  const a=raw[j-1],b=raw[j],u=(s-a.s)/(b.s-a.s);
  pts.push({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,s,a:Math.atan2(b.y-a.y,b.x-a.x)})
 }
 const at=(s,side=0)=>{const f=((s/ds)%count+count)%count,k=Math.floor(f),t=f-k,p=pts[k],q=pts[(k+1)%count];
  return {x:p.x+(q.x-p.x)*t-side*Math.sin(p.a),y:p.y+(q.y-p.y)*t+side*Math.cos(p.a),a:p.a}};
 function nearest(x,y,s=undefined){
  let best=Infinity,idx=0;const z=s===undefined?0:Math.round(s/ds)-6,n=s===undefined?count:13;
  for(let k=z;k<z+n;k++){const p=pts[(k%count+count)%count],d=(p.x-x)**2+(p.y-y)**2;if(d<best){best=d;idx=k}}
  const p=pts[(idx%count+count)%count],u=(x-p.x)*Math.cos(p.a)+(y-p.y)*Math.sin(p.a);
  return {s:idx*ds+clamp(u,-ds/2,ds/2),side:(y-p.y)*Math.cos(p.a)-(x-p.x)*Math.sin(p.a),dist:Math.sqrt(best),a:p.a}
 }
 return {...spec,id,pts,at,nearest,length,ds}
}
export function grid(track){
 return [5,0,1,2,3,4].map((row,i)=>{
  let side=(row%2?1:-1)*32,s=-55-row*49;
  return {...track.at(s,side),s,side,i,driver:drivers[i],speed:0,vx:0,vy:0,lap:0,time:0,lastLap:0,best:Infinity,rank:row+1}
 })
}
export function recover(t,c){
 Object.assign(c,t.at(c.s,0),{side:0,speed:0,vx:0,vy:0,tireAngle:0,gearState:0,lastDiff:0,ghost:1.2,slide:0})
}
function aim(t,c,side){
 let v=Math.max(0,c.speed),d=clamp(60+v*.32,68,177),target=t.at(c.s+d,side);
 const delta=wrap(Math.atan2(target.y-c.y,target.x-c.x)-c.a);
 let curve=0;
 for(let k=35;k<270;k+=65)curve=Math.max(curve,Math.abs(wrap(t.at(c.s+k+85).a-t.at(c.s+k).a)));
 return {delta,curve}
}
export function simulate(t,cars,race,keys){
 let dt=1/60; race.time+=dt;
 for(const c of cars){
  c.ghost=Math.max(0,(c.ghost||0)-dt);
  const cpu=c.i||c.time||keys.test;
  let steer=keys.steer,gas=keys.gas,brake=keys.brake;
  if(cpu){
   const lane=[0,-32,22,-10,34,-35][c.i]+Math.sin((c.s+350*c.i)*.005)*9;
   let {delta,curve}=aim(t,c,lane);
   steer=aiSteer(c,delta);
   let target=c.time?166:(375-12*c.i-23*t.id-Math.min(1.12,curve)*131)*(race.level||1);
   if(Math.abs(delta)>.96)target=105;
   gas=c.speed<target?1:0;brake=c.speed>target+34?1:0;
   if(c.speed<22&&race.time>4){if((c.stuck=(c.stuck||0)+dt)>1.35){recover(t,c);c.stuck=0}}else c.stuck=0;
  }else if(keys.assist&&gas&&!brake){
   const {delta,curve}=aim(t,c,clamp(c.side*.58,-31,31));
   if(Math.abs(delta)<1.8){
    let h=clamp(delta*1.95,-1,1);
    steer=clamp(steer*.82+h*(steer?.18:.19),-1,1);
    const cap=420-Math.min(curve,1)*165;
    if(c.speed>cap){gas=0;brake=c.speed>cap+24?.56:0}
   }
  }
  c.braking=brake>0;step(c,steer,gas,brake,Math.abs(c.side)>t.width,dt)
 }
 for(let i=0;i<cars.length;i++)for(let j=i+1;j<cars.length;j++){
  let a=cars[i],b=cars[j]; if(a.ghost||b.ghost||a.time||b.time||Math.abs(a.x-b.x)>51||Math.abs(a.y-b.y)>51)continue;
  // Two overlapping circles per chassis; resolve closing velocity along the impact normal.
  for(let h of [-11,11])for(let k of [-11,11]){
   let x=b.x+k*Math.cos(b.a)-a.x-h*Math.cos(a.a),y=b.y+k*Math.sin(b.a)-a.y-h*Math.sin(a.a),d=Math.hypot(x,y);
   if(d>23||!d)continue;
   x/=d;y/=d;let corr=(23-d)*.5,imp=Math.max(0,(a.vx-b.vx)*x+(a.vy-b.vy)*y)*.64;
   a.x-=corr*x;a.y-=corr*y;b.x+=corr*x;b.y+=corr*y;
   a.vx-=imp*x;a.vy-=imp*y;b.vx+=imp*x;b.vy+=imp*y;if(!i&&imp>35)race.hit=imp
  }
 }
 for(let c of cars){
  let p=t.nearest(c.x,c.y,c.s);c.side=p.side;c.s=p.s;c.wrong=Math.cos(c.a-p.a)<-.2&&c.speed>18;
  // Wall outside a gravel shoulder.
  let limit=t.width+39;
  if(Math.abs(c.side)>limit){
   let sign=Math.sign(c.side),nx=-Math.sin(p.a)*sign,ny=Math.cos(p.a)*sign,pen=Math.abs(c.side)-limit;
   c.x-=pen*nx;c.y-=pen*ny;const v=Math.max(0,c.vx*nx+c.vy*ny);
   c.vx-=1.3*v*nx;c.vy-=1.3*v*ny;if(!c.i&&v>60)race.hit=v;
   if(p.dist>limit+45)recover(t,c);
  }
  if(!c.time&&c.s>=(c.lap+1)*t.length){
   c.lap++;c.best=Math.min(c.best,race.time-c.lastLap);c.lastLap=race.time;
   if(c.lap>=race.laps)c.time=race.time
  }
 }
 [...cars].sort((a,b)=>a.time&&b.time?a.time-b.time:a.time?-1:b.time?1:b.s-a.s).forEach((c,i)=>c.rank=i+1)
}
