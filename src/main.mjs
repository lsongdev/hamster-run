import { Run, ROAD_EDGE, STEER, STEP, clamp, dragSensitivity } from './run.mjs?v=2';
import { World } from './world.mjs?v=5';
import { Sound } from './audio.mjs?v=6';

const $=id=>document.getElementById(id), canvas=$('view');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const save=(key,n)=>{try{localStorage.setItem(key,JSON.stringify(n));}catch{}};
const audioModes=['music','effects','mute'];
const audioNames={music:'背景音乐 + 音效',effects:'仅车速音效',mute:'静音'};
const audioIcons={music:'♫',effects:'FX',mute:'♫'};
const previousAudio=read('hamster.audioMode',null);
const sound=new Sound(audioModes.includes(previousAudio)?previousAudio:read('hamster.sound',true)?'music':'mute');
let world,run=new Run(42),mode='ready',last=0,acc=0,anim=0;
let pressed=new Set(), pointer=null, lastX=0, effectUntil=0, noticeTimer;
let best=Math.max(0,Number(read('hamster.best',0))||0);
const keys=new Set(['ArrowLeft','ArrowRight','KeyA','KeyD']);
function status(text){
  $('status').textContent=text;clearTimeout(noticeTimer);
  if(text)noticeTimer=setTimeout(()=>$('status').textContent='',2500);
}
function ui(){
  document.body.classList.toggle('running',mode==='run'||mode==='pause');
  $('intro').hidden=mode!=='ready';
  $('footer').hidden=mode!=='ready';
  $('results').hidden=mode!=='result';
  $('paused').hidden=mode!=='pause';
  $('pause').hidden=mode!=='run';$('pause').textContent='Ⅱ';
  $('meters').classList.toggle('is-hidden',mode==='ready'||mode==='result');
  $('face').classList.toggle('is-hidden',!['run','pause'].includes(mode));
  $('sound').setAttribute('aria-pressed',String(sound.enabled));
  $('sound').textContent=audioIcons[sound.mode];
  $('sound').title=audioNames[sound.mode]+' · 点击切换';
  $('sound').setAttribute('aria-label',$('sound').title);
  $('sound').dataset.mode=sound.mode;
}
function start(){
  if(!world||mode==='run')return;
  sound.unlock();
  world.clearTraffic();world.resetCamera();
  run=new Run();mode='run';anim=0;acc=0;pointer=null;effectUntil=0;pressed.clear();
  $('effect').classList.remove('show');$('flash').classList.remove('hit');
  sound.setPlaying(true,{restart:true});ui();world.resize();
}
function pause(){
  if(mode!=='run')return;
  mode='pause';pointer=null;pressed.clear();acc=0;sound.setPlaying(false);ui();
  $('resume').focus({preventScroll:true});
}
function resume(){
  if(mode!=='pause')return;
  sound.unlock();mode='run';acc=0;sound.setPlaying(true);ui();world.resize();
}
function finish(){
  const score=Math.floor(run.forward);
  const record=score>best;
  if(record){best=score;save('hamster.best',best);}
  const scores=read('hamster.history',[]);
  const history=(Array.isArray(scores)?scores:[]).filter(n=>Number.isFinite(n));
  history.push(score);history.sort((a,b)=>b-a);save('hamster.history',history.slice(0,5));
  $('result-distance').textContent=score.toLocaleString('en-US');
  $('best').textContent=best.toLocaleString('en-US')+' m';
  $('near-score').textContent=run.close+' 次';
  $('history').textContent=history.slice(0,5).map(n=>n.toLocaleString('en-US')+' m').join('  ·  ');
  $('result-tag').lastChild.textContent=record?' NEW PERSONAL BEST':' RUN COMPLETE';
  mode='result';ui();$('retry').focus({preventScroll:true});
}
function event(e){
  sound.event(e);
  if(e.type==='hit'){
    mode='crash';anim=0;sound.setPlaying(false);ui();
    $('effect').classList.remove('show');$('flash').classList.add('hit');
  } else if(e.type==='close'){
    if(!reduced)world.cameraAccent();
    effectUntil=run.time+.75;$('effect').textContent='擦肩而过！';$('effect').classList.add('show');
  }
}
let hud=0;
function loop(now){
  const dt=last?Math.min((now-last)/1000,.075):0;last=now;
  if(mode==='run'){
    acc+=dt;
    const dir=Number(pressed.has('ArrowRight')||pressed.has('KeyD'))-Number(pressed.has('ArrowLeft')||pressed.has('KeyA'));
    while(acc>=STEP&&mode==='run'){
      if(dir){run.dragSteering=false;run.target=clamp(run.target+dir*STEER*STEP,-ROAD_EDGE,ROAD_EDGE);}
      for(const e of run.step(STEP))event(e);
      acc-=STEP;
    }
    if(run.time>=effectUntil)$('effect').classList.remove('show');
    sound.tick(run.speed);
    if(now-hud>80){hud=now;$('distance').textContent=Math.floor(run.forward).toLocaleString('en-US');$('speed').textContent=Math.round(run.speed*3.6);}
  } else if(mode!=='pause'){
    anim+=dt;
    if(mode==='crash'&&anim>(reduced?.42:1.45))finish();
  }
  world.draw(run,mode,mode==='result'?Math.min(anim,2.75):anim,mode==='run'?run.sample(acc/STEP):run,{dt,reduced});
  requestAnimationFrame(loop);
}
function down(e){
  if(mode!=='run'||pointer!==null||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;
  pointer=e.pointerId;lastX=e.clientX;
  run.target=run.x;run.dragSteering=true;
  canvas.setPointerCapture(pointer);e.preventDefault();
}
function move(e){
  if(pointer!==e.pointerId||mode!=='run')return;
  const delta=e.clientX-lastX;lastX=e.clientX;
  run.target=clamp(run.target+delta*dragSensitivity(canvas.clientWidth),-ROAD_EDGE,ROAD_EDGE);
}
function release(e){if(pointer===e.pointerId)pointer=null;}
canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);
for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
addEventListener('keydown',e=>{
  if(keys.has(e.code)&&mode==='run'){pressed.add(e.code);e.preventDefault();}
  if(e.repeat || e.altKey||e.ctrlKey||e.metaKey)return;
  if(e.code==='Escape'||e.code==='KeyP'){if(mode==='run')pause();else if(mode==='pause')resume();}
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();if(mode==='pause')resume();else if(mode==='ready'||mode==='result')start();}
});
addEventListener('keyup',e=>pressed.delete(e.code));
addEventListener('blur',()=>{pressed.clear();pointer=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
$('start').addEventListener('click',start);$('retry').addEventListener('click',start);
$('pause').addEventListener('click',pause);$('resume').addEventListener('click',resume);
$('sound').addEventListener('click',()=>{
  const next=audioModes[(audioModes.indexOf(sound.mode)+1)%audioModes.length];
  sound.setMode(next);save('hamster.audioMode',next);
  ui();status(audioNames[next]);
});
$('share').addEventListener('click',async()=>{
  const text='我在《暴走仓鼠》跑了 '+Math.floor(run.forward)+' 米，擦身而过 '+run.close+' 次！';
  const url=new URL('./',location.href).href;
  try{
    if(navigator.share){await navigator.share({title:'暴走仓鼠',text,url});return;}
    await navigator.clipboard.writeText(text+' '+url);status('成绩和链接已复制');
  }catch(e){if(e.name!=='AbortError')status('当前浏览器无法分享，复制页面地址也可以。');}
});
try{
  world=new World(canvas,$('face'));
  addEventListener('resize',()=>world.resize());
  canvas.addEventListener('webglcontextlost',()=>{pause();status('3D 渲染已中断，刷新页面即可重开。');});
  ui();requestAnimationFrame(loop);
}catch(e){
  console.error(e);$('start').disabled=true;status('无法启动 3D。请在支持 WebGL 的 Safari、Chrome 或 Edge 中打开。');
}
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
