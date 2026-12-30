// Development viewer. Only one of the real chapter actors is visible at a time.
import { loadEngine, props } from './engine.js';
import { market } from './chapters/lantern-market.js';
import { canal } from './chapters/sleeping-canal.js';
import { bathhouse } from './chapters/mountain-bathhouse.js';
import { SIT, STAND } from './pose.js';

const names = ['Bramble','Odin','Solaire','Mabel','Stanley','Mochi','Sora','Nori','Yuzu','Kumo','x','y','z'];
const shots = ['Face','Three-quarter','Side','Sitting'];
const poses = ['Idle','Walk','Sit','Stand to sit','Curl sleep','Lie down','Paw reach','Blink'];
const find = selector => document.querySelector(selector);
const canvas = find('canvas'), controls = [find('header'),find('nav')];
const params = new URLSearchParams(location.search);

export function poseCat(cat, time, dt, state) {
  const {actor,rig} = cat;
  const {x=0,y=0,z=0,facing=0,metres=0,speed=0,turn=0,nod=0,blink=0,sit=0,curl=0,sleep=0,reach=0} = state;
  actor.pos.set(x,y,z);
  actor.yaw=facing;
  actor.grounded=true;
  actor.speed=speed;
  actor.stride=metres/.92;
  const lead = {...STAND,actor,yaw:turn,pitch:nod,blink,sit,curl,sleep,
    tilt:SIT.tilt*sit,rise:SIT.rise*sit,dip:SIT.dip*sit+.22*sleep,
    reach:[.45*reach,0],paws:[.23*reach,0]};
  rig.update(time,dt,false,false,lead);
  if(cat.shade){
    cat.shade.position.set(x,y+.021,z);
    cat.shade.rotation.y=facing;
  }
}

async function open(){
  const E=await loadEngine();
  E.look='anime';
  const cast = new Map();
  const world=await E.open({canvas,map:market.map(E),weather:market.weather,boats:market.boats,more:ctx=>{
    const register=(look,at)=>{
      if(!cast.has(look.name)) cast.set(look.name,ctx.cast(look,at));
      return cast.get(look.name);
    };
    for(const chapter of [market,canal,bathhouse])chapter.people({...ctx,cast:register},E);
  }});
  cast.set('Bramble',{rig:world.cat,actor:world.hero});
  const v=world.view, cam=v.camera;
  // The folded towel is a prop normally added by the bathhouse after casting.
  const pen=props(E,v).loose(), cream=0xf6f2e6;
  for(let i=0;i<2;i++)pen.box(0,i*.07,0,.56-i*.03,.068,.40-i*.02,i?cream:E.kit.shade(cream,.93),E.kit.textures.silk);
  pen.box(.14,.036,0,.05,.145,.405,0x34508f,0);
  const towel=pen.finish(v.material);
  towel.traverse(o=>o.layers.set(1));
  towel.position.set(0,.58,-.02);
  towel.rotation.set(-.06,.1,.03);
  cast.get('Mabel').rig.root.children[1].add(towel);

  const picker=find('select'), pose=find('#pose');
  for(const name of names)picker.add(new Option(name.length===1?'Alley '+name.toUpperCase():name,name));
  for(const name of poses)pose.add(new Option(name));
  let cat,time=2,angle=0,shot=1,zoom=1,paused=params.has('still'),dirty=true;
  function select(name){
    picker.value=name;
    cat=cast.get(name);
    for(const c of cast.values()){
      c.rig.root.visible=c===cat;
      if(c.shade)c.shade.visible=c===cat;
    }
    dirty=true;
  }
  function frame(j){
    shot=j;angle=[.10,.86,1.41,.47][j];zoom=1;
    pose.value=j===3?'Sit':'Idle';
    [...find('nav').querySelectorAll('button')].forEach((b,i)=>b.setAttribute('aria-pressed',j===i));
    dirty=true;
  }
  function draw(dt, sampleTime){
    if(sampleTime!==undefined) time=sampleTime;
    const face=shot===0, action=pose.value;
    const asleep=action==='Curl sleep';
    const step=action==='Walk' ? .92 : 0, lie=action==='Lie down'||asleep;
    const sit=action==='Sit'?1:action==='Stand to sit'?Math.max(0,Math.min(1,.5-1.2*Math.cos(time*1.7))):0;
    const sy=cat.rig.root.scale.y, height=sy*(2.34+.25*sit-(lie?.76:0));
    const forward=face?sy*(1.38-.78*sit):0;
    const y=face?height:sy*(1.75+.22*sit-(lie?.42:0));
    const d=sy*(face?3.51:7.67)*zoom*Math.max(1,1.16/cam.aspect)*(controls[0].hidden?1:1.23);
    const elev=face?.026:.12;
    const x=-.34,z=-4.5,facing=1.45;
    const aimX=x+forward*Math.sin(facing),aimZ=z+forward*Math.cos(facing);
    cam.position.set(aimX+d*Math.sin(angle+facing),y+d*elev,aimZ+d*Math.cos(angle+facing));
    cam.lookAt(aimX,y,aimZ);
    cam.fov=39;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    v.settings.focal.value=d-.14;v.settings.aperture.value=1.4;
    poseCat(cat,time,dt,{x,z,facing,speed:step,metres:step*time,sit,
      curl:lie?1:0,sleep:asleep?1:0,
      turn:(shot===1?.22:shot===2?.14:0)+.065*Math.sin(time-2),nod:asleep ? .30 : -.04+sit*.08,
      blink:asleep ? 1 : action==='Blink'?Math.pow(Math.max(0,Math.sin(time*3)),4):0,
      reach:action==='Paw reach'?.5-.5*Math.cos(time*2.8):0});
    v.render(time,false,null,dt,false);
  }
  picker.onchange=()=>select(picker.value);
  pose.onchange=()=>{dirty=true};
  for(const [i,label] of shots.entries()){
    const button=document.createElement('button');
    button.textContent=label;button.onclick=()=>frame(i);find('nav').append(button);
  }
  function pause(){find('#pause').textContent=paused?'Resume':'Pause'}
  find('#pause').onclick=()=>{paused=!paused;pause()};
  pause();
  addEventListener('keydown',e=>{if(e.key.toLowerCase()==='h'){controls.forEach(el=>el.hidden=!el.hidden);dirty=true}});
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId);
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId)){angle-=e.movementX*.01;dirty=true}};
  canvas.onwheel=e=>{zoom=Math.min(2.5,Math.max(.63,zoom*Math.exp(.001*e.deltaY)));dirty=true};
  addEventListener('resize',()=>{v.resize();dirty=true});
  controls.forEach(el=>el.hidden=params.has('clean'));
  select(cast.has(params.get('cat'))?params.get('cat'):'Bramble');
  frame(1);draw(.016);
  find('output').hidden=true;
  let last=performance.now();
  requestAnimationFrame(function tick(now){
    const dt=Math.min(.05,(now-last)/1000);last=now;
    if(!paused)time+=dt;
    if(!paused||dirty){draw(dt||.016);dirty=false}
    requestAnimationFrame(tick);
  });
  if(params.has('still'))window.studio={cast,select,frame,draw,poseCat};
}
open().catch(e=>{find('output').textContent=e.message;console.error(e)});
