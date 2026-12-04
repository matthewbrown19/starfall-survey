import { FLIGHT, REWARDS, SIMULATION, clockText, pad } from './config.js';
import { closestIce, targetOf } from './world.js';
import { courseEstimate } from './ship.js';

const paths = {
  crest: '<ellipse cx="12" cy="12" rx="11" ry="4.3" transform="rotate(-42 12 12)"/><path d="m12 1.8 1.7 7 5 3.2-5.3 1.1-2.1 8-1.7-7-5.6-2.8 5.8-1.6Z" fill="currentColor" stroke-width=".5"/><circle cx="19.7" cy="4.5" r="1.4" fill="currentColor"/>',
  ship: '<path d="m21 3-6 18-4.3-7.7L3 9z"/><path d="m10.7 13.3 6.5-6.5"/>',
  orbits: '<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-34 12 12)"/><circle cx="12" cy="12" r="5.2"/><circle cx="19" cy="6.5" r="1.4" fill="currentColor"/>',
  telemetry: '<path d="M2 14h4l3-9 4 15 3.5-11 2 5H22"/>',
  clock: '<circle cx="12" cy="13" r="8"/><path d="M12 8v5l3 2M9 2h6"/>',
  log: '<path d="M6 3h13v18H6zM3 6h5M3 11h5M3 16h5M10 8h6M10 12h5"/>',
  bank: '<path d="M4 8h16v12H4zM3 4h18v4H3zM9 12h6"/>',
  bearing: '<path d="m21 12-16-6 4 6-4 6z" fill="currentColor" stroke-width=".6"/>',
  route: '<circle cx="5" cy="18" r="2.3"/><circle cx="19" cy="6" r="2.3"/><path d="M7 17c11 0-4-10 10-10"/>',
  specimen: '<path d="m3 9 5-5h8l5 5-9 12zM3 9h18M8 4l4 17 4-17"/>',
  chart: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>',
  dock: '<path d="M3 9h5v6H3zm13 0h5v6h-5zM8 12h8"/><circle cx="12" cy="12" r="4"/>',
  cache: '<path d="M5 4h11v16H5zM7 7h7M17 7l3 3v6a2 2 0 0 0 2 2"/>',
  warning: '<path d="m12 3 10 18H2zM12 9v5M12 17h.01"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
  play: '<path d="m8 4 11 8-11 8z" fill="currentColor"/>',
  sound: '<path d="M3 10h4l5-5v14l-5-5H3zM15 8a5 5 0 0 1 0 8M18 5a9 9 0 0 1 0 14"/>',
  silent: '<path d="M3 10h4l5-5v14l-5-5H3zM16 9l5 6m0-6-5 6"/>',
  arrow: '<path d="M3 12h17M14 6l6 6-6 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  cycle: '<path d="M4 10a8 8 0 0 1 14-4l2 2m0-5v5h-5M20 14a8 8 0 0 1-14 4l-2-2m0 5v-5h5"/>',
  spark: '<path d="m12 2 2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z"/>'
};
function icon(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[name]+'</svg>';
}
const id = name => document.getElementById(name);
const number = n => n.toLocaleString('en-US');
const sectorCode = state => 'S–'+pad(state.system.seed,4);
const distanceTo = (state,p) => Math.round(Math.hypot(p.x-state.ship.x,p.y-state.ship.y));
const rangeText = d => d>=1000?(d/1000).toFixed(2)+' ku':d+' u';
const contactName = p => p.known===false?'Orbit '+pad(p.orbit):p.name;
const selectedIcon = kind => ({dock:'dock',cache:'cache',warning:'warning',chart:'chart',relic:'specimen'})[kind] || 'spark';
const allKeys = {
  flight:[['WASD','Thrust'],['Shift','Brake'],['Space','Scan'],['E','Mine'],['M','Chart'],['H','Home'],['P','Pause']],
  title:[['WASD / ↑↓←→','Thrust'],['Mouse','Aim'],['Shift','Brake'],['Space','Scan'],['E','Mine'],['M','Chart']],
  chart:[['Click / ↑↓','Set waypoint'],['H','Plot home'],['Enter / M','Close chart']],
  pause:[['P / Esc','Resume'],['M','Chart'],['V','Mute']],
  end:[['R','Fly again'],['Scroll','Read archive'],['M','Review chart']]
};

