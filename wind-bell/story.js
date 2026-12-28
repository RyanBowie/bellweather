let story;
function startWindBell({view,hero,life,audio,ui,save,stage,opened,Group,Shapes,follow,
                        Fish,fishShape,Shader,vertex,fragment,both,sparks}) {
  const $ = id => document.getElementById(id);
  const chart = $('wind-chart'), hint = $('wind-hint'), fx = sparks(view);
  const lantern=[55.8,18], junction=[56.5,8.43];
  const progress=[0,1,2,3].includes(stage)?stage:0;
  const memory=$('wind-memory');
  let time=0, released=-1, ringing=-Infinity, walkingSince=0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let shot=null;
  const radius=1.45, bend=21.6-junction[1]-radius, straight=bend+radius*Math.PI/2;
  const end=straight+56.5-radius-52.4;
  const chapters=[0,1.65,8.95,end];
  let distance=chapters[progress];
  function heading(d){
    return Math.PI+Math.max(0,Math.min(Math.PI/2,(d-bend)/radius));
  }
  function align(){
    const angle=heading(distance)-Math.PI;
    hero.pos.x=56.5-radius*(1-Math.cos(angle))-Math.max(0,distance-straight);
    hero.pos.z=21.6-Math.min(distance,bend)-radius*Math.sin(angle);

  }
  function step(dt,input){
    if(shot || story.stage===3) return;
    const yaw=heading(distance), x=hero.pos.x, z=hero.pos.z;
    const pace=Math.max(-1,Math.min(1,input.forward))*(input.run?1:.68);
    hero.step(dt,Math.sin(yaw)*pace,Math.cos(yaw)*pace,false,yaw);
    const travel=(hero.pos.x-x)*Math.sin(yaw)+(hero.pos.z-z)*Math.cos(yaw);
    const stop=chapters[story.stage+1];
    distance=Math.max(chapters[story.stage],Math.min(stop,distance+travel));
    align();
    follow.yaw+=heading(distance)-yaw;
    if(phaseAtLimit()) hero.v.x=hero.v.z=0;
  }
  function phaseAtLimit(){
    return distance===chapters[story.stage]||distance===chapters[story.stage+1];
  }
  const dist = (x,z) => Math.hypot(hero.pos.x-x,hero.pos.z-z,hero.pos.y);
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
  const shoal=new Fish(pip.geometry,pip.material,14);
  shoal.layers.set(1);
  shoal.frustumCulled=false;
  view.scene.add(shoal);
  const swimmer=new Group();
  const cinema=$('wind-cinema');
  const scenes={
    opening:[
      ['Firefly Lane','Every autumn, the skyfish came down to light the harbour. Tonight, only one had made it.'],
      ['Bramble','A tiny tail flickered inside a fallen lantern. Bramble heard a tap. Then two more.','Go to the lantern']
    ],
    rescue:[
      ['Pip','Oh! You heard me. I’m Pip. What’s your name?',null,'hello'],
      ['Bramble','Pip read the little brass tag beneath his chin. Bramble.'],
      ['Pip','I lost my family in the rain. Will you walk with me?','Walk with Pip','walk']
    ],
    canal:[
      ['Clocktower Canal','The first light skimmed the water. Then a dozen more slipped between the houses.'],
      ['Pip','Don’t worry, Bramble. I’ll wait for you. I promise.','End the prologue','promise']
    ],
    answer:[
      ['Pip','Bramble, listen! That’s my mum! She’s calling me!','Look up','listen']
    ]
  };
  const recordings=__PIP_RECORDINGS__;
  let speech;
  function playLine(id){
    speech?.pause();
    speech=null;
    if(!recordings[id] || !audio.enabled) return;
    speech=new Audio(recordings[id]);
    speech.play().catch(()=>{});
  }
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) speech?.pause();
  });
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
      story?.stage??0,...extra};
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
    const {lines,index}=shot;
    const [name,line,label]=lines[index];
    const last=index===lines.length-1;
    $('wind-name').textContent=name;
    $('wind-line').textContent=line;
    $('wind-next').textContent=label||(last?'Say goodbye':'Continue');
    $('wind-prev').hidden=!index;
    $('wind-favour').hidden=!(last&&shot.request);
    $('wind-favour').textContent=shot.favour?'I’ll help':'How can I help?';
    $('wind-count').textContent=lines.length>1?(index+1)+' / '+lines.length:'';
    playLine(shot.lines[index][3]);
  }
  function previous(){
    if(shot.index){shot.index--;present();}
  }
  function advance(){
    if(shot.index+1<shot.lines.length){
      shot.index++;
      present();
    }else if(shot.kind==='answer'){
      playLine();
      cinema.hidden=true;
      memory.showModal();
    }else finish();
  }
  function finish(){
    playLine();
    if(memory.open) memory.close();
    cinema.hidden=true;
    document.body.classList.remove('filming');
    if(shot.kind==='opening') opened=true;

    const ending=shot.kind==='canal';
    walkingSince=time;
    shot=null;
    ui.input.release();
    view.settings.aperture.value=0;
    view.camera.fov=58;
    view.camera.updateProjectionMatrix();
    $('harbour').focus({preventScroll:true});
    save();
    if(ending) command('map');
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

    focus.y+=.49;
    const eye=focus.clone();
    if(shot.kind==='opening'){
      eye.x+=.9-.68*glide;
      eye.y+=1.68-.77*glide;
      eye.z+=4.6-.9*glide;
      focus.z-=shot.index?2.5:1.15;
      focus.y-=.24;
    }else if(shot.kind==='canal'){
      eye.x+=3.05;
      eye.y+=.68+.64*glide;
      eye.z+=.52;
      focus.set(48.6,shot.index?.63:1.6,8.43);
    }else if(shot.kind==='rescue'){
      const close=smooth((time-shot.start-4.15)/1.45);
      focus.set(56.5+.16*close,.48,19.95-.55*close);
      eye.set(57.62+.38*close,2.31-.94*close,22.86-1.64*close);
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
  function walk(){
    if(shot || ui.mode!=='play' || chart.open || !hero.grounded) return;

    if(!story.stage && distance>=chapters[1]){
      begin('rescue');
      story.stage=1;
      released=time;

      life.event('boost');
    }else if(story.stage===1 && distance>=chapters[2]){
      begin('answer');
      story.stage=2;
      ringing=time;
      view.weather='after';
      life.event('boost');
    }else if(story.stage===2){
      if(distance>=end){
        begin('canal');
        story.stage=3;
      }
    }
  }
  function procession(t){
    const active=story.stage>=2 && dist(49,8.43)<23;
    shoal.visible=active;
    if(!active) return;
    for(let i=0;i<shoal.count;i++){
      const cycle=(t*.088+i*.381966)%1;
      const arc=Math.sin(Math.PI*cycle);
      const x=49+.68*Math.sin(6*i+cycle*5);
      const y=.25+arc*(1.9+.84*Math.cos(i*7))+.13*Math.sin(4*t+i);
      const z=15-14*cycle;
      swimmer.position.set(x,y,z);
      swimmer.rotation.set(0,Math.PI/2+.16*Math.cos(5*cycle+i),.52*Math.cos(Math.PI*cycle));
      swimmer.scale.setScalar((.19+.07*Math.sin(i*8))*Math.min(1,arc*5));
      swimmer.updateMatrix();
      shoal.setMatrixAt(i,swimmer.matrix);
      fx.dot(x,y,z,1.2,gold,.18*arc,0);
    }
    shoal.instanceMatrix.needsUpdate=true;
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
      $('wind-close').textContent=story.stage===3?'Watch the canal':'Return';

      $('chapter-status').textContent=['Find the light in the fallen lantern.','Walk with Pip beneath the chimes.','Walk with Pip to the bridge. The path turns for you.','End of the prologue · Bramble and Pip will cross the bridge together.'][story.stage];
      chart.showModal();
      return true;
    }


    if(['home','alley','locks','moment','chat'].includes(action)) return true;
    if(action==='call' || (story.stage===3 && action==='jump')) return true;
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
  function smooth(u){
    u=Math.max(0,Math.min(1,u));
    return u*u*(3-2*u);
  }
  function thankYou(elapsed){
    const rise=smooth(elapsed/.65);
    const turn=smooth((elapsed-.42)/4.2);
    const settle=smooth((elapsed-4.15)/1.15);
    const angle=2*Math.PI*turn-.28+.68*settle;
    const radius=1.27+.23*settle;
    const height=1.43+.19*Math.sin(2*angle)+.18*Math.cos(angle)-.56*settle;
    body.position.set(
      lantern[0]+rise*(hero.pos.x+radius*Math.sin(angle)-lantern[0]),
      .36+rise*(height-.36)+.04*Math.sin(5*elapsed),
      lantern[1]+rise*(hero.pos.z-radius*Math.cos(angle)-lantern[1])
    );
    body.rotation.y=-angle-settle*Math.PI/2;
    body.rotation.z=.4*(1-rise)+.13*Math.cos(angle*2)-.23*Math.sin(settle*Math.PI);
    for(let j=1;j<=18;j++){
      const a=angle-j*.051;
      if(a<-.28) break;
      fx.dot(hero.pos.x+radius*Math.sin(a),1.43+.19*Math.sin(2*a)+.18*Math.cos(a),
        hero.pos.z-radius*Math.cos(a),.054,gold,(1-j/19)*(1-settle),1);
    }
  }
  function update(t,dt){
    time=t;
    if(ui.mode==='pause'){
      $('summary').textContent='The Last Wind Bell  ·  Firefly Lane';
      $('how').textContent='Hold W or push the stick forward to walk. Bramble follows the path. Drag to look around. Space jumps during walks and advances a scene. Press M for the chapter map.';
    }
    walk();
    const phase=story.stage;
    procession(t);
    lamp.rotation.z=phase ? Math.min(1,(t-released)*2)*1.53 : 0;
    lamp.position.y=phase ? .51*Math.sin(lamp.rotation.z) : 0;
    if(phase){
      target.copy(hero.pos);
      target.x-=1.18*Math.cos(hero.yaw);
      target.z+=1.18*Math.sin(hero.yaw);
      target.y+=1.27+.105*Math.sin(3*t);
      if(!shot && (phase===1 || phase===2)){
        const ahead=distance+2.12;
        const angle=heading(ahead)-Math.PI;
        target.set(56.5-radius*(1-Math.cos(angle))-Math.max(0,ahead-straight)+.31*Math.sin(t*1.7),
          1.19+.12*Math.sin(t*2)+Math.max(0,hero.pos.y),
          21.6-Math.min(ahead,bend)-radius*Math.sin(angle));
      }
      if(shot?.kind==='canal' && !reduced){
        const reach=Math.min(1,(time-shot.start)/2.7);
        target.x-=2.75*Math.sin(Math.PI*reach);
        target.y+=.52*Math.sin(Math.PI*reach);
      }
      body.position.lerp(target,body.position.distanceTo(target)>6?1:1-Math.exp(-4*dt));
    }else body.position.y=.36+.047*Math.sin(4*t);
    body.rotation.y=.48*Math.sin(t*1.8)+(phase?hero.yaw+Math.PI/2:0);
    if(shot?.kind==='canal') body.rotation.y=time-shot.start<1.35?Math.PI:0;
    if(!shot && phase===1) body.rotation.y=Math.PI/2+.29*Math.sin(t);
    if(!shot && phase===2) body.rotation.y=heading(distance+2.12)-Math.PI/2;
    body.rotation.z=.12*Math.sin(t*3);
    if(shot?.kind==='rescue') thankYou(reduced?6:t-shot.start);
    body.scale.setScalar(phase ? .235 : .22);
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
      const onset=ringing+.42*b.note;
      if(Number.isFinite(onset) && t>=onset && b.hit<onset){
        b.hit=t;
        if(audio.ctx && audio.enabled) audio.chime([622,830,932][b.note],.023,0,.76);
      }
      const age=t-b.hit;
      b.obj.rotation.z=Math.sin(age*11)*Math.exp(-age*3)*.39;
      const lit=phase>=2 && t>=onset;
      fx.dot(b.x,b.y,b.z,lit?1.57:.74,gold,lit?.35:.1,0);
    }
    if(phase>=2) for(let i=0;i<90;i++){
      const u=((i*.618+t*.084)%1)*12;
      fx.dot(56.5-Math.max(0,u-4)+.43*Math.sin(i+t),1+.75*Math.sin(i*7+t),8.43+Math.max(0,4-u)+.62*Math.cos(i+t),.062,gold,.61+.23*Math.cos(i+t*3),1);
    }
    fx.flush();
    direct(dt);
    document.body.classList.toggle("on-walk",phase<3 && ui.mode==="play");
    hint.hidden=!!shot||ui.mode!=='play'||ui.clean||$('hud').hidden||chart.open||
      (phase!==0&&phase!==3)||t-walkingSince>5;
    const touch=document.body.classList.contains('touch');
    const text=phase===3?(touch?'Tap the map for the chapter route':'M  ·  Chapter map'):(touch?'Push the stick forward to walk':'Hold W to walk   ·   Drag to look');
    if(hint.textContent!==text) hint.textContent=text;
  }
  follow.first=false;
  hero.assist=()=>null;
  align();
  hero.yaw=heading(distance);
  follow.reset();
  if(progress) released=-10;
  if(progress===3) requestAnimationFrame(()=>command('map'));
  if(!progress && !opened) begin('opening');
  return {stage:progress,command,update,meet,step,
    get opened(){return opened || progress>0 && this.stage>0},
    get checkpoint(){return shot ? shot.checkpoint : this.stage},
    get closeUp(){return !!shot?.camera?.closeUp},
    get partner(){return shot?.person},
    get filming(){return !!shot},
    get paused(){return chart.open}
  };
}
