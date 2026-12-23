// SPDX-License-Identifier: GPL-3.0-or-later
import {init} from './dist/physics.js';
import {tracks,grid,makeTrack,simulate,recover} from './dist/race.js';
import {signSites} from './dist/island.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
await init(readFileSync('./dist/physics.wasm'));
assert.equal(tracks.length,13);
assert.deepEqual(tracks.slice(0,3).map(t=>t.name),['Canyon rouge','Lac Boréal','Port de nuit']);
assert.ok(tracks[12].moke);
for(let id=0;id<12;id++)assert.deepEqual(signSites(makeTrack(id)),[]);
const island=makeTrack(12),landmarkArt=signSites(island);
assert.deepEqual(landmarkArt.map(s=>s.name),['Anegada','Cow Wreck Beach']);
assert.deepEqual(landmarkArt.map(s=>s.slot),[12,15]);
for(const {file,x,y,width} of landmarkArt){
 const data=readFileSync(new URL('./dist/'+file,import.meta.url));
 assert.equal(data.toString('ascii',8,12),'WEBP');
 // Allow all camera angles and half a centreline sample of uncertainty.
 assert(island.nearest(x,y).dist-Math.hypot(width/2,width/6)-island.ds/2>island.width)
}
for (const level of [.87,1,1.13]) for(let id=0;id<tracks.length;id++){
 const t=makeTrack(id),cars=grid(t),r={time:0,laps:3,level};
 for(let k=0;k<60*190;k++){
   simulate(t,cars,r,{test:true});
   for(const c of cars)assert(Number.isFinite(c.s)&&Number.isFinite(c.x)&&Number.isFinite(c.y));
   if(cars.every(c=>c.time))break;
 }
 console.log(t.name,level,cars.map(c=>c.time.toFixed(1)).join(' '));
 assert(cars.every(c=>c.time>25 && c.time<190 && c.lap===3 && Number.isFinite(c.best)));
 assert.equal(new Set(cars.map(c=>c.rank)).size,6);
 if(level!==1)continue;
 const me=grid(t)[0],solo={time:0,laps:1};
 recover(t,me);assert.equal(me.speed,0);
 for(let k=0;k<60*75&&!me.time;k++)simulate(t,[me],solo,{test:true});
 assert(me.time>0&&me.rank===1&&me.lap===1);
 if(t.moke){
  assert.equal(t.landmarks.length,10);
  for(const [i,p] of t.landmarks.entries()){
   const [x,y]=t.nodes[t.places[i][0]],q=t.at(p.s);
   assert(Math.hypot(x-q.x,y-q.y)<2);
  }
  // Maintain a straight heading on sand to check the Moke's terminal speed.
  const straight=grid(t)[0],trial={time:0,laps:1};
  for(let k=0;k<600;k++){
   Object.assign(straight,t.at(0),{s:0,side:0});
   simulate(t,[straight],trial,{steer:0,gas:1,brake:0});
  }
  assert(straight.speed*.442>97 && straight.speed*.442<103);
 }
}
