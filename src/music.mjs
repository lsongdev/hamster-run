// "Night Shift" — original 8-bar trance loop for Hamster Dash.
export const BPM = 168;
export const STEP_SECONDS = 60 / BPM / 4;
export const LOOP_STEPS = 128;
const harmony = [
  [38, 50, 53, 57, 64], // Dm(add9)
  [34, 50, 53, 57, 62], // Bbmaj7
  [43, 50, 55, 58, 62], // Gm
  [33, 49, 52, 55, 61], // A7
];
const motif = [
  [0, 69], [3, 72], [6, 77], [9, 76], [12, 72],
  [16, 65], [19, 69], [22, 74], [25, 72], [28, 69],
  [32, 67], [35, 70], [38, 74], [42, 77], [45, 74],
  [48, 73], [51, 69], [54, 76], [57, 79], [60, 76], [62, 73],
  [64, 81], [67, 77], [70, 76], [73, 72], [76, 69],
  [80, 77], [83, 74], [86, 69], [91, 72], [94, 77],
  [96, 79], [99, 82], [102, 81], [105, 77], [108, 74],
  [112, 76], [115, 79], [118, 85], [121, 81], [124, 76], [126, 73],
];
const leadNotes = new Map(motif);
const hz = n => 440 * 2 ** ((n - 69) / 12);
const floor = .0001;

export function arrangement(index) {
  const step = (index % LOOP_STEPS + LOOP_STEPS) % LOOP_STEPS;
  const bar = step >> 4, beat = step & 15, chord = harmony[bar & 3];
  const fill = (bar & 3) === 3 && beat >= 12;
  return {
    step, kick: beat % 4 === 0, clap: beat === 4 || beat === 12 || (fill && beat === 15),
    hat: beat % 2 === 0 || (bar >= 4 && beat % 4 === 3),
    openHat: beat % 4 === 2, bright: bar >= 4, fill,
    bass: beat % 4 === 0 ? null : chord[0] + (beat === 7 || beat === 15 ? 12 : 0),
    arp: beat % 2 === 0 ? chord[1 + ([0,2,1,3,2,1,3,0][beat >> 1])] + 12 : null,
    lead: leadNotes.get(step) ?? null
  };
}
function envelope(gain,at,level,attack,tail) {
  gain.setValueAtTime(floor,at);
  gain.exponentialRampToValueAtTime(level,at+attack);
  gain.exponentialRampToValueAtTime(floor,at+tail);
}
function panInto(ctx,node,out,where) {
  if (!where || !ctx.createStereoPanner) { node.connect(out); return; }
  const pan=ctx.createStereoPanner();pan.pan.value=where;node.connect(pan).connect(out);
}
function synth(ctx,out,at,midi,{shape='triangle',level=.065,tail=.18,attack=.007,cut=2300,endCut=720,spread=0,pan=0}={}) {
  const voice=ctx.createGain(), filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=.7;
  filter.frequency.setValueAtTime(cut,at);
  filter.frequency.exponentialRampToValueAtTime(endCut,at+tail);
  envelope(voice.gain,at,level,attack,tail);
  filter.connect(voice);panInto(ctx,voice,out,pan);
  const notes=spread?[-spread,spread]:[0];
  for(const detune of notes){
    const o=ctx.createOscillator();o.type=shape;o.frequency.value=hz(midi);o.detune.value=detune;
    if(spread){const trim=ctx.createGain();trim.gain.value=.58;o.connect(trim).connect(filter);}else o.connect(filter);
    o.start(at);o.stop(at+tail+.008);
  }
}
function kick(ctx,out,at){
  const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';
  o.frequency.setValueAtTime(162,at);o.frequency.exponentialRampToValueAtTime(55,at+.048);o.frequency.exponentialRampToValueAtTime(45,at+.20);
  envelope(g.gain,at,.46,.006,.235);
  o.connect(g).connect(out);o.start(at);o.stop(at+.24);
}
function noiseHit(ctx,out,buffer,at,{type='highpass',freq=5700,length=.07,level=.065,pan=0,offset=0}={}){
  const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=buffer;f.type=type;f.frequency.value=freq;f.Q.value=.72;
  envelope(g.gain,at,level,.004,length);
  src.connect(f).connect(g);panInto(ctx,g,out,pan);
  src.start(at,offset);src.stop(at+length+.004);
}
export function scheduleBeat(ctx,out,buffer,index,at){
  const b=arrangement(index), side=b.step%4===2?.32:-.21;
  if(b.kick)kick(ctx,out,at);
  if(b.clap){
    noiseHit(ctx,out,buffer,at,{type:'bandpass',freq:1720,length:.102,level:.21,offset:.09});
    noiseHit(ctx,out,buffer,at+.016,{freq:3900,length:.078,level:.085,offset:.19});
  }
  if(b.hat)noiseHit(ctx,out,buffer,at,{freq:b.openHat?6900:8300,length:b.openHat?.108:.039,level:b.openHat?.135:.070,pan:side,offset:(b.step%8)*.08});
  if(b.bass!==null){
    synth(ctx,out,at,b.bass,{shape:'sawtooth',level:.13,cut:1010,endCut:390,tail:.077});
    if(b.openHat)synth(ctx,out,at,b.bass-12,{shape:'sine',level:.095,cut:580,endCut:270,tail:.112});
  }
  if(b.arp!==null)synth(ctx,out,at,b.arp,{shape:'triangle',level:b.bright?.103:.086,cut:4300,endCut:1200,tail:.138,pan:side});
  if(b.lead!==null){
    synth(ctx,out,at,b.lead,{shape:'sawtooth',level:b.bright?.092:.062,cut:b.bright?4200:3000,endCut:980,tail:.23,spread:b.bright?13:8});
    synth(ctx,out,at+STEP_SECONDS*3,b.lead,{shape:'triangle',level:.025,cut:2500,endCut:840,tail:.18,pan:side*1.8});
  }
}
export class Music {
  constructor(ctx,output,noise){this.ctx=ctx;this.output=output;this.noise=noise;this.step=0;}
  start({restart=false}={}){
    this.stop();
    if(restart)this.step=0;
    const {ctx}=this;
    this.bus=ctx.createGain();this.bus.gain.value=0;this.bus.connect(this.output);
    this.bus.gain.setTargetAtTime(.94,ctx.currentTime,.027);
    this.next=ctx.currentTime+.037;
    this.timer=setInterval(()=>this.tick(),24);this.tick();
  }
  stop(){
    if(this.timer){clearInterval(this.timer);this.timer=null;}
    if(!this.bus)return;
    const bus=this.bus;this.bus=null;
    bus.gain.setTargetAtTime(0,this.ctx.currentTime,.018);
    setTimeout(()=>bus.disconnect(),120);
  }
  tick(){
    const {ctx,bus}=this;if(!bus||ctx.state!=='running')return;
    const now=ctx.currentTime;
    // Resume from a musical boundary if a throttled tab missed several beats.
    if(this.next<now-.11){this.next=now+.014;this.step=Math.ceil(this.step/4)*4;}
    while(this.next<now+.105){
      scheduleBeat(ctx,bus,this.noise,this.step++,Math.max(now,this.next));
      this.next+=STEP_SECONDS;
    }
  }
}
