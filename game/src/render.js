import { CHART, FLIGHT, INK, SCANNER, TAU, pad } from './config.js';
import { noiseField, sequence } from './random.js';
import { targetOf } from './world.js';

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const glyph = '"Courier New", monospace';
const display = 'Georgia, "Liberation Serif", serif';
function surface(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function ellipse(g, x, y, rx, ry, color, fill = false, angle = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, angle, 0, TAU);
  if (fill) { g.fillStyle = color; g.fill(); }
  else { g.strokeStyle = color; g.stroke(); }
}
function line(g, points, color, width = 1) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.lineWidth = width;
  g.strokeStyle = color;
  g.stroke();
  g.lineWidth = 1;
}
function polygon(g, points, color, edge) {
  g.beginPath();
  points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.closePath();
  g.fillStyle = color;
  g.fill();
  if (edge) { g.strokeStyle = edge; g.stroke(); }
}
function glow(g, x, y, radius, colors) {
  const grad = g.createRadialGradient(x, y, 0, x, y, radius);
  for (const [stop, color] of colors) grad.addColorStop(stop, color);
  g.fillStyle = grad;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
function label(g, value, x, y, color, size = 10, align = 'left', face = glyph) {
  g.fillStyle = color;
  g.textAlign = align;
  g.font = size + 'px ' + face;
  g.fillText(value, x, y);
}
function sparkle(g, x, y, size, color) {
  polygon(g, [[x,y-size],[x+size*0.18,y-size*0.19],[x+size*0.83,y],[x+size*0.16,y+size*0.17],
    [x,y+size],[x-size*0.17,y+size*0.17],[x-size*0.83,y],[x-size*0.18,y-size*0.18]], color);
}

function makeSky(seed) {
  const cloud = surface(800, 460), g = cloud.getContext('2d');
  const raster = g.createImageData(cloud.width, cloud.height), field = noiseField(seed ^ 518);
  const pixels = raster.data;
  for (let py = 0; py < cloud.height; py++) {
    const y = py / cloud.height;
    for (let px = 0; px < cloud.width; px++) {
      const x = px / cloud.width;
      const broad = field(x * 5.1 + 24, y * 4.6 + 9);
      const mid = field(x * 13 + broad * 2, y * 11 + 1.8 * broad);
      const grain = field(x * 43 + mid * 4, y * 39 + broad * 3);
      const dust = broad * 0.44 + mid * 0.31 + grain * 0.17 + field(x * 99, y * 83) * 0.08;
      const diagonal = y - (0.84 - x * 0.64) + (broad - 0.5) * 0.41;
      const cloudBand = Math.exp(-diagonal * diagonal * 23);
      const fold = Math.exp(-Math.abs(diagonal + (mid - 0.5) * 0.18) * 23);
      const nebula = cloudBand * Math.pow(clamp((dust - 0.18) * 1.6), 1.8);
      const filaments = fold * Math.max(0, grain - 0.36);
      const wisps = field(x*108+mid*4,y*89+grain*3)*0.7 + field(x*219,y*170)*0.3;
      const stardust = Math.max(0,wisps-0.37)*cloudBand*(0.35+grain);
      const warm = clamp(x * 1.45 + 0.55 * (mid - 0.5));
      const bluish = Math.exp(-((x - 0.12) ** 2 * 4 + (y - 0.66) ** 2 * 6));
      const i = (py * cloud.width + px) * 4;
      pixels[i] = 5 + broad * 5 + nebula * (32 + warm * 35) + filaments * 61 + stardust*19;
      pixels[i+1] = 10 + broad * 5 + bluish * 5 + nebula * (38 - warm * 5) + filaments * 45 + stardust*17;
      pixels[i+2] = 20 + broad * 7 + bluish * 11 + nebula * (64 - warm * 12) + filaments * 58 + stardust*24;
      pixels[i+3] = 255;
    }
  }
  g.putImageData(raster, 0, 0);
  const layers = [];
  const rng = sequence(seed ^ 0xa9c31);
  const tints = ['201,220,236', '136,176,216', '236,209,183', '217,223,242'];
  for (let layer = 0; layer < 3; layer++) {
    const tile = surface(1280, 820), t = tile.getContext('2d');
    const count = [1210, 490, 88][layer];
    if (layer===0) {
      for (let i=0;i<950;i++) {
        const x=rng.unit(), spread=(rng.unit()+rng.unit()+rng.unit()-1.5)*0.17;
        const y=0.82-0.63*x+0.065*Math.sin(x*12)+spread;
        t.fillStyle='rgba(192,205,228,'+rng.range(0.11,0.39)+')';
        t.fillRect(x*tile.width,y*tile.height,rng.range(0.45,1.10),rng.range(0.45,1.10));
      }
    }
    for (let i = 0; i < count; i++) {
      const x = rng.range(0, tile.width), y = rng.range(0, tile.height);
      const strength = rng.range(0.18, 0.9), rgb = rng.pick(tints);
      const r = rng.range(0.28, 0.81) + layer * 0.23;
      if (layer === 2 && i < 16) {
        glow(t, x, y, 8 + r * 2, [[0,'rgba('+rgb+',0.55)'],[0.20,'rgba('+rgb+',0.20)'],[1,'rgba('+rgb+',0)']]);
        sparkle(t, x, y, rng.range(2.6, 5), 'rgba('+rgb+',0.88)');
      }
      ellipse(t, x, y, r, r, 'rgba('+rgb+','+strength+')', true);
    }
    layers.push(tile);
  }
  return { cloud, layers };
}

const SURFACE_COLORS = {
  giant: [[87,58,73],[159,89,76],[204,137,101],[231,182,139],[252,224,179]],
  storm: [[38,65,83],[59,106,118],[106,163,155],[160,194,173],[213,226,197]],
  ocean: [[20,51,88],[35,105,143],[57,160,171],[116,174,150],[221,228,201]],
  jungle: [[27,56,66],[48,93,73],[78,130,83],[139,164,94],[222,217,151]],
  garden: [[39,63,87],[66,113,120],[111,149,84],[174,178,106],[224,211,158]],
  desert: [[102,61,67],[160,84,63],[206,131,75],[229,169,104],[252,213,148]],
  salt: [[79,79,99],[130,133,140],[179,175,153],[218,209,175],[247,234,203]],
  crystal: [[43,48,90],[79,74,127],[133,108,166],[180,158,207],[215,213,242]],
  ice: [[46,77,114],[77,130,157],[122,187,202],[178,213,217],[235,240,227]],
  lava: [[37,39,55],[67,57,69],[98,64,70],[229,100,49],[255,210,107]],
  dust: [[63,64,75],[105,97,100],[155,134,121],[188,164,142],[220,202,170]],
  carbon: [[50,44,66],[85,68,91],[135,104,125],[173,148,155],[218,201,188]]
};
function ringDensity(r) {
  if (r < 1.19 || r > 2.17) return 0;
  const edge = clamp((r - 1.19) * 23) * clamp((2.17 - r) * 47);
  const cassini = (r > 1.82 && r < 1.89) ? 0.19 : 1;
  const encke = r > 2.078 && r < 2.102 ? 0.38 : 1;
  const inner = 0.35 + 0.65 * clamp((r - 1.26) * 4.6);
  return edge * cassini * encke * inner * (0.82 + 0.095 * Math.sin(r * 197) + 0.065 * Math.sin(r * 521));
}

function makePlanet(p) {
  const ringed = p.kind === 'giant', gas = ringed || p.kind === 'storm';
  const resolution = ringed ? 210 : 136;
  const ex = ringed ? 2.19 : 1.06, ey = ringed ? 1.15 : 1.06;
  const c = surface(Math.ceil(ex * resolution) * 2, Math.ceil(ey * resolution) * 2);
  const cx = c.width / 2, cy = c.height / 2;
  const g = c.getContext('2d'), img = g.createImageData(c.width, c.height), pixels = img.data;
  const n = noiseField(p.seed), rng = sequence(p.seed);
  const tilt = ringed ? -0.36 : rng.range(-0.38, 0.35), co = Math.cos(tilt), si = Math.sin(tilt);
  const bands = SURFACE_COLORS[p.kind], lx = -0.68, ly = -0.49, lz = 0.54;
  const craters = Array.from({length: 35}, () => [rng.range(-1,1),rng.range(-1,1),rng.range(0.022,0.14)]);
  for (let py = 0; py < c.height; py++) {
    const y = (py + 0.5 - cy) / resolution;
    for (let px = 0; px < c.width; px++) {
      const x = (px + 0.5 - cx) / resolution, d2 = x*x + y*y;
      const u = co*x + si*y, v = -si*x + co*y, rr = ringed ? Math.hypot(u,v/0.30) : 0;
      const ring = ringed ? ringDensity(rr) : 0;
      if (d2 > 1.012 && ring === 0) continue;
      const z = Math.sqrt(Math.max(0,1-d2));
      let red=0, green=0, blue=0, alpha=0;
      if (d2 < 1.012) {
        const lon = Math.atan2(u, z + 0.001), lat = Math.asin(clamp(v*0.97-z*0.22,-1,1));
        const broad = n(lon*2.8+12, lat*3.6+22), mid = n(lon*8+broad*2,lat*10+broad*2);
        const fine = n(lon*25+mid*2,lat*30-mid*2);
        let t = 0.5, vapor = 0;
        if (gas) {
          const stormD = Math.hypot((lon+0.33)*1.21,(lat-0.27)*3.9);
          const storm = Math.exp(-stormD*stormD*13);
          const warp = (mid-0.5)*0.081+(broad-0.5)*0.16+storm*0.10;
          const belt = lat + warp;
          t = 0.56 + 0.15*Math.sin(21*belt+0.7) + 0.13*Math.sin(38*belt + broad*2.6)
            + 0.067*Math.sin(83*belt) + 0.035*Math.sin(165*belt + fine*2.2) + (fine-0.5)*0.15;
          t += storm * (-0.26+0.13*Math.sin(stormD*67));
          if (ringed) {
            const distance=Math.hypot((lon+0.61)/0.29,(lat+0.13)/0.113);
            const strength=clamp((1.30-distance)*3);
            const vortex=0.46+0.18*Math.cos(distance*14)+0.10*(fine-0.5);
            t=t*(1-strength*0.75)+vortex*strength*0.75;
          }
        } else {
          const terrain = broad*0.50 + mid*0.31 + fine*0.19;
          const detail = n(lon*57,lat*64);
          if (p.kind === 'ocean' || p.kind === 'jungle' || p.kind === 'garden') {
            t = terrain < 0.50 ? 0.13 + terrain*0.29 : 0.46 + (terrain-0.50)*2.3;
            vapor = clamp((n(lon*6+2*mid,lat*12-broad*2)+fine*0.29-0.77)*3.7)*0.80;
            if (Math.abs(lat)>1.04) vapor += 0.32;
          } else if (p.kind === 'lava') {
            const crack = Math.abs(terrain-0.50);
            t = crack < 0.030 ? 0.77 + (1-crack/0.030)*0.23 : 0.08+mid*0.36+detail*0.08;
          } else if (p.kind === 'crystal' || p.kind === 'ice') {
            const facets = Math.min(Math.abs(Math.sin(lon*15+mid*3)),Math.abs(Math.sin(lat*18+broad*4)));
            t = terrain*0.75+Math.floor(fine*5)/15 + (facets<0.07 ? 0.21 : 0);
          } else if (p.kind === 'desert' || p.kind === 'salt') {
            t = terrain*0.86 + 0.12*Math.sin(lat*46+broad*13+mid*7)+0.10;
          } else {
            t = terrain*0.96;
            for (const [ax,ay,ar] of craters) {
              const cr = Math.hypot(x-ax,y-ay)/ar;
              if (cr<1.14) t += cr>0.85 ? 0.18*(1.14-cr)*3.6 : -0.13+(y-ay)/ar*0.11;
            }
          }
        }
        const k = clamp(t)*3.999, a = Math.floor(k), b=k-a;
        red = bands[a][0]*(1-b)+bands[a+1][0]*b;
        green = bands[a][1]*(1-b)+bands[a+1][1]*b;
        blue = bands[a][2]*(1-b)+bands[a+1][2]*b;
        if (vapor) { red+=(238-red)*vapor; green+=(237-green)*vapor; blue+=(224-blue)*vapor; }
        const dot = x*lx+y*ly+z*lz;
        let light = 0.082 + 0.99*Math.pow(Math.max(0,dot),0.71);
        if (ringed) {
          const lv = -si*lx+co*ly, lu=co*lx+si*ly;
          const travel = (3.18*v-z)/(lz-3.18*lv);
          if (travel>0) light *= 1-0.55*ringDensity(Math.hypot(u+lu*travel,(v+lv*travel)/0.30));
        }
        if (p.kind === 'lava' && t>0.76) light = Math.max(light,0.84);
        const rim = Math.pow(1-z,5)*clamp((dot+0.44)*1.4);
        red=red*light+rim*52+4; green=green*light+rim*70+7; blue=blue*light+rim*83+14;
        alpha=clamp((1.005-Math.sqrt(d2))*resolution);
      }
      const ringZ = v*3.18;
      if (ring && (d2>=1 || ringZ>z)) {
        const stripe = Math.sin(rr*202)+0.6*Math.sin(rr*417)+0.45*Math.sin(rr*82);
        let light = 0.92+stripe*0.049 + 0.12*Math.sin(rr*22);
        const along = x*lx+y*ly+ringZ*lz;
        if (along<0 && x*x+y*y+ringZ*ringZ-along*along<1.01) light*=0.35;
        const warm = (1+Math.sin(rr*21))*0.5;
        const mix = ring/(ring+alpha*(1-ring));
        red += ((223+warm*12)*light-red)*mix;
        green += ((194-warm*13)*light-green)*mix;
        blue += ((161-warm*17)*light-blue)*mix;
        alpha = ring+alpha*(1-ring);
      }
      const i=(py*c.width+px)*4;
      pixels[i]=red; pixels[i+1]=green; pixels[i+2]=blue; pixels[i+3]=Math.round(alpha*255);
    }
  }
  g.putImageData(img,0,0);
  return { c, ex: cx/resolution, ey: cy/resolution };
}

function drawVessel(g, x, y, angle, scale, thrust, time) {
  g.save();
  g.translate(x,y); g.rotate(angle); g.scale(scale,scale);
  if (thrust) {
    for (const side of [-8,8]) {
      const flame = 24+7*Math.sin(time*46+side);
      glow(g,-26,side,18,[[0,'rgba(124,231,255,0.53)'],[1,'rgba(46,164,231,0)']]);
      polygon(g,[[-14,side-3.3],[-20-flame,side],[-15,side+3.3]],'#4ca9cf');
      polygon(g,[[-15,side-2.3],[-20-flame*0.57,side],[-15,side+2.3]],'#c4f9eb');
    }
  }
  for (const sign of [-1,1]) {
    const wing = pts => pts.map(([a,b])=>[a,b*sign]);
    polygon(g,wing([[9,2],[1,8],[-7,17],[-21,21],[-17,12],[-12,5]]),'#727e85','#192838');
    polygon(g,wing([[6,4],[-7,15],[-18,18],[-12,10]]),'#c5c4b7');
    polygon(g,wing([[-9,12],[-12,16],[-18,18],[-15,14]]),'#d77c4e');
    polygon(g,wing([[-5,6],[-4,10],[-17,12],[-21,10],[-20,6]]),'#435464','#172634');
    line(g,wing([[-19,7],[-19,10]]),'#a3edea',2);
    ellipse(g,-15,sign*18,1.2,1.2,sign<0?'#ffaf79':'#89ffdb',true);
  }
  polygon(g,[[28,0],[12,-4.4],[-6,-7.2],[-18,-4.5],[-21,0],[-18,4.5],[-6,7.2],[12,4.4]],'#cfcfc1','#233443');
  polygon(g,[[28,0],[-12,1],[-18,4],[-5,6],[12,3.8]],'#85939a');
  polygon(g,[[11,-2],[2,-4.4],[-3,-3],[-1,1.5],[9,1.4]],'#294e62');
  line(g,[[-1,-3.1],[3,-3.5],[9,-1.7]],'#9adadf',1.2);
  polygon(g,[[-6,-5],[-11,-5],[-12,4],[-8,5]],'#bf764d');
  line(g,[[13,-1],[24,-0.3]],'#fff0cc',1.2);
  line(g,[[-15,-2],[-15,2]],'#53616c',2);
  g.restore();
}

function drawPort(g, x, y, z, time) {
  g.save(); g.translate(x,y); g.scale(z,z);
  g.setLineDash([4,8]); ellipse(g,0,0,FLIGHT.dockRing,FLIGHT.dockRing,'#6cadac88'); g.setLineDash([]);
  for (let i=0;i<8;i++) {
    const a=i*TAU/8;
    line(g,[[Math.cos(a)*112,Math.sin(a)*112],[Math.cos(a)*120,Math.sin(a)*120]],'#7ccbbc');
  }
  g.rotate(-0.38);
  for (const side of [-1,1]) {
    g.save(); g.scale(side,1);
    line(g,[[12,0],[54,0]],'#b7a796',5);
    for (const dy of [-18,1]) {
      g.fillStyle='#50677a'; g.fillRect(30,dy,34,15);
      g.fillStyle='#233c52'; g.fillRect(32,dy+2,30,11);
      for (let col=0;col<5;col++) line(g,[[34+col*6,dy+2],[34+col*6,dy+13]],'#638094',0.7);
      line(g,[[32,dy+7],[62,dy+7]],'#6b8c95',0.7);
    }
    g.restore();
  }
  ellipse(g,0,0,23,23,'#a89f8c',true); ellipse(g,0,0,18,18,'#465767',true);
  for (let j=0;j<6;j++) {
    const a=j*TAU/6+time*0.12;
    line(g,[[7*Math.cos(a),7*Math.sin(a)],[20*Math.cos(a),20*Math.sin(a)]],'#c7c2ac',3);
  }
  ellipse(g,0,0,8,8,'#8ad3c7',true); ellipse(g,-1,-1,4,4,'#e3eed6',true);
  sparkle(g,-20,-13,4,'#efba72');
  g.restore();
}

function drawSun(g,x,y,r,time) {
  glow(g,x,y,r*2.8,[[0,'#fff6c6'],[0.33,'#f9c575'],[0.42,'rgba(255,173,82,0.51)'],[0.59,'rgba(237,124,59,0.14)'],[1,'rgba(232,133,74,0)']]);
  const disk=g.createRadialGradient(x-r*0.20,y-r*0.23,r*0.12,x,y,r);
  disk.addColorStop(0,'#fffae3'); disk.addColorStop(0.83,'#ffe4a4'); disk.addColorStop(1,'#ffc37b');
  ellipse(g,x,y,r,r,disk,true);
  for (let i=0;i<70;i++) {
    const a=i*2.39996+0.006*Math.sin(time+i), length=r*(1.01+0.11*(Math.sin(i*46)+1)/2);
    line(g,[[x+Math.cos(a)*r,y+Math.sin(a)*r],[x+Math.cos(a+0.012)*length,y+Math.sin(a+0.012)*length]],'#ffdb9e75',1.2);
  }
}

const rockSprites=new WeakMap();
function makeRock(rock) {
  const rng=sequence(rock.seed);
  const vertices=Array.from({length:11},(_,i)=>{
    const a=i*TAU/11, size=rng.range(0.75,1.12);
    return [Math.cos(a)*size,Math.sin(a)*size];
  });
  const c=surface(82,82), g=c.getContext('2d');
  g.translate(41,41); g.scale(35,30); g.rotate(rock.spin);
  polygon(g,vertices,'#4e5260'); g.clip();
  const facets=['#757575','#969094','#7c7880','#545660','#353c4b','#424755','#565965','#6c6c76','#929097','#88878a','#73757c'];
  vertices.forEach((p,i)=>polygon(g,[[-0.17,-0.24],p,vertices[(i+1)%vertices.length]],facets[i]));
  for (let i=0;i<130;i++) {
    const x=rng.range(-1.05,1.05),y=rng.range(-1.05,1.05),r=rng.range(0.008,0.047);
    ellipse(g,x,y,r,r*0.62,i%2?'#c6c1ae30':'#18233150',true);
  }
  for (let i=0;i<6;i++) {
    const x=rng.range(-0.74,0.74),y=rng.range(-0.72,0.7),r=rng.range(0.04,0.13);
    ellipse(g,x,y+r*0.25,r*1.04,r*0.67,'#b4ab9a79',true);
    ellipse(g,x,y,r,r*0.64,'#333945a8',true);
  }
  if (rock.ice) {
    polygon(g,[[-0.64,-0.37],[-0.22,-0.50],[-0.39,-0.22],[-0.76,0.01]],'#b4c8c9');
    line(g,[[-0.66,-0.26],[-0.30,-0.42],[-0.41,-0.24]],'#e0e4cb',0.032);
  }
  return c;
}
function drawRock(g,rock,x,y,z) {
  if (!rockSprites.has(rock)) rockSprites.set(rock,makeRock(rock));
  const size=rock.r*z*2.35;
  g.drawImage(rockSprites.get(rock),x-size/2,y-size/2,size,size);
}

export function createFlightDisplay(canvas) {
  const g = canvas.getContext('2d', { alpha: false });
  const sprites = new Map();
  let w=1, h=1, pixelRatio=1, sky, skySeed, chartHits=[];
  function resize() {
    const rect=canvas.parentElement;
    w=rect.clientWidth; h=rect.clientHeight;
    pixelRatio=Math.min(window.devicePixelRatio || 1,2);
    canvas.width=Math.round(w*pixelRatio); canvas.height=Math.round(h*pixelRatio);
  }
  function space(state, time, subdued) {
    if (skySeed!==state.system.seed) {
      sky=makeSky(state.system.seed); skySeed=state.system.seed; sprites.clear();
    }
    const cam=state.camera;
    const bgOffsetX=Math.sin(cam.x*0.00016)*w*0.035, bgOffsetY=Math.sin(cam.y*0.00019)*h*0.03;
    g.drawImage(sky.cloud,-w*0.05+bgOffsetX,-h*0.05+bgOffsetY,w*1.1,h*1.1);
    const rates=[0.016,0.052,0.13];
    sky.layers.forEach((tile,i)=>{
      const offsetX=(((-cam.x*rates[i]+time*(i+1)*0.10)%tile.width)+tile.width)%tile.width;
      const offsetY=(((-cam.y*rates[i])%tile.height)+tile.height)%tile.height;
      for (let y=offsetY-tile.height;y<h;y+=tile.height) {
        for (let x=offsetX-tile.width;x<w;x+=tile.width) g.drawImage(tile,Math.round(x),Math.round(y));
      }
    });
    if (subdued) { g.fillStyle='rgba(5,12,22,0.64)'; g.fillRect(0,0,w,h); }
  }
  function bodySprite(p,x,y,r) {
    if (!sprites.has(p.id)) sprites.set(p.id,makePlanet(p));
    const {c,ex,ey}=sprites.get(p.id);
    g.drawImage(c,x-r*ex,y-r*ey,2*r*ex,2*r*ey);
  }
  function view(state) {
    let zoom=clamp(h/690,0.70,1.32);
    let {x,y}=state.camera;
    if (state.screen==='title') {
      const giant=state.system.planets.find(p=>p.kind==='giant');
      zoom*=1.43;
      x=giant.x-(w*0.735-w/2)/zoom;
      y=giant.y-(h*0.466-h/2)/zoom;
    }
    return {zoom,px:a=>(a-x)*zoom+w/2,py:b=>(b-y)*zoom+h/2};
  }
  function contactLabel(x,y,p,z) {
    const r=p.radius*z;
    const sign=x>w*0.73 ? -1 : 1;
    const a=x+sign*r*0.52, b=y-r*0.85;
    const tx=a+sign*50, ty=Math.max(44,b-(p.kind==='giant'?59:32)*z);
    line(g,[[a,b],[a+sign*34,ty],[tx+sign*5,ty]],'#a5bbc19a');
    ellipse(g,a,b,1.8,1.8,'#ddcdb0',true);
    const align=sign>0?'left':'right';
    g.shadowColor='#0b1424'; g.shadowBlur=5;
    label(g,p.name,tx+sign*11,ty+2,INK.paper,25,align,display);
    label(g,(p.surveyed?'✓  ':'')+p.className.toUpperCase(),tx+sign*11,ty+19,p.surveyed?INK.mint:'#b6c6ce',10,align);
    g.shadowBlur=0;
  }
  function waypointAtEdge(state,v) {
    const target=targetOf(state), tx=v.px(target.x), ty=v.py(target.y);
    if (tx>45 && ty>34 && tx<w-45 && ty<h-38) return;
    const sx=v.px(state.ship.x), sy=v.py(state.ship.y), dx=tx-sx, dy=ty-sy;
    const fx=dx>=0?(w-43-sx)/dx:(37-sx)/dx;
    const fy=dy>=0?(h-53-sy)/dy:(48-sy)/dy;
    const f=Math.min(fx,fy);
    const x=sx+dx*f, y=sy+dy*f, angle=Math.atan2(dy,dx);
    g.save(); g.translate(x,y); g.rotate(angle);
    polygon(g,[[8,0],[-5,-4],[-2,0],[-5,4]],INK.amber); g.restore();
    if (y>130 && y<h-155) {
      const align=x>w/2?'right':'left', tx=x+(align==='right'?-13:13);
      label(g,target.known===false?'ORBIT '+pad(target.orbit):target.name.toUpperCase(),tx,y+3,INK.amber,10,align);
    }
  }
  function paintPulse(pulse,v) {
    const r=pulse.r*v.zoom, x=v.px(pulse.x), y=v.py(pulse.y);
    if (r<1) return;
    const opacity=clamp(0.92*(1-pulse.r/SCANNER.reach),0.08,0.80);
    const color=a=>'rgba(119,229,214,'+a+')';
    const sweep=g.createRadialGradient(x,y,Math.max(0,r-19),x,y,r);
    sweep.addColorStop(0,color(0)); sweep.addColorStop(1,color(opacity*0.18));
    ellipse(g,x,y,r,r,sweep,true); ellipse(g,x,y,r,r,color(opacity));
    g.setLineDash([2,9]);
    ellipse(g,x,y,Math.max(1,r-6),Math.max(1,r-6),color(opacity*0.58));
    g.setLineDash([]);
    for (let i=0;i<8;i++) {
      const a=i*TAU/8;
      line(g,[[x+Math.cos(a)*(r-3),y+Math.sin(a)*(r-3)],[x+Math.cos(a)*(r+4),y+Math.sin(a)*(r+4)]],color(opacity));
    }
    if (r>66 && x+r<w-100 && y>120 && y<h-60) {
      label(g,'SCAN  /  '+Math.round(pulse.r)+' u',x+r+9,y+3,color(opacity+0.10),9);
    }
  }
  function echoMarkers(state,v) {
    const ship=state.ship, sx=v.px(ship.x), sy=v.py(ship.y);
    for (const p of state.system.planets) {
      if (!(p.echoUntil>state.elapsed) || p.id===state.targetId) continue;
      const x=v.px(p.x),y=v.py(p.y);
      if (x>0 && x<w && y>0 && y<h) continue;
      const dx=x-sx,dy=y-sy;
      const fx=dx===0?Infinity:(dx>0?w-28-sx:28-sx)/dx;
      const fy=dy===0?Infinity:(dy>0?h-32-sy:32-sy)/dy;
      const f=Math.min(fx,fy);
      if (f<=0) continue;
      const ex=sx+dx*f,ey=sy+dy*f;
      if ((ey<185 || ey>h-170) && (ex<195 || ex>w-285)) continue;
      g.globalAlpha=clamp(p.echoUntil-state.elapsed,0,1);
      ellipse(g,ex,ey,4,4,INK.mint); ellipse(g,ex,ey,1.2,1.2,INK.mint,true);
      label(g,p.name.toUpperCase(),ex+(ex>w/2?-10:10),ey+3,INK.mint,10,ex>w/2?'right':'left');
      g.globalAlpha=1;
    }
  }
  function flight(state,time) {
    const v=view(state), z=v.zoom, isTitle=state.screen==='title';
    const sx=v.px(state.system.star.x), sy=v.py(state.system.star.y);
    if (sx>-350*z && sx<w+350*z && sy>-350*z && sy<h+350*z) drawSun(g,sx,sy,state.system.star.radius*z,time);
    for (const p of state.system.planets) {
      const x=v.px(p.x), y=v.py(p.y), r=p.radius*z;
      if (x<-2.4*r || x>w+2.4*r || y<-1.7*r || y>h+1.9*r) continue;
      if (!isTitle && (p.known || p.id===state.targetId)) {
        g.setLineDash([3,8]); ellipse(g,x,y,(p.radius+SCANNER.orbit)*z,(p.radius+SCANNER.orbit)*z,p.surveyed?'#97aba24a':'#e9ba7566'); g.setLineDash([]);
      }
      if (p.kind==='giant') {
        const mx=x-r*1.33, my=y+r*0.99;
        const moon=state.system.planets.find(p=>p.kind==='dust');
        bodySprite(moon,mx,my,r*0.095);
        bodySprite(moon,x+r*1.39,y-r*0.97,r*0.128);
      }
      bodySprite(p,x,y,r);
      if (!isTitle && x>85 && x<w-90 && y>95 && y<h-35) contactLabel(x,y,p,z);
    }
    const port=state.system.station, portX=v.px(port.x), portY=v.py(port.y);
    if (portX>-150 && portX<w+150 && portY>-150 && portY<h+150) {
      drawPort(g,portX,portY,z,time);
      if (!isTitle) {
        label(g,port.name,portX,portY+52*z,INK.paper,19,'center',display);
        label(g,'HOME STATION',portX,portY+68*z,INK.mint,9,'center');
      }
    }
    for (const belt of state.system.belts) {
      for (const rock of belt.rocks) {
        const x=v.px(rock.x),y=v.py(rock.y);
        if (x>-35 && x<w+35 && y>-35 && y<h+35) drawRock(g,rock,x,y,z);
      }
    }
    if (isTitle) {
      const x=w*0.746, y=h*0.80;
      drawVessel(g,x,y,-0.34,1.12*z,true,time);
      line(g,[[x+27,y+7],[x+45,y+24],[x+68,y+24]],'#9ba8ae80');
      label(g,'KESTREL–01',x+75,y+27,'#bdc6c6',10);
      return;
    }
    for (const pulse of state.pulses) paintPulse(pulse,v);
    for (const p of state.particles) {
      const a=clamp(1-p.age/p.life), r=Math.max(0.3,p.radius*a*z);
      ellipse(g,v.px(p.x),v.py(p.y),r,r,'rgba(128,216,230,'+(a*0.80)+')',true);
    }
    const ship=state.ship, x=v.px(ship.x), y=v.py(ship.y);
    drawVessel(g,x,y,ship.angle,1.23*z,ship.thrust,time);
    if (state.mining && state.nearbyBelt) {
      const rock=state.nearbyBelt.rocks.reduce((a,b)=>Math.hypot(a.x-ship.x,a.y-ship.y)<Math.hypot(b.x-ship.x,b.y-ship.y)?a:b);
      line(g,[[x,y],[v.px(rock.x),v.py(rock.y)]],'#93e2d6ac',2);
      sparkle(g,v.px(rock.x),v.py(rock.y),4+2*Math.sin(time*17),INK.mint);
    }
    const d=38*z, corner=5*z;
    for (const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]) {
      line(g,[[x+a*(d-corner),y+b*d*0.72],[x+a*d,y+b*d*0.72],[x+a*d,y+b*(d*0.72-corner)]],'#b9ced16e');
    }
    echoMarkers(state,v); waypointAtEdge(state,v);
  }
  function chart(state) {
    const limit=w-CHART.sidebar-CHART.margin*2;
    const cx=limit*0.50+8, cy=h*0.54;
    const far=state.system.planets.at(-1).distance*1.10;
    const xs=Math.min((limit-94)/(far*2),(h-150)/(1.40*far)), ys=xs*0.70;
    const X=x=>cx+x*xs, Y=y=>cy+y*ys;
    chartHits=[];
    g.save(); g.beginPath(); g.rect(12,9,limit-9,h-23); g.clip();
    g.strokeStyle='rgba(143,177,188,0.095)';
    for (let x=cx%45;x<limit;x+=45) line(g,[[x,8],[x,h-15]],'#86a6ba13');
    for (let y=cy%45;y<h;y+=45) line(g,[[12,y],[limit,y]],'#86a6ba13');
    line(g,[[24,cy],[limit-8,cy]],'#a9c2cc35'); line(g,[[cx,25],[cx,h-19]],'#a9c2cc30');
    for (let x=cx%45;x<limit;x+=45) line(g,[[x,cy-3],[x,cy+3]],'#a9c2cc49');
    for (const p of state.system.planets) ellipse(g,cx,cy,p.distance*xs,p.distance*ys,p.surveyed?'#83b5b05c':'#8e9db337');
    const all=[state.system.station,...state.system.planets];
    const last=[state.system.station,...state.visits.map(id=>all.find(p=>p.id===id))];
    if (last.length>1) {
      g.setLineDash([2,6]); line(g,last.map(p=>[X(p.x),Y(p.y)]),'#77d4c963'); g.setLineDash([]);
    }
    for (const belt of state.system.belts) {
      if (!belt.known) continue;
      for (const rock of belt.rocks) ellipse(g,X(rock.x),Y(rock.y),1.5,1.5,'#a4c6cbbe',true);
      chartHits.push({x:X(belt.x),y:Y(belt.y),id:belt.id});
      if (belt.id===state.targetId) {
        ellipse(g,X(belt.x),Y(belt.y),15,15,INK.amber);
        label(g,'ICE BELT',X(belt.x),Y(belt.y)-22,INK.amber,10,'center');
      }
    }
    const target=targetOf(state), ship=state.ship;
    g.setLineDash([6,6]); line(g,[[X(ship.x),Y(ship.y)],[X(target.x),Y(target.y)]],'#f4b779cc',1.3); g.setLineDash([]);
    glow(g,cx,cy,34,[[0,'#ffe9ae'],[0.18,'#f8b97d'],[0.4,'rgba(244,166,89,0.19)'],[1,'rgba(244,156,72,0)']]);
    sparkle(g,cx,cy,11,'#fff1bb');
    label(g,'HELION',cx,cy+23,'#d6bc8d',9,'center');
    const occupied=[{x:cx-22,y:cy+12,w:44,h:14},{x:X(ship.x)-14,y:Y(ship.y)-15,w:28,h:30}];
    function chartLabel(name,x,y,color,r,important=false) {
      g.font='12px '+glyph;
      const width=g.measureText(name).width;
      const positions=[[r+7,4],[-width-r-7,4],[-width/2,-r-7],[-width/2,r+15],[r+7,-9]];
      const boxes=positions.map(([dx,dy])=>({x:x+dx,y:y+dy-10,w:width,h:13}));
      const box=boxes.find(b=>b.x>=15 && b.x+b.w<limit-2 && !occupied.some(o=>b.x<o.x+o.w+2 && b.x+b.w+2>o.x && b.y<o.y+o.h && b.y+b.h>o.y)) || boxes[2];
      occupied.push(box);
      g.shadowColor='#07101c'; g.shadowBlur=4;
      label(g,name,box.x,box.y+10,color,12); g.shadowBlur=0;
      if (important) line(g,[[box.x,box.y+15],[box.x+box.w,box.y+15]],'#edb07777');
    }
    const port=state.system.station, hx=X(port.x), hy=Y(port.y);
    polygon(g,[[hx,hy-6],[hx+6,hy],[hx,hy+6],[hx-6,hy]],'#8ed4cb','#b5e9d9');
    chartHits.push({x:hx,y:hy,id:'home'});
    chartLabel('MERIDIAN',hx,hy,INK.mint,7);
    for (const p of state.system.planets) {
      const x=X(p.x), y=Y(p.y), r=p.kind==='giant'?12:9;
      const selected=p.id===state.targetId, rich=p.id===state.richId;
      if (p.known) bodySprite(p,x,y,r);
      else {
        ellipse(g,x,y,r*0.66,r*0.66,'#162538',true);
        ellipse(g,x,y,r*0.66,r*0.66,'#8fa5b7');
      }
      if (p.surveyed) {
        ellipse(g,x+r-1,y+r-1,4.8,4.8,'#17332f',true);
        line(g,[[x+r-4,y+r-1],[x+r-2,y+r+1],[x+r+1.4,y+r-3]],INK.mint,1.2);
      }
      if (selected || rich) {
        g.setLineDash(selected?[]:[2,3]); ellipse(g,x,y,r+7,r+7,rich?INK.amber:'#e1bd95'); g.setLineDash([]);
      }
      const name=(p.known?p.name:'Orbit '+pad(p.orbit)).toUpperCase();
      chartLabel((rich?'✧ ':'')+(p.warned?'! ':'')+name,x,y,rich||selected?INK.amber:p.known?INK.paper:'#97a7ba',r+3,selected);
      chartHits.push({x,y,id:p.id});
    }
    const x=X(ship.x), y=Y(ship.y);
    g.save(); g.translate(x,y); g.rotate(Math.atan2(ship.vy,ship.vx) || ship.angle);
    polygon(g,[[9,0],[-5,-4],[-3,0],[-5,4]],'#f9e7c5','#0e1b28'); g.restore();
    ellipse(g,x,y,11,11,'#e6d8bc91');
    chartLabel('KESTREL',x,y,'#f4d6af',12);
    g.restore();
  }
  function draw(state,time) {
    g.setTransform(pixelRatio,0,0,pixelRatio,0,0);
    const charted=state.screen==='chart', ended=state.screen==='end';
    space(state,time,charted || ended);
    if (charted) chart(state);
    else if (ended) {
      const giant=state.system.planets.find(p=>p.kind==='giant');
      g.globalAlpha=0.18; bodySprite(giant,w*0.90,h*1.0,h*0.39); g.globalAlpha=1;
    } else flight(state,time);
  }
  function aimAt(state,p) {
    const v=view(state);
    return Math.atan2(p.y*h-v.py(state.ship.y),p.x*w-v.px(state.ship.x));
  }
  function pickChart(p) {
    const hit=chartHits.slice().sort((a,b)=>(a.x-p.x*w)**2+(a.y-p.y*h)**2-((b.x-p.x*w)**2+(b.y-p.y*h)**2))[0];
    return hit && Math.hypot(hit.x-p.x*w,hit.y-p.y*h)<25 ? hit.id : null;
  }
  resize();
  return { draw, resize, aimAt, pickChart };
}
