export const LANE = 3.25;
export const ROAD_EDGE = LANE * 1.5 - 0.48;
export const STEER = 12.5;
export const STEP = 1 / 120;
export const dragSensitivity = width => clamp(18.7 / Math.max(1, width), .037, .062);
export const BODY_X = .37;
export const BODY_Z = .61;
export const TYPES = [
  { width: 1.66, length: 3.4, height: 1.2, speed: 16, kind: 'car' },
  { width: 2.18, length: 6.8, height: 2.45, speed: 12, kind: 'truck' },
  { width: 2.26, length: 7.6, height: 2.65, speed: 14, kind: 'bus' },
];
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const mix = (a,b,t) => a+(b-a)*t;
export const speedAt = t => 31 + 51 * (1 - Math.exp(-t / 68));
export const routeX = s => 16 * Math.sin(s / 63) + 12 * Math.sin(s / 101);
export const routeY = s => 2.5 * Math.sin(s / 54) + 1.35 * Math.sin(s / 39);

export function random(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = (t + Math.imul(t ^ t >>> 7, 61 | t)) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function distanceAt(t) { return 82 * t - 3468 * (1 - Math.exp(-t/68)); }

export function getWave(t, priorOpen, rng) {
  const openLanes = [-1, 0, 1];
  const open = t < 3 ? 1 : openLanes[Math.floor(rng() * 3)];
  const count = t < 10 ? 1 : rng() < .3 + Math.min(.54, t / 120) ? 2 : 1;
  const closed = openLanes.filter(l => l !== open);
  if (count === 1) closed.splice(t < 3 ? 1 : Math.floor(rng()*2), 1);
  const lanes = t < 3 ? [0] : closed;
  const cars = lanes.map(lane => ({
    lane, type: t < 3 ? 1 : Math.floor(rng()*TYPES.length), color: Math.floor(rng()*8),
  }));
  const lateral = (Math.abs(priorOpen - open) * LANE) / STEER;
  // Extra time includes clearance at each wave's slowest relative speed at the start.
  const gap = Math.max(1.1 + lateral, 2.38 - Math.min(1.27, t/76) + rng()*.28);
  return { open, cars, gap };
}

function interval(a,b,h) {
  const d=b-a;
  if(Math.abs(d)<1e-8) return Math.abs(a)<h?[0,1]:null;
  const l=(-h-a)/d, r=(h-a)/d;
  return [Math.max(0,Math.min(l,r)),Math.min(1,Math.max(l,r))];
}
export function sweptHit(x0,x1,z0,z1,hx,hz) {
  const x=interval(x0,x1,hx), z=interval(z0,z1,hz);
  return !!(x&&z&&Math.max(x[0],z[0])<Math.min(x[1],z[1]));
}

export class Run {
  constructor(seed=Date.now()) {
    this.rng = random(seed); this.time=0; this.forward=0; this.x=0; this.target=0;
    this.next=2.6; this.open=1; this.cars=[]; this.id=0;
    this.passed=0; this.close=0; this.speed=speedAt(0); this.fill();
    this.dragSteering=false; this.velocity=0;
    this.previous={x:0,forward:0,time:0,velocity:0};
  }
  fill() {
    while(this.next < this.time+5.5) {
      const wave = getWave(this.next, this.open, this.rng);
      // Gap is calculated for the transition into this wave, not out of it.
      if(this.id) this.next=Math.max(this.next,this.lastWave+wave.gap);
      for(const c of wave.cars) {
        const t=TYPES[c.type];
        this.cars.push({...c, id:++this.id, x:c.lane*LANE, world:distanceAt(this.next) - t.speed*(this.next-this.time), passed:false});
      }
      this.open=wave.open; this.lastWave=this.next; this.next+=1.08;
    }
  }
  sample(alpha) {
    const a=clamp(alpha,0,1),p=this.previous;
    return {x:mix(p.x,this.x,a),forward:mix(p.forward,this.forward,a),
      time:mix(p.time,this.time,a),velocity:mix(p.velocity,this.velocity,a)};
  }
  step(dt) {
    if(this.hit)return [];
    const oldX=this.x, oldF=this.forward;
    Object.assign(this.previous,{x:oldX,forward:oldF,time:this.time,velocity:this.velocity});
    this.time+=dt; this.speed=speedAt(this.time); this.forward=distanceAt(this.time);
    const delta=this.target-this.x;
    const rate=this.dragSteering?27:STEER;
    const response=this.dragSteering?42:23;
    this.x+=Math.sign(delta)*Math.min(Math.abs(delta)*(-Math.expm1(-dt*response)),rate*dt);
    this.velocity=(this.x-oldX)/dt;
    const events=[];
    this.fill();
    for(const c of this.cars) {
      const t=TYPES[c.type];
      const oldZ=c.world-oldF;
      c.world+=t.speed*dt;
      const z=c.world-this.forward;
      const hx=t.width/2+BODY_X, hz=t.length/2+BODY_Z;
      if(sweptHit(oldX-c.x,this.x-c.x,oldZ,z,hx,hz)){
        this.hit=c; events.push({type:'hit',car:c}); return events;
      }
      if(!c.passed && oldZ>=-.3 && z<-.3) {
        c.passed=true; this.passed++;
        const edge=Math.abs(this.x-c.x)-hx;
        const near=edge>=0 && edge<.85;
        if(near)this.close++;
        events.push({type:near?'close':'pass',side:Math.sign(c.x-this.x),big:c.type!==0});
      }
    }
    this.cars=this.cars.filter(c=>c.world>this.forward-45);
    return events;
  }
}
