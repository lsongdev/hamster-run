const chords=[[50,57,62,65],[48,55,60,64],[46,53,58,62],[45,52,57,60]];
const midi=n=>440*2**((n-69)/12);
export class Sound {
  constructor(enabled){this.enabled=enabled;this.playing=false;this.phase=0;this.next=0;}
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
  setEnabled(value){
    this.enabled=value;if(value)this.unlock();
    if(this.master)this.master.gain.setTargetAtTime(value?.5:0,this.ctx.currentTime,.035);
  }
  setPlaying(value){this.playing=value;if(this.ctx){this.next=this.ctx.currentTime+.03;this.air.gain.setTargetAtTime(0,this.ctx.currentTime,.09);}}
  tick(speed){
    if(!this.ctx||!this.enabled||!this.playing||this.ctx.state!=='running')return;
    const now=this.ctx.currentTime,k=(speed-31)/51;
    this.wind.frequency.setTargetAtTime(430+k*830,now,.08);this.air.gain.setTargetAtTime(.054+k*.093,now,.1);
    if(this.next<now-.3)this.next=now;
    while(this.next<now+.09){
      const p=this.phase++, c=chords[Math.floor(p/8)%4];
      if(p%2===0)this.tone(midi(c[0]-12),midi(c[0]-12),this.next,.18,.062,'sine');
      const n=midi(c[[0,2,1,3,2,1,3,1][p%8]]);
      this.tone(n,n,this.next,.17,p%4===0?.035:.020);
      if(p%4===0)this.tone(76,43,this.next,.082,.10,'sine');
      else if(p%4===2)this.burst(.058,.061,1930);
      this.next+=.134;
    }
  }
  event(event){
    if(!this.ctx||!this.enabled)return;
    const now=this.ctx.currentTime;
    if(event.type==='hit'){this.burst(.48,.65,1250);this.tone(140,37,now,.34,.34,'sine');this.tone(570,150,now+.14,.23,.13);return;}
    this.burst(event.big?.4:.28,event.type==='close'?.37:.17,event.big?1020:1820,event.side);
    if(event.type==='close')this.tone(410,825,now+.025,.17,.08);
  }
}
