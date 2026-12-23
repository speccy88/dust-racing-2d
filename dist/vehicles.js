// Original GT car illustration. All surfaces share one set of outlines so
// the home screen icon and the sprites match at every resolution.
const hull = 'M -216 -76 Q -214 -97 -193 -102 C -176 -107 -119 -112 -92 -105 Q -64 -101 -46 -100 L 78 -100 Q 95 -100 109 -106 Q 118 -110 145 -109 L 178 -106 Q 195 -103 202 -97 Q 217 -78 221 -51 Q 226 -23 226 0 Q 226 23 221 51 Q 217 78 202 97 Q 195 103 178 106 L 145 109 Q 118 110 109 106 Q 95 100 78 100 L -46 100 Q -64 101 -92 105 C -119 112 -176 107 -193 102 Q -214 97 -216 76 Q -224 0 -216 -76 Z';
const glass = 'M -47 -66 L 31 -66 Q 55 -64 97 -78 Q 120 0 97 78 Q 55 64 31 66 L -47 66 L -122 76 Q -139 0 -122 -76 Z';
const blueGlass = [[0,'#04101b'],[.18,'#112839'],[.45,'#366687'],[.48,'#204662'],[.76,'#081d33'],[1,'#05131f']];
const shade = [[0,'#ffffffa0'],[.09,'#ffffff1a'],[.21,'#16071b24'],[.34,'#ffffff0c'],[.60,'#04132b00'],[.85,'#0b07192c'],[1,'#060b1688']];
const carbon = [[0,'#596677'],[.15,'#1a222d'],[.7,'#101421'],[1,'#030711']];
const ink='#07111d', snow='#fffefa';

