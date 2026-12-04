import { SIMULATION } from './config.js';
import { closestIce, openExpedition } from './world.js';
import { advanceFlight } from './ship.js';
import { bindControls } from './input.js';
import { createFlightDisplay } from './render.js';
import { assembleHUD } from './hud.js';
import { flightAudio } from './audio.js';
import { composeShot } from './shots.js';

const address=new URLSearchParams(location.search);
const requested=address.get('seed');
let sector=/^\d+$/.test(requested || '')?Number(requested)>>>0:SIMULATION.defaultSeed;
let flight=openExpedition(sector);
let frozen=composeShot(flight,address.get('shot'));
let reserve=0, previousTime=null, titleTime=0;
const display=createFlightDisplay(document.getElementById('viewport'));
const hud=assembleHUD(), sound=flightAudio();

function resizeBridge() {
  const frame=document.getElementById('instrument');
  const scale=Math.min(1,window.innerWidth/1030,window.innerHeight/670);
  frame.style.width=window.innerWidth/scale+'px';
  frame.style.height=window.innerHeight/scale+'px';
  frame.style.transform='scale('+scale+')';
  display.resize();
  paint();
}
function paint() {
  hud.draw(flight,sound.muted);
  display.draw(flight,flight.screen==='title'?titleTime:flight.elapsed);
}
function switchView(next) {
  flight.screen=next;
  reserve=0;
  controls.reset();
  if (next!=='flight') sound.rumble(0,0);
}
function begin() {
  flight=openExpedition(sector);
  switchView('flight');
}
function command(action,value) {
  if (action==='mute') { sound.toggle(); hud.draw(flight,sound.muted); return; }
  const current=flight.screen;
  if (action==='point') {
    if (current==='chart') {
      const id=display.pickChart(value);
      if (id) { flight.targetId=id; paint(); }
    }
    return;
  }
  frozen=false;
  if (action==='chart') {
    if (current==='chart') switchView(flight.chartOrigin);
    else { flight.chartOrigin=current; switchView('chart'); }
  } else if (action==='target' && current==='chart') flight.targetId=value;
  else if (action==='ice' && current==='chart') {
    const belt=closestIce(flight);
    if (belt) flight.targetId=belt.id;
  } else if (current==='chart' && ['previousContact','nextContact'].includes(action)) {
    const contacts=[flight.system.station,...flight.system.planets];
    const position=contacts.findIndex(p=>p.id===flight.targetId);
    const index=(position+(action==='nextContact'?1:-1)+contacts.length)%contacts.length;
    flight.targetId=contacts[index].id;
  } else if (action==='confirm' && current==='chart') switchView(flight.chartOrigin);
  else if (action==='home' && (current==='chart' || current==='flight')) flight.targetId='home';
  else if (action==='deck') {
    if (current==='chart') switchView(flight.chartOrigin);
    else if (current==='title' || current==='end') begin();
    else if (current==='pause') switchView('flight');
  } else if (action==='escape' && current==='chart') switchView(flight.chartOrigin);
  else if (['pause','escape','resume'].includes(action)) {
    if (current==='flight') switchView('pause');
    else if (current==='pause') switchView('flight');
  } else if (current==='title' && ['confirm','start','space'].includes(action)) begin();
  else if (current==='end' && ['confirm','restart'].includes(action)) begin();
  else if (action==='new' && current==='title') {
    sector=(sector+1)>>>0; flight=openExpedition(sector); titleTime=0;
  }
}
const controls=bindControls(document.getElementById('viewport'),command,sound.unlock);
function frame(timestamp) {
  const dt=previousTime===null?0:Math.min(SIMULATION.maxFrame,(timestamp-previousTime)/1000);
  previousTime=timestamp;
  if (!frozen) {
    if (flight.screen==='flight') {
      const input=controls.flight(p=>display.aimAt(flight,p));
      reserve+=dt;
      while (reserve>=SIMULATION.step && flight.screen==='flight') {
        advanceFlight(flight,input,SIMULATION.step);
        controls.pulseTaken();
        reserve-=SIMULATION.step;
      }
      for (const effect of flight.sounds.splice(0)) sound.play(effect);
      sound.rumble(flight.screen==='flight'?flight.ship.thrust:0,Math.hypot(flight.ship.vx,flight.ship.vy));
    } else if (flight.screen==='title') titleTime+=dt;
    paint();
  }
  window.requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden && flight.screen==='flight' && !frozen) switchView('pause');
  previousTime=null;
});
window.addEventListener('resize',resizeBridge);
resizeBridge();
window.requestAnimationFrame(()=>{
  paint();
  window.requestAnimationFrame(()=>{
    paint();
    window.__shotReady=true;
    window.requestAnimationFrame(frame);
  });
});
