import * as T from 'three';
import { cameraMotion, introEase } from './camera.mjs?v=5';
import { LANE, TYPES, routeX, routeY, mix, clamp, random } from './run.mjs?v=2';

const sphere=new T.SphereGeometry(1,20,14);
const box=new T.BoxGeometry(1,1,1);
const cylinder=new T.CylinderGeometry(1,1,1,14);
const cone=new T.ConeGeometry(1,1,10);
const carShadow=new T.CircleGeometry(1,22);
const hemisphere=new T.SphereGeometry(1,18,10,0,Math.PI*2,0,Math.PI/2);
const v=(x,y,z)=>new T.Vector3(x,y,z);
const mat=(color,extra)=>new T.MeshStandardMaterial({color,roughness:.73,...extra});
function mesh(parent,geometry,material,sx,sy,sz,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material); m.scale.set(sx,sy,sz); m.position.set(x,y,z); parent.add(m); return m;
}
const fur=mat(0xd59457), golden=mat(0xe2aa71), cream=mat(0xffe7bd), pink=mat(0xe69b8d), dark=mat(0x291b1a,{roughness:.2}), shine=new T.MeshBasicMaterial({color:0xfff5e1});
function hamster(){
  const root=new T.Group(), legs=[], eyes=[];
  mesh(root,sphere,fur,.54,.48,.77,0,.53,.15);
  mesh(root,sphere,cream,.47,.33,.65,0,.39,.13);
  mesh(root,sphere,fur,.52,.41,.48,0,.75,-.48);
  mesh(root,sphere,golden,.36,.31,.33,0,.83,-.65);
  const ears=[];
  for(const s of [-1,1]){
    const ear=new T.Group(); ear.position.set(s*.35,1.005,-.43); ear.rotation.z=s*-.26; root.add(ear); ears.push(ear);
    mesh(ear,sphere,fur,.176,.225,.10);
    mesh(ear,sphere,pink,.125,.156,.055,0,.025,-.071);
    mesh(ear,sphere,golden,.134,.177,.05,0,-.015,.061);
    mesh(ear,sphere,fur,.12,.14,.025,0,-.007,.102);
    mesh(root,sphere,cream,.24,.20,.22,s*.23,.62,-.75);
    mesh(root,sphere,pink,.054,.032,.018,s*.34,.63,-.917);
    const eye=mesh(root,sphere,dark,.062,.076,.044,s*.243,.8,-.865); eyes.push(eye);
    mesh(root,sphere,shine,.02,.023,.01,s*.243-.012,.821,-.902);
    for(const side of [-1,1]){
      const foot=mesh(root,sphere,cream,.115,.105,.19,s*.34,.20,side*.49);
      legs.push(foot);
    }
  }
  mesh(root,sphere,cream,.20,.14,.16,0,.66,-.84);
  mesh(root,sphere,pink,.077,.049,.05,0,.733,-.979);
  mesh(root,sphere,dark,.021,.012,.009,0,.655,-.987);
  mesh(root,sphere,golden,.115,.115,.14,0,.46,.869);
  return {root,legs,ears,eyes};
}

