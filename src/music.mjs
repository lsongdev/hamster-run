// "Night Shift" — original trance loop for Hamster Dash.
export const BPM = 168;
export const STEP_SECONDS = 60 / BPM / 4;
export const LOOP_STEPS = 20 * 16;
// One triad per bar: Am – F – C – G. First note is the bass root.
const harmony = [[45,57,60,64],[41,53,57,60],[36,55,60,64],[43,55,59,62]];
// Original eight-bar hook; the drop opens with its higher-register answer.
const motif = [[0,76],[3,72],[6,69],[8,72],[11,76],[14,79],[16,77],[19,76],[22,72],[24,69],[27,72],[30,77],[32,79],[35,76],[38,72],[40,76],[43,79],[46,84],[48,83],[51,79],[54,74],[56,79],[59,74],[62,71],[64,81],[67,76],[70,72],[72,76],[75,81],[78,84],[80,84],[83,81],[86,77],[88,81],[91,77],[94,72],[96,79],[99,84],[102,88],[104,84],[107,79],[110,76],[112,83],[115,79],[118,74],[120,79],[123,83],[126,74]];
const leadNotes = new Map(motif);
const hz = n => 440 * 2 ** ((n - 69) / 12);
const floor = .0001;

export function arrangement(index) {
  const step=(index%LOOP_STEPS+LOOP_STEPS)%LOOP_STEPS;
  const bar=step>>4, beat=step&15, chord=harmony[bar&3];
  const section=bar<4?'drive':bar<8?'lift':bar<12?'break':'drop';
  const breaking=section==='break', drop=section==='drop';
  const build=breaking?Math.max(0,((bar-10)*16+beat)/31):0;
  const roll=breaking ? (bar===10&&beat%4===2)||(bar===11&&(beat<8?beat%2===0:true)) : (bar===7||bar===19)&&beat>=14;
  const pluck=[0,2,1,2,0,1,2,1,0,2,1,2,0,1,2,1][beat];
  return {
    step,bar,beat,section,build,chord:chord.slice(1),
    kick:!breaking&&beat%4===0,
    clap:!breaking&&(beat===4||beat===12),
    roll,
    hat:!breaking&&(beat%4===2||beat%4===0||(drop&&beat%2===1)),
    openHat:!breaking&&beat%4===2,
    bright:drop||section==='lift',
    gate:drop&&[1,3,5,6,9,11,13,15].includes(beat),
    bass:breaking||beat%4===0?null:chord[0]+(beat===15?12:0),
    arp:breaking?(bar>=10&&beat%2===0?chord[1+pluck]+12:null):chord[1+pluck]+12+(drop&&beat===14?12:0),
    lead:breaking&&beat%2!==0?null:(leadNotes.get(((drop?4+(bar-12)%8:bar%8)%8)*16+beat)??null),
    sweep:bar===7&&beat===8||bar===11&&beat===8,
    crash:bar===12&&beat===0,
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
  o.frequency.setValueAtTime(185,at);o.frequency.exponentialRampToValueAtTime(56,at+.031);o.frequency.exponentialRampToValueAtTime(45,at+.145);
  envelope(g.gain,at,.57,.003,.17);
  o.connect(g).connect(out);o.start(at);o.stop(at+.18);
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
    delay.delayTime.value=division*STEP_SECONDS;echo.gain.value=.14;feedback.gain.value=.30;
    tone.connect(delay);delay.connect(feedback).connect(delay);delay.connect(echo);
    panInto(ctx,echo,duck,side);
    tails.push(delay,echo,feedback);
  }
  const impulse=ctx.createBuffer(2,Math.round(ctx.sampleRate*.52),ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for(let c=0;c<2;c++){
    const data=impulse.getChannelData(c);
    for(let i=0;i<data.length;i++)data[i]=samples[(i+c*997)%samples.length]*(1-i/data.length)**3;
  }
  const room=ctx.createConvolver(), wet=ctx.createGain();room.buffer=impulse;wet.gain.value=.13;
  tone.connect(room).connect(wet).connect(duck);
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
  if(b.clap){
    noiseHit(ctx,out,buffer,at,{type:'bandpass',freq:1720,length:.102,level:.22,offset:.09});
    noiseHit(ctx,out,buffer,at+.016,{freq:3900,length:.078,level:.09,offset:.19});
  }
  if(b.roll)noiseHit(ctx,out,buffer,at,{type:'bandpass',freq:1600+b.build*1400,length:.058,level:.07+b.build*.12,offset:.09});
  if(b.sweep){
    // Rising filtered noise over the last two beats, just before the next phrase.
    const src=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), g=ctx.createGain();
    const duration=STEP_SECONDS*8;
    src.buffer=buffer;filter.type='bandpass';filter.Q.value=.8;
    filter.frequency.setValueAtTime(450,at);
    filter.frequency.exponentialRampToValueAtTime(8700,at+duration);
    g.gain.setValueAtTime(floor,at);g.gain.exponentialRampToValueAtTime(.17,at+duration*.88);
    g.gain.exponentialRampToValueAtTime(floor,at+duration);
    src.connect(filter).connect(g).connect(out);src.start(at,.2);src.stop(at+duration);
  }
  if(b.crash)noiseHit(ctx,out,buffer,at,{freq:5200,length:.65,level:.18,offset:.22});
  if(b.hat)noiseHit(ctx,out,buffer,at,{freq:b.openHat?6900:8300,length:b.openHat?.127:.034,level:b.openHat?.142:.059,pan:side,offset:(b.beat%8)*.08});
  if(b.bass!==null){
    const accent=b.beat%4===2;
    synth(ctx,out,at,b.bass,{shape:'sawtooth',level:accent?.15:.12,cut:b.bright?1600:1050,endCut:340,attack:.004,tail:.081});
    synth(ctx,out,at,b.bass-12,{shape:'sine',level:accent?.12:.085,cut:560,endCut:260,attack:.004,tail:.079});
  }
  if(b.beat===0){
    const padLevel=b.section==='break'?.057:b.section==='drop'?.038:.030;
    for(const [i,note] of b.chord.entries()){
      synth(ctx,tone,at,note+12,{shape:'sawtooth',level:padLevel,attack:.18,tail:1.48,cut:b.bright?3400:b.section==='break'?1950+b.build*2200:1450,endCut:1050,spread:16+i*4,pan:(i-1)*.44});
    }
  }
  if(b.gate)for(const [i,note] of b.chord.entries()){
    synth(ctx,tone,at,note+12,{shape:'sawtooth',level:.045,cut:3100,endCut:1100,tail:.067,spread:11,pan:(i-1)*.29});
  }
  if(b.arp!==null)synth(ctx,tone,at,b.arp,{shape:'sawtooth',level:b.bright?.065:.042,cut:b.bright?4800:2800,endCut:780,attack:.003,tail:.108,pan:side});
  if(b.lead!==null){
    const drop=b.section==='drop', breaking=b.section==='break';
    synth(ctx,tone,at,b.lead,{shape:breaking?'triangle':'sawtooth',level:drop?.125:breaking?.08:.063,cut:drop?6200:breaking?2200:3400,endCut:1400,tail:drop?.27:.18,spread:drop?23:breaking?0:11});
    if(drop)synth(ctx,tone,at,b.lead-12,{shape:'triangle',level:.046,cut:2200,endCut:660,tail:.22});
  }
}
export class Music {
  constructor(ctx,output,noise){this.ctx=ctx;this.output=output;this.noise=noise;this.step=0;}
  start({restart=false}={}){
    this.stop();
    if(restart)this.step=0;
    const {ctx}=this;
    this.bus=ctx.createGain();this.bus.gain.value=0;
    // Keep the dense drop under control without compressing vehicle effects.
    this.limiter=ctx.createDynamicsCompressor();
    this.limiter.threshold.value=-12;this.limiter.knee.value=16;this.limiter.ratio.value=3;
    this.limiter.attack.value=.004;this.limiter.release.value=.12;
    this.bus.connect(this.limiter).connect(this.output);
    this.bus.gain.setTargetAtTime(.94,ctx.currentTime,.027);
    this.mix=createMusicMix(ctx,this.bus,this.noise);
    this.next=ctx.currentTime+.037;
    this.timer=setInterval(()=>this.tick(),24);this.tick();
  }
  stop(){
    if(this.timer){clearInterval(this.timer);this.timer=null;}
    if(!this.bus)return;
    const bus=this.bus,mix=this.mix,limiter=this.limiter;this.bus=null;this.mix=null;this.limiter=null;
    bus.gain.setTargetAtTime(0,this.ctx.currentTime,.018);
    setTimeout(()=>{mix?.dispose();bus.disconnect();limiter?.disconnect();},120);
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