// Coordinates are tenths of a world unit. Front faces right.
function render(g,paint,num,brake) {
  const {path:p,box:b,twice,gradient:grad}=g;
  if (!/^#[0-9a-f]{6}$/i.test(paint)) paint='#ef321a';
  const rgb=parseInt(paint.slice(1),16);
  const stripe=(((rgb>>16)*.3+((rgb>>8)&255)*.55+(rgb&255)*.15)>199) ? '#10203c' : snow;
  const windowTint=grad(blueGlass,-80,80);
  const alloy=grad(carbon,-100,100);
  const lit=grad(shade,-110,110);
  // Diffuser, tires, side skirts and front splitter.
  p('M -216 -78 L -196 -84 L -192 -105 L -91 -106 L -83 -108 L 82 -108 L 102 -104 L 185 -104 Q 229 -95 229 -38 L 229 38 Q 229 95 185 104 L 102 104 L 82 108 L -83 108 L -91 106 L -192 105 L -196 84 L -216 78 L -225 65 L -225 -65 Z',ink);
  twice(()=>{
    b(-180,-113,75,21,6,'#0b111a'); b(102,-113,76,21,6,'#0b111a');
    b(-172,-112,57,2,1,'#526173'); b(111,-112,58,2,1,'#526173');
    b(-76,-106,146,4,1,'#454e5c');
  });
  p(hull,paint,ink,3);
  twice(()=>{
    p('M -202 -86 L -132 -103 L -81 -98 L -110 -84 L -178 -74 Z','#fff4df42');
    p('M -90 -93 L -65 -88 L 71 -90 L 85 -96 L 68 -83 L -65 -82 Z','#420a253b');
    p('M 92 -95 L 116 -105 L 162 -104 L 180 -96 L 126 -93 L 95 -77 Z','#ffffff67');
    p('M -130 -94 L -101 -100 L -77 -86 L -61 -81 L -89 -80 Z',ink);
    p('M 111 -69 L 152 -81 L 199 -70 L 170 -71 L 119 -59 Z','#0d142638');
    p('M 126 -39 L 145 -61 L 159 -57 L 152 -40 Z','#51182a66');
    p('M 127 -40 L 145 -56 L 152 -54 L 144 -40 Z',ink);
    p('M 154 -39 L 163 -52 L 168 -50 L 164 -39 Z',ink);
    // Twin racing stripes continue across hood, roof and rear.
    b(-214,-31,432,25,0,stripe);
    b(-209,-36,419,2,0,stripe);
  });
  p(hull,lit);
  // Flush glazing, quarter windows, cross bars and windshield.
  p(glass,'#08121f',paint,5);
  twice(()=>{
    p('M -98 -72 L -69 -81 L 52 -81 L 89 -76 L 24 -57 L -56 -58 Z',ink);
    p('M -85 -70 L -60 -77 L 50 -77 L 71 -74 L 14 -62 L -50 -62 Z','#254661');
    p('M -64 -76 L 50 -76 L 3 -71 L -71 -70 Z','#8fcae5a0');
    p('M -44 -61 L -42 -78 L -33 -78 L -31 -60 Z',ink);
    p('M 44 -78 L 60 -89 L 51 -101 L 43 -94 L 48 -89 L 36 -79 Z',ink);
    p('M 48 -95 Q 38 -105 41 -114 L 51 -114 Q 63 -108 57 -91 Z',paint,ink,2.5);
    p('M 46 -111 L 50 -111 L 55 -103 L 50 -105 Z',snow);
  });
  p('M -118 -62 L -67 -50 Q -74 0 -67 50 L -118 62 Q -131 0 -118 -62 Z',windowTint,'#5d8597',2);
  for (let x=-111;x<=-79;x+=10) {
    const h=50-(x+111)*.23;
    p('M '+x+' '+(-h)+' q -7 '+h+' 0 '+(2*h),'none',ink,4);
  }
  p('M 31 -53 L 90 -70 Q 110 0 90 70 L 31 53 Q 40 0 31 -53 Z',windowTint,'#57768a',2);
  p('M 40 -46 L 88 -60 Q 94 -43 95 -25 L 93 -9 L 42 23 Z','#a3dbef28');
  p('M 45 24 L 96 -7 L 96 0 L 44 31 Z','#d8effa2b');
  p('M 86 -65 Q 104 0 86 65','none','#9cdaff91',3);
  p('M 39 28 L 89 12 L 56 39','none',ink,2);
  p('M -68 -53 L -43 -59 L 23 -58 Q 37 0 23 58 L -43 59 L -68 53 Q -78 0 -68 -53 Z',paint,'#040f1e',3);
  twice(()=>b(-66,-31,90,25,0,stripe));
  p('M -68 -53 L -43 -59 L 23 -58 Q 37 0 23 58 L -43 59 L -68 53 Q -78 0 -68 -53 Z',lit);
  b(-56,-38,72,76,12,'#0b1321',snow,3);
  g.number(num);
  twice(()=>{
    // Recessed headlights with a pair of light blades.
    p('M 156 -90 L 191 -91 Q 207 -78 209 -47 L 192 -44 L 184 -61 Z',ink);
    p('M 165 -86 L 189 -86 L 200 -65 L 191 -65 Z','#87c4e8');
    p('M 173 -85 L 190 -84 L 200 -57 L 195 -55 L 186 -78 Z',snow);
    p('M 172 -76 L 182 -75 L 193 -55 L 188 -56 Z',snow);
    p('M 215 -39 Q 222 0 217 13 L 205 9 L 205 -29 Z',ink);
    p('M -218 -77 L -200 -90 L -198 -43 L -214 -38 Z',ink);
    p('M -215 -76 L -207 -82 L -205 -48 L -213 -46 Z', brake?'#ff3427':'#a20919');
    if(brake){
      b(-226,-87,26,51,11,'#ff180642');
      b(-218,-78,8,33,3,'#ffdf9f');
    }
    // Twin rear wing stanchions.
    b(-212,-56,43,11,3,ink);
    b(-189,-54,16,3,1,'#667482');
  });
  p('M -215 -86 Q -232 0 -215 86 L -193 86 Q -205 0 -193 -86 Z',alloy,ink,3);
  p('M -212 -83 Q -226 0 -212 83','none','#7e91a0',3);
  twice(()=>{
    b(-224,-96,37,12,3,ink);
    b(-225,-81,12,41,4,ink);
    b(-224,-79,8,37,3,brake?'#ff3020':'#b6151c');
    if(brake){
      b(-232,-83,24,46,9,'#ff20094d');
      b(-225,-78,7,33,3,'#ffc8a0');
    }
  });
  if(brake) {
    b(-228,-24,8,48,3,'#ff2317');
    b(-227,-21,4,42,1,'#ffeedc');
  }
}

export function drawCar(ctx,color,number,braking=false) {
  ctx.save();ctx.scale(.1,.1);
  const path=(d,fill,stroke,w)=>{
    const edge=new Path2D(d);
    if(fill!=='none'){ctx.fillStyle=fill;ctx.fill(edge)}
    if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke(edge)}
  };
  const box=(x,y,w,h,r,fill,stroke,sw)=>{
    ctx.beginPath();if(r&&ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);
    ctx.fillStyle=fill;ctx.fill();
    if(stroke){ctx.lineWidth=sw;ctx.strokeStyle=stroke;ctx.stroke()}
  };
  ctx.save();
  ctx.translate(4,6);
  path(hull,'rgba(5,10,18,.35)');
  ctx.restore();
  render({
    path,box,twice(fn){fn();ctx.save();ctx.scale(1,-1);fn();ctx.restore()},
    gradient(stops,y,z){const g=ctx.createLinearGradient(0,y,0,z);for(const [p,c] of stops)g.addColorStop(p,c);return g},
    number(n){
      ctx.save();ctx.translate(-20,0);ctx.rotate(Math.PI*.5);
      ctx.fillStyle=snow;ctx.font='italic 900 52px Arial, sans-serif';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(String(n),-1,3,64);
      ctx.restore();
    }
  },color,number,braking);
  ctx.restore();
}

export function carIcon(color='#ef321a') {
  let shapes='',defs='',id=0;
  const style=(fill,stroke,sw)=>' fill="'+fill+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+sw+'"':'')+'/>';
  render({
    path(d,...s){shapes+='<path d="'+d+'"'+style(...s)},
    box(x,y,w,h,r,...s){shapes+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"'+style(...s)},
    twice(fn){fn();shapes+='<g transform="scale(1,-1)">';fn();shapes+='</g>'},
    gradient(stops,y,z){
      const name='g'+id++;
      defs+='<linearGradient id="'+name+'" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="'+y+'" y2="'+z+'">';
      for (const [p,c] of stops)defs+='<stop offset="'+p+'" stop-color="'+c.slice(0,7)+'" stop-opacity="'+(c.length===9?parseInt(c.slice(7),16)/255:1)+'"/>';
      defs+='</linearGradient>';return 'url(#'+name+')';
    },
    number(){shapes+='<path d="M -48 -15 L -2 3 L -2 -22 L 10 -22 L 10 20 L 1 20 L -48 1 Z" fill="white"/>'}
  },color,7,false);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>'+defs+'</defs><rect width="512" height="512" rx="104" fill="#101e31"/><path d="M70 39v434M442 39v434" stroke="#435266" stroke-dasharray="62 46" stroke-width="9"/><g transform="translate(256 256) rotate(-90)">'+shapes+'</g></svg>';
}