const paint=[0xd36d50,0x7698a8,0xe8bf6c,0x384c59,0xd8ddd4,0xa65b52,0x4b7668,0xe8a565].map(c=>mat(c,{metalness:.2,roughness:.42}));
const black=mat(0x22232a), trim=mat(0x839199,{roughness:.52}), windowMat=mat(0x233d4c,{roughness:.25,metalness:.3}), red=mat(0xd52a27,{emissive:0xbb2211,emissiveIntensity:.7}), yellow=mat(0xffdb9b,{emissive:0xffb966,emissiveIntensity:.4}), chrome=mat(0x545d67,{metalness:.5});
const shadowMat=new T.MeshBasicMaterial({color:0x20242a,transparent:true,opacity:.19,depthWrite:false});
function vehicle(type,color){
  const {length:l,width:w,height:h,kind}=TYPES[type], m=paint[color]; const g=new T.Group();
  const shadow=mesh(g,carShadow,shadowMat,w*.73,l*.57,1,0,.031,0);shadow.rotation.x=-Math.PI/2;
  mesh(g,box,black,w*.92,.24,l*.92,0,.315,0);
  mesh(g,box,m,w,.48,l*.98,0,.60,0);
  if(kind==='car'){
    mesh(g,box,m,w*.94,.29,l*.94,0,.82,0);
    mesh(g,box,windowMat,w*.83,.42,l*.48,0,1.044,-l*.075);
    mesh(g,box,m,w*.87,.10,l*.48,0,1.266,-l*.075);
    mesh(g,box,m,.09,.40,l*.055,-w*.42,1.043,-l*.02);
    mesh(g,box,m,.09,.40,l*.055,w*.42,1.043,-l*.02);
    mesh(g,box,chrome,w*.91,.10,.115,0,.47,l*.498);
  }else if(kind==='truck'){
    mesh(g,box,m,w*.94,1.48,l*.27,0,1.18,-l*.357);
    mesh(g,box,windowMat,w*.79,.48,.07,0,1.53,-l*.498);
    mesh(g,box,windowMat,w*.955,.45,l*.17,0,1.50,-l*.365);
    mesh(g,box,m,w*.98,h-.54,l*.69,0,h*.5+.27,l*.145);
    mesh(g,box,trim,w*.89,h-.83,.036,0,h*.5+.25,l*.497);
    mesh(g,box,chrome,w*.87,.105,.06,0,.54,l*.52);
    mesh(g,box,chrome,.025,h-.88,.039,0,h*.5+.25,l*.52);
    for(let y=1;y<h-.15;y+=.2)mesh(g,box,m,w*.86,.028,.021,0,y,l*.52);
  }else{
    mesh(g,box,m,w*.96,h-.55,l*.975,0,h*.5+.275,0);
    mesh(g,box,windowMat,w*.85,.66,.085,0,h*.66,l*.493);
    mesh(g,box,windowMat,w*.85,.66,.085,0,h*.66,-l*.493);
    for(const s of [-1,1])for(let j=-2;j<=2;j++)mesh(g,box,windowMat,.05,.67,l*.15,s*w*.482,h*.67,j*l*.176);
    mesh(g,box,cream,w*.976,.102,l*.98,0,h*.44,0);
  }
  for(const s of [-1,1]){
    const wheelR=kind==='car'?.305:.40;
    for(const z of kind==='truck'?[-l*.34,l*.25,l*.395]:[-l*.30,l*.31]) {
      const tire=mesh(g,cylinder,black,wheelR,.18,wheelR,s*w*.455,wheelR,z); tire.rotation.z=Math.PI/2;
      const hub=mesh(g,cylinder,trim,wheelR*.55,.026,wheelR*.55,s*w*.507,wheelR,z);hub.rotation.z=Math.PI/2;
    }
    mesh(g,box,red,w*.198,.13,.055,s*w*.35,.70,l*.505);
    mesh(g,box,yellow,w*.17,.14,.045,s*w*.35,.70,-l*.504);
  }
  mesh(g,box,cream,w*.215,.093,.02,0,.60,l*.528);
  return g;
}

