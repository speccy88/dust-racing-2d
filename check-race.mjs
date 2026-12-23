import {init,step} from './dist/physics.js';
import {grid,makeTrack,simulate,recover} from './dist/race.js';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
await init(readFileSync('./dist/physics.wasm'));
for (const level of [.87,1,1.13]) for(let id=0;id<3;id++){
 const t=makeTrack(id),cars=grid(t),r={time:0,laps:3,level}
 for(let k=0;k<60*160;k++){
   simulate(t,cars,r,{test:true})
   for(const c of cars)assert(Number.isFinite(c.s)&&Number.isFinite(c.x))
   if(cars.every(c=>c.time))break
 }
 console.log(t.name,level,cars.map(c=>c.time.toFixed(1)).join(' '))
 assert(cars.every(c=>c.time>25 && c.time<160))
 assert.equal(new Set(cars.map(c=>c.rank)).size,6)
 const me=grid(t)[0]; recover(t,me);assert.equal(me.speed,0)
 const solo={time:0,laps:1};me.s=t.length-1;Object.assign(me,t.at(me.s),{vx:130});
 simulate(t,[me],solo,{gas:1,brake:0,steer:0});assert(me.time>0&&me.rank===1)
}
