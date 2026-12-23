// Original scenery for the web circuit renderer. Coordinates in world pixels.
// The supplied random generator makes each map reproducible.
export function prop(ctx,type,rand=Math.random){
 const c=ctx, tau=Math.PI*2, cos=Math.cos,sin=Math.sin;
 const pick=a=>a[Math.floor(rand()*a.length)];
 const r=(x,y,w,h,f)=>{c.fillStyle=f;c.fillRect(x,y,w,h)};
 const oval=(x,y,a,b,f)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,tau);c.fillStyle=f;c.fill()};
 const poly=(f,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.closePath();c.fillStyle=f;c.fill()};
 const line=(f,w,...p)=>{c.beginPath();c.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);c.strokeStyle=f;c.lineWidth=w;c.stroke()};
 const sun=(x,y,w,h,f,g)=>{const q=c.createLinearGradient(x,y,x+w,y+h);q.addColorStop(0,f);q.addColorStop(1,g);return q};
 const polar=(a,d)=>[cos(a)*d,sin(a)*d];
 const shadow='#21162255',dark='#132133',steel='#8798a2',white='#faf5dc';
 const paint=()=>pick(['#ec4a2b','#3a8fca','#efa532','#1ca39a','#dbe2df','#345375']);
 const structure=(w,h)=>{
   r(8-w/2,10-h/2,w,h,shadow);
   r(3-w/2,5-h/2,w,h,'#16202e7a');
   r(-w/2,-h/2,w,h,dark);
 };
 c.save();
 c.lineJoin=c.lineCap='round';
 switch(type){
 case 'cactus':{
   oval(6,10,12,6,shadow);
   line(shadow,10,3,5,14,18,23,24);
   const ang=rand()*tau;
   for(let j=0;j<3;j++){
     const a=ang+2.1*j,L=j===2?12:19+rand()*6;
     const [x,y]=polar(a,L),[u,v]=polar(a+.23,L*.68);
     line(shadow,8,6,9,u+7,v+9,x+8,y+10);
     line('#1c4839',9,0,1,u,v+1,x,y+1);
     line('#54914e',7,-1,-1,u-1,v-1,x-1,y-1);
     line('#a1c963',1.8,-2,-2,u-2,v-2,x-2,y-2);
     oval(x,y,4.6,4.6,'#336942');
     oval(x-1,y-1,3,3,'#a7be55');
     if(j===1){oval(x-2,y-2,2.8,2.8,'#fa5540');oval(x-3,y-3,1,1,'#ffe080')}
   }
   oval(0,0,8,8,'#29533c');oval(-1,-1,6,6,'#7bad4f');
   for(let i=0;i<7;i++){const [x,y]=polar(i*tau/7,5);line('#c8d675',1,-2,-2,x-1,y-1)}
   oval(-2,-2,2,2,'#e5d154');
   break;
 }
 case 'rock':
 case 'boulder':{
   const red=type==='rock';
   const base=red?['#884737','#a95433','#b26340','#d7864a','#f1a85b']:['#474858','#646776','#737a85','#959994','#cbc7af'];
   const angle=rand()*tau;
   const edge=[],cap=[];
   for(let i=0;i<9;i++){
     const a=angle+i*tau/9, d=(.72+rand()*.31)*25;
     edge.push([cos(a)*d,sin(a)*d*.89]);
     cap.push([cos(a)*d*.56-3,sin(a)*d*.46-4])
   }
   poly(shadow,...edge.flatMap(([x,y])=>[x+8,y+10]));
   poly('#251f2b99',...edge.flatMap(([x,y])=>[x+2,y+4]));
   poly(base[0],...edge.flat());
   for(let i=0;i<9;i++){
     const j=(i+1)%9,[x,y]=edge[i],t=(x+y)/31;
     poly(base[t<-.45?4:t<.1?3:t<.6?1:0],...edge[i],...edge[j],...cap[j],...cap[i]);
     if(i%2===0)poly('#46203a2f',...edge[i],...cap[j],...cap[i])
   }
   poly(sun(-14,-11,24,18,base[4],base[2]),...cap.flat());
   poly('#fff7d230',...cap[5],...cap[6],...cap[7],-5,-5);
   for(let i=0;i<5;i++){
     const [x,y]=polar(rand()*tau,23+rand()*5),s=1+rand()*2;
     oval(x+1,y+2,s,s*.75,shadow);oval(x,y,s,s*.72,base[2]);oval(x-.6,y-.5,s*.7,s*.4,base[4])
   }
   break;
 }
 case 'pine':{
   const phase=rand()*tau;
   const branch=(L,t,a)=>[...polar(a,L),...polar(a+t*.45,L*.62),...polar(a+t,L)];
   for(let i=0;i<2;i++){
     c.save();if(!i)c.translate(8,10);
     const pts=[];for(let j=0;j<11;j++)pts.push(...branch(25,tau/11,phase+j*tau/11));
     poly(i?'#103b36':shadow,...pts);c.restore();
   }
   for(let k=0;k<4;k++){
     const n=11-k*2,t=tau/n;
     c.translate(-.65,-.75);
     for(let j=0;j<n;j++){
       const a=phase+.33*k+j*t,L=(24-k*5)*(.89+rand()*.18);
       const [x,y]=polar(a,L),side=(x+y)/L;
       const A=polar(a-.39*t,L*.55),B=polar(a+.42*t,L*.55);
       poly('#0c2a306e',x+2,y+2,A[0]+1,A[1]+2,1,2,B[0]+1,B[1]+2);
       poly(side<.1?'#338261':'#16584b',x,y,...A,0,0,...B);
       poly(side<-.5?'#76b36b':side<.4?'#419361':'#276f55',x,y,...A,0,0);
       line('#98c56e70',.7,x*.35,y*.35,x*.93,y*.93);
     }
   }
   oval(0,0,2,2,'#c7d578');
   break;
 }
 case 'tree':{
   const phase=rand()*tau;
   oval(8,10,23,21,shadow);oval(3,4,21,22,'#17272855');oval(0,1,20,20,'#174539');
   for(let k=0;k<3;k++){
     const n=[12,7,2][k];
     for(let j=0;j<n;j++){
       const a=phase+j*tau/n+k*.4,[x,y]=polar(a,(17-k*7)*(.92+rand()*.16)),b=7+rand()*3;
       const light=x+y<5;
       oval(x+1,y+2,b,b,'#10352d88');
       oval(x,y,b,b,sun(x-6,y-6,10,12,light?'#79ab45':'#49843b',light?'#3d7936':'#195438'));
       for(let m=0;m<6;m++) oval(x-5+rand()*8,y-6+rand()*7,1+rand()*2,1.6,light?'#c5db614c':'#7fb84358');
     }
   }
   break;
 }
 case 'palm':{
   oval(5,6,6,5,shadow);
   const phase=rand()*tau;
   for(let j=0;j<10;j++){
     const a=phase+j*tau/10,L=21+rand()*10;
     c.save();c.translate(8,10);c.rotate(a);
     poly(shadow,0,0,12,-3,L,2,10,4);c.restore();
     c.save();c.rotate(a);
     const lit=cos(a)+sin(a)<.15;
     poly('#194e40',0,0,10,-4,L*.72,-2,L,3,12,4);
     for(let k=0;k<9;k++){
       const t=k/10+.05,x=t*L,y=t*t*2.8,w=1+4*sin(t*Math.PI);
       poly(lit?'#94ba4d':'#478c46',x,y,x+3,y,x+6,y-w+1,x+3,y-w);
       poly(lit?'#498f42':'#276544',x,y,x+3,y,x+6,y+w,x+3,y+w-1);
     }
     line('#c2d970',.7,0,0,L*.55,.4,L,3);c.restore();
   }
   oval(0,0,2,2,'#e7d765');break;
 }
 case 'container':{
   const f=paint();
   structure(85,35);
   r(-42,-17,84,32,f);r(-42,13,84,4,'#111d2f8c');
   for(let i=-38;i<39;i+=4){r(i,-14,1.4,25,'#16253650');r(i+1.5,-14,1,25,'#ffffff33')}
   r(-42,-17,84,1.6,'#fff7d579');r(-42,-17,2,31,'#fff7d559');
   for(let j of [-1,1])for(let k of [-1,1])r(j*40-1,k*14-1,2.6,2.6,'#29303b');
   r(-36,-11,9,5,white);r(-35,-10,6,1,dark);r(-35,-8,4,1,dark);break;
 }
 case 'tent':{
   structure(54,54);const f=paint();
   for(let i=0;i<4;i++){
     poly(f,-27,-27,27,-27,0,0);
     poly(white,-9,-27,9,-27,0,0);
     poly(['#ffffff26','#0c1e333f','#06193778','#ffffff16'][i],-27,-27,27,-27,0,0);
     line('#fff6d699',1,0,0,-27,-27);c.rotate(Math.PI/2)
   }
   oval(0,0,2,2,white);break;
 }
 case 'grandstand':{
   structure(190,65);
   r(-94,-32,188,59,steel);
   const colors=[white,'#ff4a28','#ffbe36','#4087d6','#3cc4b2','#292e47','#c6d1cd'];
   for(let j=0;j<7;j++){
     const y=-28+j*8;
     r(-93,y,186,6,'#465568');r(-93,y,186,1.5,'#bfc9c3');
     for(let i=0;i<30;i++){
       const x=-88+i*6+rand();
       if(i%10===5||i%10===4||rand()<.15)continue;
       oval(x+1,y+4,3,3,'#161a2caa');
       oval(x,y+2,2.7,2.4,pick(colors));
       oval(x,y+1,1.7,1.7,pick(['#271c21','#633829','#d19a62',white]));
     }
   }
   r(-95,-33,190,3,white);
   for(let i=-95;i<95;i+=19)r(i,25,1,6,steel);
   r(-95,28,190,2,white);break;
 }
 case 'garage':{
   structure(130,70);
   const f=paint();
   r(-64,-34,128,57,sun(-60,-30,100,60,'#e2e3d8','#8a9da9'));
   for(let i=-60;i<=60;i+=6){r(i,-34,1,55,'#2b415130');r(i+1,-34,1,55,'#ffffff60')}
   for(let i=-59;i<62;i+=31){
     r(i,23,25,10,'#070f1b');r(i+1,25,23,2,steel);r(i+2,32,21,1,'#f4ac2e');
     r(i+6,-23,18,18,'#36475c60');r(i+3,-26,17,17,white);
     oval(i+11,-18,7,7,'#46576a');oval(i+11,-18,2,2,steel);
     for(let x=i+5;x<i+18;x+=3)r(x,-25,1,14,'#97a9af90');
   }
   r(-65,14,130,9,f);r(-65,14,130,2,white);r(-65,-35,130,2,white);break;
 }
 }
 c.restore();
}
