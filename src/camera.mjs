const limit=(n,a,b)=>Math.min(b,Math.max(a,n));
export function cameraMotion(rig,{velocity=0,dt=0,running=true,reduced=false}={}){
  const target=running&&!reduced?limit(velocity/24,-1,1):0;
  const scale=1-Math.exp(-Math.max(0,dt)*(Math.sign(rig.bank)!==Math.sign(target)?7:10));
  const bank=running?rig.bank+(target-rig.bank)*scale:rig.bank;
  const pulse=running?rig.pulse*Math.exp(-dt*5):rig.pulse;
  return {
    bank,pulse,
    roll:reduced?0:-bank*.070,
    offset:reduced?0:-bank*.29,
    look:reduced?0:bank*.84,
    zoom:reduced?0:Math.abs(bank)*1.9+pulse*2.4
  };
}
export function introEase(progress){const t=limit(progress,0,1);return t*t*(3-2*t);}
