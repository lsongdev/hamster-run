// "Night Shift" — original trance loop for Hamster Dash.
export const BPM = 168;
export const STEP_SECONDS = 60 / BPM / 4;
export const LOOP_STEPS = 20 * 16;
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
  const section = bar < 4 ? 'drive' : bar < 8 ? 'lift' : bar < 12 ? 'break' : 'drop';
  const breaking = section === 'break', drop = section === 'drop';
  const fill = beat >= 12 && (bar === 7 || bar === 11 || bar === 19);
  const pluck = [0,2,1,3,2,0,1,3][beat % 8];
  return {
    step, bar, beat, section, chord:chord.slice(1,4),
    kick: !breaking && beat % 4 === 0,
    clap: !breaking && (beat === 4 || beat === 12),
    roll: fill || (bar === 11 && beat % 2 === 0),
    hat: !breaking && (beat % 4 === 0 || beat % 4 === 2 || (bar >= 4 && beat % 2 === 1)),
    openHat: beat % 4 === 2, bright: drop || section === 'lift',
    gate: drop && [1,3,5,6,9,11,14].includes(beat),
    bass: breaking || beat % 4 === 0 ? null : chord[0] + (beat === 7 || beat === 15 ? 12 : 0),
    arp: !breaking && (bar > 1 || beat % 2 === 0) ? chord[1+pluck]+12 : null,
    lead: leadNotes.get((bar % 8)*16+beat) ?? null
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
  const notes=spread?[-spread,0,spread]:[0];
  for(const detune of notes){
    const o=ctx.createOscillator();o.type=shape;o.frequency.value=hz(midi);o.detune.value=detune;
    if(spread){const trim=ctx.createGain();trim.gain.value=.42;o.connect(trim).connect(filter);}else o.connect(filter);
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
// A separate accompaniment bus ducks into each kick without turning down drums.
export function createMusicMix(ctx,dry,noise) {
  const tone=ctx.createGain(), duck=ctx.createGain();
  tone.connect(duck).connect(dry);
  const tails=[];
  for(const [division,side] of [[3,-.82],[5,.82]]){
    const delay=ctx.createDelay(.8), echo=ctx.createGain(), feedback=ctx.createGain();
    delay.delayTime.value=division*STEP_SECONDS;echo.gain.value=.10;feedback.gain.value=.23;
    tone.connect(delay);delay.connect(feedback).connect(delay);delay.connect(echo);
    panInto(ctx,echo,dry,side);
    tails.push(delay,echo,feedback);
  }
  const impulse=ctx.createBuffer(2,Math.round(ctx.sampleRate*.52),ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let c=0;c<2;c++){
    const data=impulse.getChannelData(c);
    for(let i=0;i<data.length;i++)data[i]=samples[(i+c*997)%samples.length]*(1-i/data.length)**3;
  }
  const room=ctx.createConvolver(), wet=ctx.createGain();room.buffer=impulse;wet.gain.value=.14;
  tone.connect(room).connect(wet).connect(dry);
  return {tone,duck,dispose(){for(const n of [tone,duck,room,wet,...tails])n.disconnect();}};
}
export function scheduleBeat(ctx,out,buffer,index,at,mix=null){
  const b=arrangement(index), side=b.beat%4===2?.48:-.36;
  const tone=mix?.tone??out;
  if(b.kick){
    kick(ctx,out,at);
    if(mix){
      mix.duck.gain.setValueAtTime(.37,at);
      mix.duck.gain.exponentialRampToValueAtTime(1,at+STEP_SECONDS*2.8);
    }
  }
  if(b.clap||b.roll){
    noiseHit(ctx,out,buffer,at,{type:'bandpass',freq:1720,length:b.roll?.055:.102,level:b.roll?.115:.21,offset:.09});
    if(!b.roll)noiseHit(ctx,out,buffer,at+.016,{freq:3900,length:.078,level:.085,offset:.19});
  }
  if(b.hat)noiseHit(ctx,out,buffer,at,{freq:b.openHat?6900:8300,length:b.openHat?.127:.034,level:b.openHat?.142:.059,pan:side,offset:(b.beat%8)*.08});
  if(b.bass!==null){
    synth(ctx,out,at,b.bass,{shape:'sawtooth',level:.158,cut:1120,endCut:385,tail:.080});
    if(b.openHat)synth(ctx,out,at,b.bass-12,{shape:'sine',level:.095,cut:580,endCut:270,tail:.106});
  }
  if(b.beat===0){
    const padLevel=b.section==='break'?.046:.032;
    for(const [i,note] of b.chord.entries()){
      synth(ctx,tone,at,note+12,{shape:'sawtooth',level:padLevel,attack:.18,tail:1.48,cut:b.bright?2300:1280,endCut:1050,spread:12+i*4,pan:(i-1)*.44});
    }
  }
  if(b.gate)for(const [i,note] of b.chord.entries()){
    synth(ctx,tone,at,note+12,{shape:'sawtooth',level:.045,cut:3100,endCut:1100,tail:.067,spread:11,pan:(i-1)*.29});
  }
  if(b.arp!==null)synth(ctx,tone,at,b.arp,{shape:'triangle',level:b.bright?.10:.078,cut:4200,endCut:1050,tail:.105,pan:side});
  if(b.lead!==null){
    const drop=b.section==='drop', breaking=b.section==='break';
    synth(ctx,tone,at,b.lead,{shape:breaking?'triangle':'sawtooth',level:drop?.117:breaking?.12:.058,cut:drop?5300:3000,endCut:1200,tail:drop?.27:.18,spread:drop?18:breaking?0:9});
    if(drop)synth(ctx,tone,at,b.lead-12,{shape:'triangle',level:.046,cut:2200,endCut:660,tail:.22});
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
    this.mix=createMusicMix(ctx,this.bus,this.noise);
    this.next=ctx.currentTime+.037;
    this.timer=setInterval(()=>this.tick(),24);this.tick();
  }
  stop(){
    if(this.timer){clearInterval(this.timer);this.timer=null;}
    if(!this.bus)return;
    const bus=this.bus,mix=this.mix;this.bus=null;this.mix=null;
    bus.gain.setTargetAtTime(0,this.ctx.currentTime,.018);
    setTimeout(()=>{mix?.dispose();bus.disconnect();},120);
  }
  tick(){
    const {ctx,bus}=this;if(!bus||ctx.state!=='running')return;
    const now=ctx.currentTime;
    // Resume from a musical boundary if a throttled tab missed several beats.
    if(this.next<now-.11){this.next=now+.014;this.step=Math.ceil(this.step/4)*4;}
    while(this.next<now+.105){
      scheduleBeat(ctx,bus,this.noise,this.step++,Math.max(now,this.next),this.mix);
      this.next+=STEP_SECONDS;
    }
  }
}