function makeSeal(tier) {
  let ticks='';
  for (let i=0;i<64;i++) {
    const a=i*Math.PI/32, inner=i%4===0?42:44;
    ticks+='<path d="M'+(54+inner*Math.cos(a))+' '+(54+inner*Math.sin(a))+'L'+(54+47*Math.cos(a))+' '+(54+47*Math.sin(a))+'"/>';
  }
  const stars=Array.from({length:tier},(_,i)=>'<circle cx="'+(54+(i-(tier-1)/2)*6)+'" cy="80" r="1.1" fill="currentColor"/>').join('');
  return '<svg viewBox="0 0 108 108" fill="none" stroke="currentColor" stroke-width=".7" aria-hidden="true"><circle cx="54" cy="54" r="50"/><circle cx="54" cy="54" r="39"/>'+ticks+'<g transform="translate(54 52) rotate(-32)"><ellipse rx="34" ry="10"/><ellipse rx="34" ry="12" stroke-opacity=".5"/></g><path d="m54 23 4.6 22 14 8-14.8 3.2L52 76l-3.4-19.3-12-5L49.7 46z" fill="currentColor"/><path d="m54 28-1.5 23-12 .6 12 3-1 14 4-15 11.5-1.7L56.5 49Z" fill="#24303a" stroke="none"/>'+stars+'</svg>';
}

