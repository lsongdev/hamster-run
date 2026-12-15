import { Music } from './music.mjs?v=5';

export class Sound {
  constructor(mode){this.mode=mode;this.enabled=mode!=='mute';this.playing=false;}
  unlock(){
    if(!this.enabled)return;
    try{
      if(!this.ctx){
        const Context=window.AudioContext||window.webkitAudioContext;
        if(!Context)return;
        const ctx=this.ctx=new Context();
        this.master=ctx.createGain();this.master.gain.value=.5;this.master.connect(ctx.destination);
        this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
        const d=this.noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
        const src=ctx.createBufferSource();src.buffer=this.noise;src.loop=true;
        this.wind=ctx.createBiquadFilter();this.wind.type='lowpass';this.wind.frequency.value=300;
        this.air=ctx.createGain();this.air.gain.value=0;
        src.connect(this.wind).connect(this.air).connect(this.master);src.start();
        this.music=new Music(ctx,this.master,this.noise);
      }
      if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});
    }catch{}
  }
  tone(freq,end,at,length,level,type='triangle'){
    const ctx=this.ctx;if(!ctx||!this.enabled||ctx.state!=='running')return;
    const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;
    o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(Math.max(30,end),at+length);
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.014);g.gain.exponentialRampToValueAtTime(.0001,at+length);
    o.connect(g).connect(this.master);o.start(at);o.stop(at+length+.01);
  }
  burst(length,level,freq,side=0){
    if(!this.ctx||!this.enabled||this.ctx.state!=='running')return;
    const ctx=this.ctx, now=ctx.currentTime,src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    src.buffer=this.noise;filter.type='lowpass';filter.frequency.setValueAtTime(freq,now);filter.frequency.exponentialRampToValueAtTime(160,now+length);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(level,now+.024);gain.gain.exponentialRampToValueAtTime(.0001,now+length);
    src.connect(filter).connect(gain);
    if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=side*.78;gain.connect(p).connect(this.master);} else gain.connect(this.master);
    src.start(now,Math.random());src.stop(now+length);
  }
  setMode(mode){
    const before=this.mode;
    this.mode=mode;this.enabled=mode!=='mute';
    if(this.enabled)this.unlock();
    if(this.playing&&mode==='music'&&before!=='music')this.music?.start();
    else if(mode!=='music')this.music?.stop();
    if(!this.enabled)this.air?.gain.setTargetAtTime(0,this.ctx.currentTime,.08);
    if(this.master)this.master.gain.setTargetAtTime(this.enabled?.5:0,this.ctx.currentTime,.035);
  }
  setPlaying(value,{restart=false}={}){
    this.playing=value;
    if(!this.ctx)return;
    this.air.gain.setTargetAtTime(0,this.ctx.currentTime,.09);
    if(value&&this.mode==='music')this.music?.start({restart});
    else this.music?.stop();
  }
  tick(speed){
    if(!this.ctx||!this.enabled||!this.playing||this.ctx.state!=='running')return;
    const now=this.ctx.currentTime,k=(speed-31)/51;
    this.wind.frequency.setTargetAtTime(430+k*830,now,.08);
    this.air.gain.setTargetAtTime(this.mode==='effects'?.054+k*.093:.047+k*.071,now,.1);
  }
  event(event){
    if(!this.ctx||!this.enabled)return;
    const now=this.ctx.currentTime;
    if(event.type==='hit'){this.burst(.48,.65,1250);this.tone(140,37,now,.34,.34,'sine');this.tone(570,150,now+.14,.23,.13);return;}
    this.burst(event.big?.4:.28,event.type==='close'?.37:.17,event.big?1020:1820,event.side);
    if(event.type==='close')this.tone(410,825,now+.025,.17,.08);
  }
}
