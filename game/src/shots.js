import { settleMission, surveyPlanet } from './discoveries.js';
import { bankAtStation, exhaustParticle } from './ship.js';

export function composeShot(state, name) {
  if (!['survey','chart','end'].includes(name)) return false;
  const planets=state.system.planets, giant=planets.find(p=>p.kind==='giant'), port=state.system.station;
  function travel(x,y,second) {
    state.ship.fuel=Math.max(1,state.ship.fuel-Math.hypot(x-state.ship.x,y-state.ship.y)*0.0065);
    state.ship.x=x; state.ship.y=y;
    state.remaining-=second-state.elapsed;
    state.elapsed=second;
  }
  function visit(p,second) {
    travel(p.x+100,p.y+85,second);
    surveyPlanet(state,p);
  }
  function dock(second) {
    travel(port.x,port.y,second);
    bankAtStation(state);
  }
  visit(planets[0],18); visit(planets[1],37); dock(54);
  visit(planets[2],77); visit(giant,106);
  const s=state.ship;
  Object.assign(s,{x:giant.x+248,y:giant.y+95,vx:84,vy:-28,angle:-0.39,thrust:1,fuel:68,docked:false});
  state.camera={x:giant.x+95,y:giant.y+10};
  state.pulses=[{x:s.x-21,y:s.y+8,r:158,hits:new Set([giant.id])}];
  state.cooldown=2.1;
  state.particles=Array.from({length:33},(_,i)=>exhaustParticle(state,i/48));
  state.banner.age=0.9;
  state.targetId=state.richId || planets.at(-1).id;
  for (const p of planets) if (p.orbit<7) p.known=true;
  for (const belt of state.system.belts.slice(0,3)) belt.known=true;
  state.screen=name==='chart'?'chart':'flight';
  state.chartOrigin='flight';
  if (name==='end') {
    visit(planets[3],135); visit(planets[5],162); visit(planets[7],192);
    dock(225); visit(planets.at(-1),263);
    state.elapsed+=state.remaining; state.remaining=0; s.docked=false;
    settleMission(state,'clock');
  }
  state.sounds.length=0;
  return true;
}