const palettes=[
  [0x9bc4dd,0xeadbc2,0x778c5a,0x505358,0xffe0ad,2.15],
  [0xb99ac0,0xffc68d,0x71614e,0x484358,0xffa477,1.9],
  [0x192642,0x4b6179,0x384b4c,0x343747,0x9ab5e8,.63],
  [0x7b93bf,0xf1b6a1,0x657b65,0x515061,0xffbf95,1.55],
  [0x9bc4dd,0xeadbc2,0x778c5a,0x505358,0xffe0ad,2.15],
];
const paletteTime=[0,44,86,141,179];
const colors=Array.from({length:6},()=>new T.Color());
const trees=[mat(0x607944),mat(0x4d6d49),mat(0x788752),mat(0x526f5c)];
const trunk=mat(0x6f6150), grass=mat(0x748658), grass2=mat(0x84936a);
const asphalt=mat(0x505358), shoulder=mat(0xc9ad8b), white=mat(0xf2ead7);
const rail=mat(0xaab0aa,{metalness:.28}), posts=mat(0x646e70), lampMat=mat(0xffedbf,{emissive:0xffd498,emissiveIntensity:.7});
const segLen=7, roadWidth=LANE*3+1.18;
function stretch(m,x1,y1,z1,x2,y2,z2,sx,sz){
  m.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2);
  const direction=AXIS.set(x2-x1,y2-y1,z2-z1);
  m.scale.set(sx,direction.length(),sz);
  m.quaternion.setFromUnitVectors(UP,direction.normalize());
}
const UP=v(0,1,0), AXIS=v(0,0,0);
function section(i){
  const g=new T.Group();
  const elements=[];
  const strip=(m,x,w,y,length=segLen+.27)=>{
    const o=mesh(g,box,m,w,.04,length,x,y,0);
    elements.push({o,x,w,y,length}); return o;
  };
  strip(grass,0,147,-.101);
  strip(shoulder,0,roadWidth+.52,-.017);
  strip(asphalt,0,roadWidth,.009);
  for (const s of [-1,1]){
    strip(white,s*LANE/2,.095,.035,3.25);
    strip(white,s*(roadWidth/2-.29),.105,.035);
  }
  const rails=[];
  for(const s of [-1,1]){
    const x=s*(roadWidth/2+.47);
    rails.push({node:mesh(g,box,rail,.16,.18,segLen),x});
    mesh(g,box,posts,.12,.69,.13,x,.36,0);
  }
  const rng=random(i+175);
  for(const s of [-1,1]){
    if(i%4===0){
      const x=s*(roadWidth/2+1.9);
      mesh(g,cylinder,posts,.06,3.45,.06,x,1.72,-2);
      mesh(g,box,rail,1.08,.09,.13,x-s*.47,3.44,-2);
      mesh(g,box,lampMat,.30,.08,.22,x-s*.94,3.39,-2);
    }
    for(let j=0;j<3;j++){
      const x=s*(7+rng()*17),z=(rng()-.5)*5.8,h=1.22+rng()*3.1;
      mesh(g,cylinder,trunk,.105,h*.5,.11,x,h*.25,z);
      mesh(g,j%2?cone:sphere,trees[Math.floor(rng()*trees.length)],h*.44,h*.71,h*.42,x,h*.71,z);
    }
    const x=s*(11+18*rng());
    mesh(g,hemisphere,grass2,5.5,1.2+rng()*4,7,x,-.14,0);
  }
  return {g, rails, elements};
}

// Each repeated piece of road or scenery shares one render submission per
// material/geometry pair, including when viewed in the second camera.
function sectionBatches(scene,sections) {
  const groups=new Map();
  for (const {g} of sections) for (const o of g.children) {
    const key=o.geometry.uuid+':'+o.material.uuid;
    if(!groups.has(key))groups.set(key,[]);
    o.updateMatrix();
    groups.get(key).push(o);
  }
  return [...groups.values()].map(nodes=>{
    const batch=new T.InstancedMesh(nodes[0].geometry,nodes[0].material,nodes.length);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled=false;
    scene.add(batch);
    return {batch,nodes};
  });
}

