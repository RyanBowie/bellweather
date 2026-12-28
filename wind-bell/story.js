let story;
function startWindBell({view,hero,cat,life,audio,ui,save,stage,Group,Shapes,follow,
                        Fish,fishShape,Shader,vertex,fragment,both,sparks}) {
  const $ = id => document.getElementById(id);
  const chart = $('wind-chart'), hint = $('wind-hint'), fx = sparks(view);
  const lantern = [55.8,18], notes = ['Low','Middle','High'], melody = [0,2,1];
  const progress = [0,1,2].includes(stage) ? stage : 0;
  const memory=$('wind-memory');
  let memoryAt=Infinity;
  let inputAt = -Infinity;
  let beat = 0, time = 0, message = '', until = 0, released = -1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shot = reduced || progress ? null : {start:0, duration:4, opening:true};
  const dist = (x,z) => Math.hypot(hero.pos.x-x,hero.pos.z-z,hero.pos.y);
  const say = (text, duration=3) => { message=text; until=time+duration; };
  const gold=0xffbf55, wood=0x843226, silk=0xffe5aa;
  function place(shape,x,y,z) {
    const obj=shape.finish(view.material);
    obj.traverse(child=>child.layers.set(1));
    obj.position.set(x,y,z);
    view.scene.add(obj);
    return obj;
  }
  const frame = new Shapes();
  for (const x of [-1.86,1.86]) {
    frame.post(x,1.45,0,.072,2.9,wood,8);
    for(const y of [.18,.32,2.54,2.8]) frame.post(x,y,0,.09,.07,gold,8);
  }
  frame.box(0,2.82,0,4.14,.15,.16,wood,8);
  frame.box(0,2.92,0,4.26,.055,.21,gold,8);
  place(frame,56.5,0,11.5);
  const bells = [0,2,1].map((note,i)=>{
    const x=55.32+1.18*i, y=1.14+.51*note, z=11.5;
    const bell=new Shapes(), color=[0x54dfcb,0xffaf49,0xff6879][note];
    bell.post(0,(2.8-y)/2,0,.013,2.8-y,gold,8);
    bell.ball(0,0,0,.21,.186,.21,color,10,20,12);
    bell.post(0,-.104,0,.205,.036,gold,8);
    bell.post(0,-.21,0,.011,.22,wood,8);
    bell.box(0,-.439,0,.144,.32,.016,silk,10);
    for(let j=0;j<=note;j++) bell.box(0,-.38-.055*j,.01,.09,.024,.008,wood,8);
    return {x,y,z,note,obj:place(bell,x,y,z),hit:-5};
  });
  const cage=new Shapes();
  for(const x of [-.48,.48]) for(const z of [-.29,.29])
    cage.post(x,.36,z,.025,.72,wood,8);
  for(const y of [.06,.68]) {
    cage.box(0,y,0,1.04,.064,.68,wood,8);
    cage.box(0,y+.035,0,1.05,.019,.69,gold,8);
  }
  cage.ball(0,.77,0,.095,.084,.095,gold,8,12,8);
  const lamp=place(cage,lantern[0],0,lantern[1]);
  const pip=new Fish(fishShape(false),new Shader({
    uniforms:view.u,vertexShader:vertex,fragmentShader:fragment,side:both
  }),1);
  pip.layers.set(1);
  pip.frustumCulled=false;
  view.scene.add(pip);
  const body=new Group();
  body.position.set(lantern[0],.36,lantern[1]);
  const target=body.position.clone();
  function nearest(){
    return bells.reduce((a,b)=>dist(a.x,a.z)<dist(b.x,b.z)?a:b);
  }
  function skip(){
    shot=null;
    document.body.classList.remove('filming');
  }
  function call(){
    if(performance.now()-inputAt<100) return true;
    if(!story.stage && dist(...lantern)<1.95){
      story.stage=1;
      follow.first=false;
      shot=reduced?null:{start:time,duration:3.8,opening:false};
      say('Pip nudges your nose. He’s lost his family.',4);
      life.event('boost');
    } else if(story.stage===1 && dist(nearest().x,11.5)<1.6){
      const bell=nearest();
      bell.hit=time;
      audio.event('greeting',[.78,1,1.28][bell.note]);
      if(bell.note===melody[beat]){
        beat++;
        until=0;
        if(beat===3){
          story.stage=2;
          memoryAt=time+2.6;
          view.weather='after';
          life.event('boost');
          say('A bell answers across the water. Pip answers with a wiggle.',6);
        }
      }else{
        beat=0;
        say('The echo fades. Start with the lowest chime.',2);
      }
    } else return false;
    if(story.stage===1 && released<0) released=time;
    inputAt=performance.now();
    cat.meow();
    audio.event('meow');
    save();
    return true;
  }
  function command(action){
    if(chart.open || memory.open) return true;
    if(action==='map'){
      skip();
      $('chapter-status').textContent=['Find the light in the fallen lantern.','Play the chimes in order · low, high, middle','Prologue complete · Explore the harbour freely.'][story.stage];
      chart.showModal();
      return true;
    }
    if(shot && ['jump','call','back','pause','view'].includes(action)){skip();return true;}
    if(action==='call') return call();
    return false;
  }
  $('wind-friends').onclick=()=>memory.close();
  $('wind-replay').onclick=()=>{
    if(!confirm('Begin again on Firefly Lane? Your prologue progress will reset.')) return;
    story.stage=0;
    view.weather='rain';
    save();
    location.reload();
  };
  $('wind-close').onclick=()=>chart.close();
  $('wind-skip').onclick=skip;
  window.addEventListener('keydown',e=>{
    if(memory.open){
      e.stopImmediatePropagation();
      if(['KeyE','Escape','Space'].includes(e.code)){ e.preventDefault(); memory.close(); }
      return;
    }
    if(chart.open && ['KeyM','Escape'].includes(e.code)){
      e.stopImmediatePropagation(); e.preventDefault(); chart.close();
    } else if(shot && ['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown'].includes(e.code)) skip();
  },true);
  function direct(){
    if(!shot) return;
    const u=Math.min(1,(time-shot.start)/shot.duration);
    if(u>=1 || ui.mode!=='play'){skip();return;}
    document.body.classList.add('filming');
    const cam=view.camera, open=shot.opening;
    const amount=open ? .5+.5*Math.cos(Math.PI*u) : Math.sin(Math.PI*u)**2;
    const focus=hero.pos.clone();
    focus.y+=.59;
    if(!open) focus.lerp(body.position,.46);
    const eye=focus.clone();
    eye.x+=open ? 1.04 : (hero.pos.x>56.5 ? -1.61 : 1.61);
    eye.y+=open ? 1.66 : .34;
    eye.z+=open ? 4.6 : .52;
    const end=cam.quaternion.clone();
    cam.position.lerp(eye,amount);
    cam.lookAt(focus);
    cam.quaternion.slerp(end,1-amount);
    cam.updateMatrixWorld();
  }
  function update(t,dt){
    time=t;
    if(t>=memoryAt && ui.mode==='play'){
      memoryAt=Infinity;
      memory.showModal();
    }
    const phase=story.stage;
    lamp.rotation.z=phase ? Math.min(1,(t-released)*2)*1.53 : 0;
    lamp.position.y=phase ? .51*Math.sin(lamp.rotation.z) : 0;
    if(phase){
      target.copy(hero.pos);
      target.x-=.84*Math.cos(hero.yaw);
      target.z+=.84*Math.sin(hero.yaw);
      target.y+=1.07+.105*Math.sin(3*t);
      if(shot && !shot.opening){
        const nuzzle=Math.sin(Math.PI*(time-shot.start)/shot.duration)**2;
        target.lerp(hero.pos.clone().set(
          hero.pos.x+.82*Math.sin(hero.yaw)-.12*Math.cos(hero.yaw),
          hero.pos.y+.75,
          hero.pos.z+.82*Math.cos(hero.yaw)+.12*Math.sin(hero.yaw)
        ),nuzzle);
      }
      body.position.lerp(target,body.position.distanceTo(target)>6?1:1-Math.exp(-4*dt));
    }else body.position.y=.36+.047*Math.sin(4*t);
    body.rotation.y=.48*Math.sin(t*1.8)+(phase?hero.yaw+Math.PI/2:0);
    body.rotation.z=.12*Math.sin(t*3);
    body.scale.setScalar(phase ? .265 : .22);
    body.updateMatrix();
    pip.setMatrixAt(0,body.matrix);
    pip.instanceMatrix.needsUpdate=true;
    const {x,y,z}=body.position;
    fx.dot(x,y,z,1.16,0xffce67,.105,0);
    fx.dot(x,.035,z,.69,gold,.12,0);
    for(let i=0;i<12;i++){
      const v=(t*.53+i/12)%1;
      fx.dot(x+.38*Math.cos(i*5+t),y+v*.72-.23,z+.24*Math.sin(i+t),.046,silk,1-v,1);
    }
    for(const b of bells){
      const age=t-b.hit;
      b.obj.rotation.z=Math.sin(age*11)*Math.exp(-age*3)*.39;
      const lit=phase===2 || melody.slice(0,beat).includes(b.note);
      fx.dot(b.x,b.y,b.z,lit?1.57:.74,gold,lit?.35:.1,0);
    }
    if(phase===2) for(let i=0;i<100;i++)
      fx.dot(56.5+1.85*Math.cos(i*3.72+t*.4),1.5+1.25*Math.sin(i*7.8+t*.6),6+i*.15,.07,gold,.64+.3*Math.cos(i+t*3),1);
    fx.flush();
    direct();
    const b=nearest();
    let text;
    if(t<until) text=message;
    else if(!phase) text=dist(...lantern)<1.95?'Open the lantern  ·  E':'A little fish is calling for help.   ·   WASD to walk';
    else if(phase===1) text=(dist(b.x,b.z)<1.6 ? notes[b.note]+' chime  ·  E' : 'Help Pip call his family at the chimes ahead')+'    /    '+melody.map((n,i)=> (i<beat?'✓ ':'')+notes[n]).join('  ·  ');
    else text='Prologue complete   ·   M to see the journey ahead';
    hint.hidden=ui.mode!=='play'||ui.clean||$('hud').hidden||chart.open;
    if(document.body.classList.contains('touch')) text=text.replace('WASD to walk','Use the stick to walk').replace('  ·  E','  ·  Tap the paw call').replace('M to see','Tap the map to see');
    if(hint.textContent!==text) hint.textContent=text;
  }
  follow.first=false;
  if(progress) released=-10;
  return {stage:progress,command,update,get filming(){return !!shot},get paused(){return chart.open || memory.open}};
}
