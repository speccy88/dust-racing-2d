// SPDX-License-Identifier: GPL-3.0-or-later
// Instanced world-space quads for the circuit, tyre marks, particles and cars.
import {paint,sprites,W,H,terrainColor,usesLights} from './artwork.js'
import {clamp,wrap} from './race.js'
import {signSites} from './island.js'
const shader=`
struct View { center:vec2f, resolution:vec2f, cosine:f32, sine:f32, zoom:f32, lead:f32, time:f32, night:f32, speed:f32, pad:f32 }
@group(0) @binding(0) var<uniform> v:View;
@group(0) @binding(1) var smp:sampler;
@group(0) @binding(2) var track:texture_2d<f32>;
@group(0) @binding(3) var sprites:texture_2d<f32>;
struct Vary { @builtin(position) pos:vec4f, @location(0) uv:vec2f,@location(1) world:vec2f,@location(2) params:vec2f }
@vertex fn vs(@builtin(vertex_index) i:u32,@location(0) xywh:vec4f,@location(1) data:vec4f) -> Vary {
 let quad = array<vec2f,6>(vec2f(0,0),vec2f(1,0),vec2f(0,1),vec2f(0,1),vec2f(1,0),vec2f(1,1));
 let uv=quad[i]; let q=(uv-.5)*xywh.zw;
 let r=vec2f(cos(data.x),sin(data.x));
 let world=xywh.xy+q.x*r+q.y*vec2f(-r.y,r.x);
 let rel=world-v.center;
 let screen=(vec2f(v.cosine,v.sine)*rel.x+vec2f(-v.sine,v.cosine)*rel.y)*v.zoom/v.resolution;
 var o:Vary;
 o.pos=vec4f(screen.x*2.,-screen.y*2.-v.lead,0.,1.);
 o.world=world; o.params=data.yz;
 o.uv=(uv+vec2f(data.y%4.,floor(data.y/4.)))*.25;
 return o;
}
@fragment fn fs(i:Vary)->@location(0) vec4f{
 let uv=i.pos.xy/v.resolution;
 let texUV=i.world/vec2f(2800.,1960.);
 let asphalt=textureSampleLevel(track,smp,texUV,0.);
 let obj=textureSampleLevel(sprites,smp,i.uv,0.);
 var col=asphalt.rgb;
 var alpha=1.;
 let ray=(uv-vec2f(.5,.5+v.lead*.5))*v.resolution/v.zoom;
 if(i.params.x<0.){
  // Animated cloud shadows in daylight and a pair of diverging headlamp beams after dark.
  let cloud=.5+.5*sin(i.world.x*.006+v.time*.29+sin(i.world.y*.008-v.time*.12));
  col*=vec3f(1.04,1.015,.99)-.117*smoothstep(.2,.94,cloud)*(1.-v.night);
  let beam=1.-smoothstep(.22,.55,abs(ray.x)/(max(-ray.y,0.)+31.));
  let lamps=beam*smoothstep(0.,35.,-ray.y)*(1.-smoothstep(50.,340.,-ray.y))*v.night;
  col+=vec3f(.46,.49,.55)*lamps;
  let rad=length(uv-.5);
  let blur=smoothstep(.31,.65,rad)*v.speed*.23;
  col=mix(col,textureSampleLevel(track,smp,texUV-(i.world-v.center)*.000005,0.).rgb,blur);
  col*=1.-.32*smoothstep(.32,.74,rad);
 }else{
  alpha=obj.a*i.params.y;
  col=obj.rgb;
 }
 return vec4f(col,alpha);
}`
export async function createRenderer(layer,report){
 let gpu=null,device,ctx,soft,scene,atlas,cam,group,pipe,ubo,instances,lost=false;
 const buf=new Float32Array(1024*8);let n=0;
 const add=(x,y,w,h,a,k,alpha=1)=>{if(n>=1024)return;const i=n++*8;buf[i]=x;buf[i+1]=y;buf[i+2]=w;buf[i+3]=h;buf[i+4]=a;buf[i+5]=k;buf[i+6]=alpha};
 const fallback=()=>{if(soft)return;gpu=null;soft=document.createElement('canvas');layer.replaceChildren(soft);ctx=soft.getContext('2d',{alpha:false});report('Canvas 2D')};
 function texture(source){
  const tex=device.createTexture({size:[source.width,source.height],format:'rgba8unorm',usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});
  device.queue.copyExternalImageToTexture({source},{texture:tex},[source.width,source.height]);return tex
 }
 const buffer=(size,flags)=>device.createBuffer({size,usage:flags|GPUBufferUsage.COPY_DST});
 let gpuMap,gpuAtlas;
 try{
  const adapter=await navigator.gpu?.requestAdapter();if(!adapter)throw Error("WebGPU indisponible")
  device=await adapter.requestDevice();device.lost.then(()=>{lost=true;fallback()});
  device.addEventListener('uncapturederror',e=>{console.warn(e.error);fallback()});
  const format=navigator.gpu.getPreferredCanvasFormat(),mod=device.createShaderModule({code:shader});
  pipe=await device.createRenderPipelineAsync({layout:'auto',vertex:{module:mod,entryPoint:'vs',buffers:[{arrayStride:32,stepMode:'instance',attributes:[0,1].map(i=>({shaderLocation:i,offset:i*16,format:'float32x4'}))}]},
   fragment:{module:mod,entryPoint:'fs',targets:[{format,blend:{color:{srcFactor:'src-alpha',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}}}]}});
  ubo=buffer(48,GPUBufferUsage.UNIFORM);instances=buffer(buf.byteLength,GPUBufferUsage.VERTEX);
  if(!lost&&!soft){gpu=document.createElement('canvas');layer.replaceChildren(gpu);ctx=gpu.getContext('webgpu');ctx.configure({device,format,alphaMode:'opaque'});report('WebGPU')}
 }catch(e){console.info(e);fallback()}
 function load(t,images){
  if(scene?.id!==t.id){
   const changeCars=!scene||scene.moke!==!!t.moke;
   const old=scene;scene={id:t.id,moke:!!t.moke,map:paint(t),signs:signSites(t)};
   if(old){old.map.width=old.map.height=1}
   if(changeCars){
    atlas=sprites(!!t.moke,images);
    gpuAtlas?.destroy();gpuAtlas=null;
   }
   if(gpu)try{
    gpuMap?.destroy();gpuMap=texture(scene.map);gpuAtlas??=texture(atlas);
    const sampler=device.createSampler({minFilter:'linear',magFilter:'linear',addressModeU:'mirror-repeat',addressModeV:'mirror-repeat'});
    group=device.createBindGroup({layout:pipe.getBindGroupLayout(0),entries:[{buffer:ubo},sampler,gpuMap.createView(),gpuAtlas.createView()].map((resource,binding)=>({binding,resource}))})
   }catch(e){console.warn(e);fallback()}
  }
  cam=undefined;dust.length=marks.length=0
 }
 const dust=[],marks=[];
 function fx(t,cars,dt){
  for(let c of cars){
   const grass=Math.abs(c.side)>t.width,slip=Math.abs(c.slip)>39||c.braking;
   if(c.speed>(t.moke?36:78)&&(t.moke||grass||slip)&&dt>0){
    for(let i of [-1,1]){
     const x=c.x-16*Math.cos(c.a)-i*8*Math.sin(c.a),y=c.y-16*Math.sin(c.a)+i*8*Math.cos(c.a);
     if(!grass&&(!t.moke||slip))marks.push({x,y,a:c.a,ttl:2.5});
     if(Math.random()<.63)dust.push({x,y,dx:Math.random()*36-18,dy:Math.random()*36-18,ttl:.46,k:grass||t.moke?13:12})
    }
   }
  }
  if(marks.length>540)marks.splice(0,marks.length-540);
  if(dust.length>235)dust.splice(0,dust.length-235);
  for(let m of marks){m.ttl-=dt;add(m.x,m.y,27,5,m.a,14,m.ttl*.22)}
  for(let p of dust){p.ttl-=dt;p.x+=p.dx*dt;p.y+=p.dy*dt;const z=40-p.ttl*61;add(p.x,p.y,z*2,z,0,p.k,p.ttl*.94)}
  while(marks[0]?.ttl<=0)marks.shift();while(dust[0]?.ttl<=0)dust.shift()
 }
 function draw(t,cars,time,dt,chase){
  n=0;let c=cars[0],el=gpu||soft;
  let scale=Math.min(2,devicePixelRatio,Math.sqrt(3000000/(innerWidth*innerHeight))),w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale);
  if(el.width!==w||el.height!==h){el.width=w;el.height=h}
  let speed=clamp(c.speed/430,0,1),a=chase?-c.a-Math.PI/2:0;
  cam??={a};cam.a+=wrap(a-cam.a)*(1-Math.exp(-dt*10));
  const co=Math.cos(cam.a),si=Math.sin(cam.a),z=(t.moke?1.12:1)*Math.max(h/820,w/1180,Math.min(h/530,w/630))/(1+speed*.15),lead=chase?.265:0;
  let x=c.x+(chase?0:c.vx*.18),y=c.y+(chase?0:c.vy*.18);
  add(W/2,H/2,W+1700,H+1700,0,-1);
  // Camera-facing landmarks remain upright during turns in either view.
  for(const p of scene.signs)add(p.x,p.y,p.width,p.width/3,-cam.a,p.slot);
  fx(t,cars,dt);
  for(let car of cars)add(car.x,car.y,64,32,car.a,car.i+(car.braking?6:0),car.ghost?.56:1)
  if(gpu){
   device.queue.writeBuffer(ubo,0,new Float32Array([x,y,w,h,co,si,z,lead,time,usesLights(t)&&chase?1:0,speed,0]));
   device.queue.writeBuffer(instances,0,buf,0,n*8);
   const e=device.createCommandEncoder(),pass=e.beginRenderPass({colorAttachments:[{view:ctx.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[.06,.09,.13,1]}]});
   pass.setPipeline(pipe);pass.setVertexBuffer(0,instances);pass.setBindGroup(0,group);pass.draw(6,n);pass.end();device.queue.submit([e.finish()])
  }else{
   ctx.fillStyle=terrainColor(t);ctx.fillRect(0,0,w,h);ctx.save();ctx.translate(w/2,h*(1+lead)/2);ctx.scale(z,z);ctx.rotate(cam.a);ctx.translate(-x,-y);
   ctx.drawImage(scene.map,0,0);
   if(usesLights(t)&&chase){
    ctx.save();ctx.translate(x,y);ctx.rotate(c.a);
    const g=ctx.createRadialGradient(0,0,15,0,0,312);g.addColorStop(0,'#def6ff8c');g.addColorStop(1,'#d9f6ff00');
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(12,-12);ctx.lineTo(320,-140);ctx.lineTo(320,140);ctx.lineTo(12,12);ctx.fill();ctx.restore()
   }
   const tw=atlas.width/4,th=atlas.height/4;
   for(let i=8;i<n*8;i+=8){
    let k=buf[i+5];ctx.save();ctx.translate(buf[i],buf[i+1]);ctx.rotate(buf[i+4]);ctx.globalAlpha=clamp(buf[i+6],0,1);
    ctx.drawImage(atlas,k%4*tw,Math.floor(k/4)*th,tw,th,-buf[i+2]/2,-buf[i+3]/2,buf[i+2],buf[i+3]);ctx.restore()
   }
   ctx.restore()
  }
 }
 return {load,draw}
}