export class World {
  constructor(canvas,face) {
    this.canvas=canvas;this.face=face;
    this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,matchMedia('(pointer: coarse)').matches?1.35:1.65));this.renderer.outputColorSpace=T.SRGBColorSpace;
    this.scene=new T.Scene();this.scene.fog=new T.FogExp2(0xcdd4d3,.0094);
    this.camera=new T.PerspectiveCamera(57,1,.06,310);
    this.reverse=new T.PerspectiveCamera(41,1,.055,310);
    this.hemi=new T.HemisphereLight(0xe6f2ff,0x9e8f71,1.6); this.scene.add(this.hemi);
    this.sun=new T.DirectionalLight(0xffdfad,2.15); this.sun.position.set(-7,12,5); this.scene.add(this.sun);
    this.sky=new T.Mesh(new T.SphereGeometry(220,28,14),new T.ShaderMaterial({
      side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color()},bottom:{value:new T.Color()}},
      vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader:'varying vec3 dir;uniform vec3 top;uniform vec3 bottom;void main(){vec3 d=normalize(dir);float a=smoothstep(-.06,.79,d.y);float b=pow(max(0.0,dot(d,normalize(vec3(-.49,.26,-.79)))),28.0);gl_FragColor=vec4(mix(bottom,top,a)+b*vec3(.21,.14,.06),1.); #include <colorspace_fragment>\n}'.replace(' #include','\n#include')
    }));
    this.sky.renderOrder=-1;this.scene.add(this.sky);
    this.ham=hamster();this.scene.add(this.ham.root);
    this.segments=Array.from({length:38},(_,i)=>section(i));
    this.batches=sectionBatches(this.scene,this.segments);
    this.instanceTransform=new T.Matrix4();
    this.active=new Map();this.pool=new Map();
    this.resetCamera();
    this.resize();
  }
  resize(){
    this.width=this.canvas.clientWidth;this.height=this.canvas.clientHeight;
    this.renderer.setSize(this.width,this.height,false);
    this.camera.aspect=this.width/Math.max(1,this.height);
    this.camera.updateProjectionMatrix();
    const r=this.face.getBoundingClientRect(),c=this.canvas.getBoundingClientRect();
    this.inset={x:r.left-c.left+2,y:c.bottom-r.bottom+2,w:Math.max(1,r.width-4),h:Math.max(1,r.height-4)};
    this.reverse.aspect=this.inset.w/this.inset.h;this.reverse.updateProjectionMatrix();
  }
  light(t){
    const time=t%179;let i=0;while(i<3&&time>paletteTime[i+1])i++;
    const p=(time-paletteTime[i])/(paletteTime[i+1]-paletteTime[i]);const a=palettes[i],b=palettes[i+1];
    function col(index){return colors[index].setHex(a[index]).lerp(new T.Color(b[index]),p);}
    this.sky.material.uniforms.top.value.copy(col(0));this.sky.material.uniforms.bottom.value.copy(col(1));this.scene.fog.color.copy(colors[1]);grass.color.copy(col(2));asphalt.color.copy(col(3));this.sun.color.copy(col(4));this.sun.intensity=mix(a[5],b[5],p);this.hemi.intensity=mix(.65,1.62,clamp(this.sun.intensity/2,0,1));
    const night=1-clamp(this.sun.intensity/2,0,1);lampMat.emissiveIntensity=.22+night*2.2;red.emissiveIntensity=.34+night*1.5;
  }
  clearTraffic(){
    for(const [id,o] of this.active){this.scene.remove(o);this.put(o);this.active.delete(id);}
  }
  put(o){const key=o.userData.pool; if(!this.pool.has(key))this.pool.set(key,[]);this.pool.get(key).push(o);}
  resetCamera(){this.rig={bank:0,pulse:0};}
  cameraAccent(){this.rig.pulse=.85;}
  draw(run,mode,anim=0,pose=run,{dt=0,reduced=false}={}){
    const {forward:s,time:t,x,velocity}=pose;
    const lag=run.time-t;
    const play=mode==='run'||mode==='pause', crash=mode==='crash'||mode==='result';
    const drive=play?introEase(t/1.27):0;
    this.light(t);
    const dx=(routeX(s+1)-routeX(s-1))*.5,dy=(routeY(s+1)-routeY(s-1))*.5;
    const center=z=>routeX(s+z)-routeX(s)-dx*z;
    const hill=z=>routeY(s+z)-routeY(s)-dy*z;
    const slope=z=>(center(z+1)-center(z-1))*.5;
    const q=Math.floor((s-34)/segLen);
    for(let j=0;j<this.segments.length;j++){
      const part=this.segments[((q+j)%this.segments.length+this.segments.length)%this.segments.length];
      const k=(q+j)*segLen-s;
      const a=k-segLen/2,b=k+segLen/2,c=center(k),y=hill(k);
      part.g.position.set(c,y,-k);
      part.g.updateMatrix();
      // Wide surfaces cover segment joins; lane and rail repeat in world space.
      for(const e of part.elements){
        e.o.rotation.y=-Math.atan(slope(k));
        e.o.rotation.x=Math.atan((hill(b)-hill(a))/segLen);
        e.o.scale.z=e.length*Math.hypot(1,(center(b)-center(a))/segLen,(hill(b)-hill(a))/segLen);
        e.o.updateMatrix();
      }
      for(const r of part.rails){
        stretch(r.node,center(a)-c+r.x,hill(a)-y+.62,-(a-k),center(b)-c+r.x,hill(b)-y+.62,-(b-k),.125,.165);
        r.node.updateMatrix();
      }
    }
    for(const {batch,nodes} of this.batches){
      for(let i=0;i<nodes.length;i++){
        const o=nodes[i];
        batch.setMatrixAt(i,this.instanceTransform.multiplyMatrices(o.parent.matrix,o.matrix));
      }
      batch.instanceMatrix.needsUpdate=true;
    }
    const visible = new Set();
    const cars=run?.cars||[];
    for(const c of cars){
      const z=c.world-TYPES[c.type].speed*lag-s;
      if(z>223||z < -42)continue;
      visible.add(c.id);
      let o=this.active.get(c.id);
      if(!o){
        const key=c.type*8+c.color;
        o=this.pool.get(key)?.pop()||vehicle(c.type,c.color);
        o.userData.pool=key;this.active.set(c.id,o);this.scene.add(o);
      }
      o.position.set(center(z)+c.x,hill(z),-z);
      o.rotation.y=-Math.atan(slope(z));
    }
    for(const [id,o] of this.active)if(!visible.has(id)){this.active.delete(id);this.scene.remove(o);this.put(o);}
    const root=this.ham.root;
    const gait=t*32;
    const crashZ=crash?Math.min(5,anim*4.3):0;
    const impact=crash?Math.sin(clamp(anim/1.05,0,1)*Math.PI):0;
    root.position.set(x,(play?.009*Math.sin(gait):Math.sin(anim*2)*.019)+impact*2.1+(crash?Math.min(.79,anim*.72):0),-crashZ);
    const steer=clamp(velocity/27,-1,1);
    root.rotation.set(crash?-Math.PI*2*clamp(anim/1.16,0,1):0,crash?Math.PI*clamp((anim-.49)/.54,0,1):steer*-.12,crash?.24*impact:steer*-.085);
    this.ham.legs.forEach((o,i)=>{o.rotation.x=play?Math.sin(gait+(i===0||i===3?0:Math.PI))*.8:0;});
    this.ham.ears.forEach((o,i)=>{o.rotation.x=play?Math.sin(gait*.5+i)*.047+drive*.11:Math.sin(anim*3+i)*.04;});
    this.ham.eyes.forEach(o=>{o.scale.y=(play&&t%4<.085)?.024:.076;});
    const narrow=clamp((.88-this.camera.aspect)*24,0,13);
    if(play)this.rig=cameraMotion(this.rig,{velocity,dt,running:mode==='run',reduced});
    const rig=play?this.rig:{zoom:0,look:0,offset:0,roll:0};
    const bankY=reduced?0:Math.abs(rig.offset)*.11;
    this.camera.fov=mix(53+narrow,61+narrow+clamp((run.speed||31)-31,0,51)*.145,drive)+(rig.zoom||0);
    this.camera.position.set(x+(rig.offset||0)+(crash?2.15:0),mix(reduced?2.25:2.88,2.28,drive)+bankY+(crash?1.15:0),mix(reduced?4.5:5.26,2.14,drive)-crashZ*.55);
    const roadLook=play&&!reduced?clamp(center(22)*.40,-.5,.5):0;
    this.camera.lookAt(x+((rig.look||0)+roadLook)*drive,mix(.88,.07,drive)+(crash?.4:0),mix(-7,-19,drive)-crashZ);
    if(!reduced)this.camera.rotateZ((rig.roll||0)*drive);
    this.camera.updateProjectionMatrix();
    this.renderer.setScissorTest(false);this.renderer.setViewport(0,0,this.width,this.height);this.renderer.render(this.scene,this.camera);
    if(play&&!this.face.classList.contains('is-hidden')){
      this.reverse.position.set(x+.04,.95,-3.56);this.reverse.lookAt(x,.72,.06);
      const {x:ix,y:iy,w,h}=this.inset;
      this.renderer.setViewport(ix,iy,w,h);this.renderer.setScissor(ix,iy,w,h);this.renderer.setScissorTest(true);this.renderer.render(this.scene,this.reverse);this.renderer.setScissorTest(false);
    }
  }
}
