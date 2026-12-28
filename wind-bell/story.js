let story;
function startWindBell({view,hero,cat,life,audio,ui,save,stage,opened,Group,Shapes,follow,
                        Fish,fishShape,Shader,vertex,fragment,both,sparks}) {
  const $ = id => document.getElementById(id);
  const chart = $('wind-chart'), hint = $('wind-hint'), fx = sparks(view);
  const lantern = [55.8,18], notes = ['Low','Middle','High'], melody = [0,2,1];
  const progress = [0,1,2].includes(stage) ? stage : 0;
  const memory=$('wind-memory');

  let inputAt = -Infinity;
  let beat = 0, time = 0, message = '', until = 0, released = -1;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shot=null;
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
  const cinema=$('wind-cinema');
  const scenes={
    opening:[
      ['Firefly Lane','Every autumn, the skyfish came down to light the harbour. Tonight, only one had made it.'],
      ['Bramble','A tiny tail flickered inside a fallen lantern. Bramble heard a tap. Then two more.','Go to the lantern']
    ],
    rescue:[
      ['Pip','The little fish pressed his nose against Bramble’s. “Pip!” he squeaked.'],
      ['Bramble','Bramble looked up. No other fins in the rain. He held out a paw, and Pip tucked himself under it.'],
      ['Pip','Pip sang three notes towards the chimes. Low, high, then the one in between. Was that how he called his family?','Try Pip’s call']
    ],
    answer:[
      ['Firefly Lane','As the last note faded, the rain stopped. Two voices called back from beyond the harbour.','Look up']
    ]
  };
  const voices={
    Stanley:['I used to sit on this very cushion and count the lights with my sister.','She always counted the reflections too. Said no little light should be left out.'],
    Solaire:['See that warm patch on the roof? I saved it for a friend.','There’s room for two more if we tuck our tails in.'],
    Odin:['I saw two big skyfish in the canal. I nearly fell in trying to say hello!','Then I looked up. They were circling the mountain.'],
    Mochi:['When I’m a little scared, I hold Button Bear’s paw.','You can borrow mine until the rain stops.'],
    Sora:['Listen to the wind between the rooftops.','If you call from up there, the whole harbour can hear you.'],
    Nori:['I put a light in my window every night.','Someone finding their way home might need it.'],
    Yuzu:['My favourite part of the festival is the walk back.','Everyone slows down so the smallest paws can keep up.'],
    Kumo:['The clouds look thick from down here.','Up on the ridge, you can see the stars between them.']
  };
  function begin(kind,extra={}){
    ui.input.release();
    hero.speed=hero.buffer=0;
    hero.v.set(0,0,0);
    hero.rest=false;
    follow.first=false;
    shot={kind,index:0,start:time,lines:scenes[kind],checkpoint:
      kind==='rescue'?0:kind==='answer'?1:story?.stage??0,...extra};
    document.body.classList.add('filming');
    cinema.hidden=false;
    present();
  }
  function meet(person,camera,request,available){
    const name=person.look.name;
    const lines=(voices[name]||['Come sit beside me.','We can watch the lanterns together.']).map(line=>[name,line]);
    if(person.errand&&!available) lines.unshift([name,person.errand.thanks]);
    begin('resident',{lines,camera,person,request:available?request:null});
  }
  function present(){
    const {lines,index,person}=shot;
    const [name,line,label]=lines[index];
    const last=index===lines.length-1;
    $('wind-name').textContent=name;
    $('wind-line').textContent=line;
    $('wind-next').textContent=label||(last?'Say goodbye':'Continue');
    $('wind-prev').hidden=!index;
    $('wind-favour').hidden=!(last&&shot.request);
    $('wind-favour').textContent=shot.favour?'I’ll help':'How can I help?';
    $('wind-count').textContent=lines.length>1?(index+1)+' / '+lines.length:'';
    if(person){
      person.rig.meow();
      audio.event('greeting',person.look.pitch);
    }
  }
  function previous(){
    if(shot.index){shot.index--;present();}
  }
  function advance(){
    if(shot.index+1<shot.lines.length){
      shot.index++;
      present();
    }else if(shot.kind==='answer'){
      cinema.hidden=true;
      memory.showModal();
    }else finish();
  }
  function finish(){
    if(memory.open) memory.close();
    cinema.hidden=true;
    document.body.classList.remove('filming');
    if(shot.kind==='opening') opened=true;
    shot=null;
    ui.input.release();
    view.settings.aperture.value=0;
    view.camera.fov=58;
    view.camera.updateProjectionMatrix();
    $('harbour').focus({preventScroll:true});
    save();
  }
  $('wind-next').onclick=advance;
  $('wind-prev').onclick=previous;
  $('wind-favour').onclick=()=>{
    if(!shot.favour){
      const {look,errand}=shot.person;
      shot.lines=errand.line.split(/(?<=[.!?])\s+/).map(line=>[look.name,line]);
      shot.index=0;
      shot.favour=true;
      present();
      return;
    }
    const request=shot.request;
    finish();
    request();
  };
  function direct(dt){
    if(!shot || memory.open) return;
    if(shot.camera){
      shot.camera.update(reduced?0:dt);
      return;
    }
    const cam=view.camera, focus=hero.pos.clone();
    const glide=reduced?1:1-Math.exp(-1.35*(time-shot.start));
    const side=hero.pos.x>56.5?-1:1;
    focus.y+=.49;
    const eye=focus.clone();
    if(shot.kind==='opening'){
      eye.x+=.9-.68*glide;
      eye.y+=1.68-.77*glide;
      eye.z+=4.6-.9*glide;
      focus.z-=shot.index?2.5:1.15;
      focus.y-=.24;
    }else if(shot.kind==='rescue' && shot.index<2){
      focus.lerp(body.position,.4);
      focus.y-=.19;
      eye.copy(focus);
      eye.x+=side*(2.36-.43*glide);
      eye.z+=shot.index?1.28:.48;
      eye.y+=.45;
    }else{
      eye.z+=3.45;
      eye.y+=.85;
      focus.z-=1.6;
      focus.y+=shot.kind==='answer'?.57:.14;
    }
    cam.position.copy(eye);
    cam.lookAt(focus);
    cam.updateMatrixWorld();
  }
  function call(){
    if(performance.now()-inputAt<100) return true;
    if(!story.stage && dist(...lantern)<1.95){
      story.stage=1;
      follow.first=false;
      begin('rescue');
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
          begin('answer');
          view.weather='after';
          life.event('boost');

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
    if(memory.open){
      if(action==='jump'||action==='call') finish();
      return true;
    }
    if(chart.open) return true;
    if(shot){
      if(action==='view' && !$('wind-favour').hidden) $('wind-favour').click();
      else if(action==='jump'||action==='call') advance();
      return true;
    }
    if(action==='map'){

      $('chapter-status').textContent=['Find the light in the fallen lantern.','Play the chimes in order · low, high, middle','Prologue complete · Explore the harbour freely.'][story.stage];
      chart.showModal();
      return true;
    }

    if(action==='call') return call();
    return false;
  }
  $('wind-friends').onclick=finish;
  memory.oncancel=e=>e.preventDefault();
  $('wind-replay').onclick=()=>{
    if(!confirm('Begin again on Firefly Lane? Your prologue progress will reset.')) return;
    story.stage=0;
    opened=false;
    view.weather='rain';
    save();
    location.reload();
  };
  $('wind-close').onclick=()=>chart.close();
  window.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey) return;
    if(shot){
      e.stopImmediatePropagation();
      if(e.code==='KeyQ' && !e.repeat && !memory.open && !$('wind-favour').hidden) $('wind-favour').click();
      if(['KeyE','Space','Enter','ArrowRight','ArrowLeft'].includes(e.code)){
        if(['Space','Enter'].includes(e.code) && e.target instanceof HTMLButtonElement && !e.repeat) return;
        e.preventDefault();
        if(!e.repeat){
          audio.unlock();
          if(memory.open) finish();
          else if(e.code==='ArrowLeft') previous();
          else advance();
        }
      }
      return;
    }
    if(chart.open && ['KeyM','Escape'].includes(e.code)){
      e.stopImmediatePropagation(); e.preventDefault(); chart.close();
    }
  },true);
  function update(t,dt){
    time=t;
    const phase=story.stage;
    lamp.rotation.z=phase ? Math.min(1,(t-released)*2)*1.53 : 0;
    lamp.position.y=phase ? .51*Math.sin(lamp.rotation.z) : 0;
    if(phase){
      target.copy(hero.pos);
      target.x-=.84*Math.cos(hero.yaw);
      target.z+=.84*Math.sin(hero.yaw);
      target.y+=1.07+.105*Math.sin(3*t);
      if(shot?.kind==="rescue"){
        const nuzzle=shot.index===0 ? 1 : .28;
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
    direct(dt);
    const b=nearest();
    let text;
    if(t<until) text=message;
    else if(!phase) text=dist(...lantern)<1.95?'Open the lantern  ·  E':'Approach the lantern   ·   WASD to walk';
    else if(phase===1) text=(dist(b.x,b.z)<1.6 ? notes[b.note]+' chime  ·  E' : 'Approach the three chimes')+'    /    '+melody.map((n,i)=> (i<beat?'✓ ':'')+notes[n]).join('  ·  ');
    else text='Prologue complete   ·   M to see the journey ahead';
    hint.hidden=ui.mode!=='play'||ui.clean||$('hud').hidden||chart.open;
    if(document.body.classList.contains('touch')) text=text.replace('WASD to walk','Use the stick to walk').replace('  ·  E','  ·  Tap the paw call').replace('M to see','Tap the map to see');
    if(hint.textContent!==text) hint.textContent=text;
  }
  follow.first=false;
  if(progress) released=-10;
  if(!progress && !opened) begin('opening');
  return {stage:progress,command,update,meet,
    get opened(){return opened || progress>0 && this.stage>0},
    get checkpoint(){return shot ? shot.checkpoint : this.stage},
    get closeUp(){return !!shot?.camera?.closeUp},
    get partner(){return shot?.person},
    get filming(){return !!shot},
    get paused(){return chart.open}
  };
}