export function assembleHUD() {
  document.querySelectorAll('[data-icon]').forEach(node=>{ node.innerHTML=icon(node.dataset.icon); });
  let lastScreen='', lastLog=-1, lastSeed=-1, lastSound, rosterKey='', lastBanner, lastReport;
  const previous=new Map();
  function textAt(key,value) {
    if (previous.get(key)===value) return;
    id(key).textContent=value; previous.set(key,value);
  }
  function setGauge(key,percent) {
    const value=percent.toFixed(3);
    if (previous.get(key)===value) return;
    id(key).style.transform='scaleX('+value+')'; previous.set(key,value);
  }
  function showRoster(state) {
    const all=[state.system.station,...state.system.planets];
    id('roster').innerHTML=all.map(p=>{
      const home=p.id==='home', rich=p.id===state.richId;
      const dot=p.known===false?'':'background:'+(p.color || '#93d6c5')+';border-color:transparent';
      const marker=rich?'spark':p.warned?'warning':p.surveyed?'check':home?'dock':'';
      return '<button class="roster-row '+(p.id===state.targetId?'active':'')+'" data-action="target" data-id="'+p.id+'" aria-pressed="'+(p.id===state.targetId)+'"><span class="roster-no">'+(home?'⌂':pad(p.orbit))+'</span><i class="roster-dot" style="'+dot+'"></i><span class="roster-name">'+contactName(p)+'</span><span class="roster-val">'+(home?'PORT':p.value+' D')+'</span>'+(marker?'<span data-icon="'+marker+'" class="'+(rich?'rich':'')+'">'+icon(marker)+'</span>':'')+'</button>';
    }).join('');
    const t=targetOf(state), home=t.id==='home';
    const info=t.kind==='belt'?Math.ceil(t.stock)+' u of fuel available. Brake near a rock and hold E to extract.':
      home?'Brake inside the docking ring to bank Data and refuel.':
      (t.warned?'Ion front. Survey costs '+REWARDS.stormDelay+' seconds.':
      (t.id===state.richId?'Chart fragment confirms the richest unvisited signal.':
      (t.surveyed?'Survey complete. All findings entered in the archive.':(t.known?t.className:'Unclassified contact')+' · Expected yield '+t.value+' Data.')));
    const plan=courseEstimate(state,t), low=plan.total>state.ship.fuel;
    const cost='<div class="route-fuel '+(low?'short':'')+'"><span>Fuel to target</span><b>~'+plan.outbound+' u</b><span>Target to port</span><b>~'+plan.homeward+' u</b></div>';
    id('contact-detail').innerHTML='<div class="contact-line">Waypoint · '+rangeText(distanceTo(state,t))+'</div><h3>'+contactName(t)+'</h3><p class="contact-info">'+info+'</p>'+cost+'<div class="route-note">'+(low?'Short on fuel. Coast or mine en route.':'Estimates assume continuous thrust.')+'</div>';
  }
  function showReport(state) {
    const {report,system}=state;
    textAt('reason',({clock:'Survey window closed',adrift:'Fuel depleted · ship adrift',complete:'Every world surveyed and banked'})[state.reason]+'  /  '+system.name+' · '+sectorCode(state));
    textAt('rank-title',report.rank); textAt('rank-tier','GRADE '+pad(report.tier)+' / 05');
    id('rank-seal').innerHTML=makeSeal(report.tier);
    const figures=[[number(report.credited),'Data credited'],[state.visits.length+' / '+system.planets.length,'Worlds surveyed'],[state.findCount,'Discoveries']];
    id('totals').innerHTML=figures.map(([v,k])=>'<div class="stat"><strong>'+v+'</strong><small>'+k+'</small></div>').join('');
    const rows=[['Data gathered',number(state.banked+state.cargo)],['Station bank + relay recovery',state.banked+' + '+report.relay],
      ['Station dockings',state.dockCount],['Fuel remaining / mined',Math.ceil(state.ship.fuel)+'% / '+Math.round(state.minedFuel)+' u'],['Flight time',clockText(report.duration)]];
    id('report-stats').innerHTML=rows.map(([k,v])=>'<div class="report-line"><span>'+k+'</span><b>'+v+'</b></div>').join('');
    textAt('archive-count',pad(state.log.length)+' entries');
    id('archive-list').innerHTML=state.log.map(entry=>'<div class="archive-row"><time>'+clockText(entry.time)+'</time><div><strong>'+entry.label+'</strong><small>'+entry.body+' · '+entry.detail+'</small></div><span class="log-number">'+(entry.data?'+'+entry.data:'')+'</span></div>').join('');
    id('archive-list').scrollTop=0;
  }
  function draw(state,muted) {
    const changed=lastScreen!==state.screen, sectorChanged=lastSeed!==state.system.seed;
    if (sectorChanged) {
      textAt('sector-name',state.system.name+'  /  '+sectorCode(state));
      textAt('title-seed',sectorCode(state)); textAt('title-caption','Vespera  ·  Ringed giant  /  '+state.system.name);
      lastSeed=state.system.seed;
    }
    if (changed) {
      lastScreen=state.screen;
      id('instrument').dataset.screen=state.screen;
      id('deck-tab').classList.toggle('active',state.screen!=='chart');
      id('chart-tab').classList.toggle('active',state.screen==='chart');
      id('pause-key').disabled=!['flight','pause'].includes(state.screen);
      id('pause-key').innerHTML=icon(state.screen==='pause'?'play':'pause');
      id('pause-key').setAttribute('aria-label',state.screen==='pause'?'Resume flight':'Pause flight');
      id('keys').innerHTML=allKeys[state.screen].map(([k,v])=>'<span class="help-key"><kbd>'+k+'</kbd>'+v+'</span>').join('');
      id('announcer').textContent=({flight:'Flight deck. Survey in progress.',title:'Starfall Survey. Press Enter to begin.',pause:'Flight paused.',chart:'System chart. Flight paused.',end:'Survey complete. '+(state.report?.rank || '')})[state.screen];
    }
    if (lastSound!==muted) {
      lastSound=muted;
      id('audio-key').innerHTML=icon(muted?'silent':'sound');
      id('audio-key').title=(muted?'Unmute':'Mute')+' sound (V)';
      id('audio-key').setAttribute('aria-label',id('audio-key').title);
      id('audio-key').setAttribute('aria-pressed',String(muted));
    }
    if (state.screen==='title') return;
    if (state.screen==='end') {
      if (lastReport!==state.report || changed) showReport(state);
      lastReport=state.report; return;
    }
    const ship=state.ship, available=state.banked+state.cargo, t=targetOf(state);
    if (state.screen==='chart') {
      textAt('chart-name',state.system.name);
      textAt('chart-meta',sectorCode(state)+'  /  '+state.visits.length+' of '+state.system.planets.length+' surveyed  ·  Fuel '+Math.ceil(ship.fuel)+'%  ·  Data '+available);
      const selection=state.targetId+'|'+state.log.length;
      if (changed || rosterKey!==selection) {
        showRoster(state);
        textAt('chart-return',({flight:'Return to deck',pause:'Return to pause',end:'Return to report',title:'Back to briefing'})[state.chartOrigin]);
        const ice=closestIce(state);
        id('ice-key').disabled=!ice;
        id('ice-key').title=ice?'Plot '+ice.name:'Scan an ice belt to locate extractable fuel';
        rosterKey=selection;
      }
      return;
    }
    textAt('fuel',Math.ceil(ship.fuel)+'%'); setGauge('fuel-fill',ship.fuel/FLIGHT.tank);
    id('fuel-fill').style.background=ship.fuel<20?'#f38971':'';
    textAt('data',number(available)); textAt('banked',number(state.banked)+' banked');
    textAt('clock',clockText(state.remaining)); setGauge('time-fill',state.remaining/SIMULATION.window);
    textAt('world-count',pad(state.visits.length)+' / '+pad(state.system.planets.length)+' surveyed');
    textAt('way-name',contactName(t)); textAt('way-range',rangeText(distanceTo(state,t)));
    id('course-arrow').style.transform='rotate('+Math.atan2(t.y-ship.y,t.x-ship.x)+'rad)';
    if (changed || lastLog!==state.log.length || sectorChanged) {
      const tail=state.log.slice(-4);
      id('log-tail').innerHTML=tail.map(e=>{
        const effect=e.kind==='cache'?e.detail:e.kind==='chart'?e.detail.replace('Rich signal marked at ','→ '):
          e.kind==='warning'?e.detail.split('. ')[0]:e.body;
        return '<div class="log-row"><span class="log-tag">LOG:</span><span class="log-name">'+e.label+'<small>'+effect+'</small></span><span class="log-number">'+(e.data?'+'+e.data:'·')+'</span></div>';
      }).join('');
      textAt('log-count',pad(state.log.length)+' entries');
      if (lastLog>=0 && lastLog!==state.log.length) id('announcer').textContent=tail.at(-1).label+'. '+tail.at(-1).detail;
      lastLog=state.log.length;
    }
    const b=state.banner, box=id('finding');
    if (lastBanner!==b) {
      box.hidden=!b; lastBanner=b;
      if (b) box.innerHTML='<span class="find-emblem">'+icon(selectedIcon(b.kind))+'</span><div><small class="brow">'+(b.kind==='dock'?'Station uplink':'Discovery filed')+'</small><h3 class="find-title">'+b.title+'</h3><span class="find-meta">'+(b.kind==='dock'?b.body:b.body+'  /  +'+b.data+' Data')+'</span></div><p class="find-detail">'+b.detail+'</p>';
    }
    if (b) {
      const fade=Math.max(0,Math.min(1,b.age/0.19,(REWARDS.bannerSeconds-b.age)/0.5));
      box.style.opacity=fade;
      box.style.transform='translateY('+((1-fade)*9)+'px) scale('+(0.94+fade*0.06)+')';
    }
    const speed=Math.hypot(ship.vx,ship.vy);
    textAt('speed',Math.round(speed)+' u/s');
    let status='';
    if (ship.docked) status='Docked  ·  Tanks full  ·  Thrust to depart';
    else if (state.mining) status='Extracting ice  ·  '+Math.ceil(state.nearbyBelt.stock)+' u remaining';
    else if (state.nearbyBelt && ship.fuel<99) status=speed<=FLIGHT.mineSpeed?'Hold E  ·  Extract fuel':'Ice belt  ·  Shift to brake, then hold E';
    else if (distanceTo(state,state.system.station)<FLIGHT.dockRing+90) status='Port approach  ·  Brake below '+FLIGHT.dockSpeed+' u/s';
    else if (ship.fuel<18) status='Low fuel  ·  H plots a course home';
    textAt('flight-status',status);
  }
  return {draw};
}
