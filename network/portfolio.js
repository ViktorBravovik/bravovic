// Brain System: the first screen is a product constellation, not a lesson.
// Ten equal main neurons represent ten applications. Each has five small satellite
// neurons: the five stops of its story (problem, idea, how it works, features, status).
window.NR = window.NR || {};
(async function(){
  // Each app has one main picture, found by file name: /images/<id>.webp (.jpg and .png work too).
  // Where each finished product lives. The last Explore stop opens this link; empty means "not yet".
  const PRODUCT_URL = { /* 'behavior-os':'https://...' */ };
  const apps = [
    { id:'behavior-os', title:'Behavior OS', status:'build', color:0.02,
      summary:'See the patterns behind your everyday behavior and change them deliberately.',
      problem:'Everyday behavior often runs on autopilot, making change difficult to see.',
      idea:'Turn daily behavior patterns into visible systems that can be understood and changed.',
      how:'Capture a situation, identify the pattern, choose a small experiment, and review what changed.',
      features:['Pattern map','Reflection cards','Habit experiments'] },
    { id:'voice-os', title:'Voice OS', status:'build', note:'Workbench 0.01', color:-0.18,
      summary:'Train clarity, confidence and presence one conversation at a time.',
      problem:'People often know what they want to say but struggle to express it clearly.',
      idea:'A practice space for improving speech, articulation and communication presence.',
      how:'Choose a speaking exercise, practice a prompt, record your attempt and compare your progress.',
      features:['Articulation drills','Voice playback','Conversation scenarios'] },
    { id:'business-os', title:'Business OS', status:'build', color:0.28,
      summary:'Turn scattered business ideas into connected decisions and clear next moves.',
      problem:'Business ideas are often scattered across notes, conversations and unfinished decisions.',
      idea:'Connect ideas, decisions and next actions in one visual business system.',
      how:'Capture an idea, connect it to a goal, test a decision and turn it into a clear next step.',
      features:['Idea maps','Decision cards','Action paths'] },
    { id:'skills-os', title:'Skills OS', status:'build', color:-0.42,
      summary:'Generate, connect and develop original ideas before they disappear.',
      problem:'Good ideas often disappear before they are connected or developed.',
      idea:'A creative engine for collecting, combining and growing original ideas.',
      how:'Capture a thought, connect it to other ideas, remix it with prompts and build a concept.',
      features:['Idea capture','Creative connections','Concept boards'] },
    { id:'gods-os', title:'Gods OS', status:'build', color:0.48,
      summary:'Explore the living systems, places and forces that shape our world.',
      problem:'The world is full of connected systems, but information is often presented as isolated facts.',
      idea:'Make nature, places and human systems easier to explore together.',
      how:'Choose a place or topic, follow its connections and learn through visual stories.',
      features:['Interactive maps','System cards','Visual explanations'] },
    { id:'health-os', title:'Health OS', status:'build', color:-0.6,
      summary:'Build a practical health system around energy, sleep and daily choices.',
      problem:'Health decisions are often scattered across sleep, energy, habits and daily context.',
      idea:'A practical space for seeing patterns in everyday wellbeing.',
      how:'Track a few daily signals, test one small change and review what supports your routine.',
      features:['Energy check-ins','Sleep and habit logs','Personal experiments'] },
    { id:'family-os', title:'Family OS', status:'build', color:0.64,
      summary:'Create calmer routines, stronger bonds and better moments together.',
      problem:'Family routines can become reactive, leaving little space for calm connection.',
      idea:'Help families design small routines and shared moments that bring them closer.',
      how:'Choose a situation, build a simple plan and reflect on the experience together.',
      features:['Shared routines','Activity cards','Conversation prompts'] },
    { id:'mindset-os', title:'Mindset OS', status:'build', color:-0.3,
      summary:'Upgrade the beliefs and mental models that guide your next move.',
      problem:'Hidden beliefs and mental models quietly shape everyday decisions.',
      idea:'Make thinking patterns visible so people can choose more useful perspectives.',
      how:'Name a belief, test it against reality, reframe it and choose a practical action.',
      features:['Belief maps','Reframing exercises','Decision prompts'] },
    { id:'psychology-os', title:'Psychology OS', status:'build', color:0.34,
      summary:'Understand the hidden patterns behind emotions, decisions and behavior.',
      problem:'Emotions and reactions can feel confusing when their patterns are difficult to see.',
      idea:'A visual guide for exploring emotions, motives and behavior without reducing people to labels.',
      how:'Start with a situation, map emotions and needs, then explore possible responses.',
      features:['Emotion maps','Scenario cards','Reflection prompts'] },
    { id:'relationship-os', title:'Relationship OS', status:'build', note:'Workbench 0.01', color:-0.05,
      summary:'Read the signals, build trust and communicate with more intention.',
      problem:'Trust, boundaries and intentions are easy to misread in relationships.',
      idea:'A practice space for clearer signals and more intentional conversations.',
      how:'Explore a scenario, identify the signal, choose a response and practice a repair.',
      features:['Trust cards','Boundary prompts','Conversation lab'] },
  ];

  const stage = document.getElementById('stage');
  const canvas = document.getElementById('brain-canvas');
  const root = document.getElementById('app-card-root');
  const mobileGPU=matchMedia("(pointer: coarse)").matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:!mobileGPU, alpha:false });
  renderer.setClearColor(NR.palette.bg, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(NR.palette.bg, 0.012);
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 180);
  const shared = { uFog:{ value:scene.fog.density }, uPx:{ value:1 } };
  // No visible film grain on this page: it showed as speckles in the dark fades. What is left is a
  // sub-level dither (under half a step of 8-bit colour) that only keeps the dark gradients from banding.
  NR.LOOK.grain = 0.004;
  const post = NR.createPost(renderer, scene, camera);
  const UP = new THREE.Vector3(0,1,0);
  const rand = NR.makeRng('neural-portfolio-main');
  const glowMap = (()=>{
    const c = document.createElement('canvas'); c.width=64; c.height=64;
    const ctx = c.getContext('2d');
    const gradient = ctx.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,'rgba(255,255,255,1)');
    gradient.addColorStop(.32,'rgba(255,255,255,.6)');
    gradient.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=gradient; ctx.fillRect(0,0,64,64);
    return new THREE.CanvasTexture(c);
  })();
  const additive = { transparent:true, blending:THREE.AdditiveBlending, depthWrite:false };
  const sprite = (color, scale, opacity)=>{
    const item = new THREE.Sprite(new THREE.SpriteMaterial({ map:glowMap, color, opacity, ...additive }));
    item.scale.set(scale,scale,1);
    return item;
  };


  // Far enough apart that the ring of small neurons round one big neuron never reaches the next:
  // Five paired rows in portrait. The wide composition stays independent.
  const portraitLayout = window.innerWidth / window.innerHeight < .8;
  const rowPitch=5.55;
  const positions = portraitLayout ? apps.map((_,i)=>
    new THREE.Vector3(i%2 ? 3.3 : -3.3, (2-Math.floor(i/2))*rowPitch, -20)
  ) : [
    // scattered, not in rows: different heights and depths, still far enough apart
    [-10.6, 5.2, -20], [-5.0, 6.6, -22], [0.4, 4.0, -19], [5.8, 6.2, -21.5], [10.6, 3.6, -20],
    [-9.8, -2.6, -21], [-4.0, -1.0, -19.5], [1.4, -3.6, -21], [6.6, -1.4, -19], [11.2, -3.8, -21.5],
  ].map(([x, y, z])=> new THREE.Vector3(x, y, z));
  const mainNodes = [];
  const lineVerts = [], lineCols = [];
  const satelliteGroups = [], budGroups = [];
  // Energy routes that leave each main neuron once its beat has run out to the dendrite tips.
  const outgoing = apps.map(()=> []);
  const colorFor = (app)=> app.status === 'idea' ? NR.muted(NR.toneColor(app.color), .22) : app.status === 'build' ? NR.muted(NR.toneColor(app.color), .55) : NR.toneColor(app.color);
  const lineColorFor = (app)=> app.status === 'idea' ? NR.muted(NR.toneColor(app.color), .2) : NR.muted(NR.toneColor(app.color), .7);
  const basisFor = (position)=>{
    const forward = new THREE.Vector3(0,0,1).sub(position).normalize();
    const side = new THREE.Vector3().crossVectors(forward, UP).normalize();
    const up = new THREE.Vector3().crossVectors(side, forward).normalize();
    return new THREE.Matrix4().makeBasis(side, up, forward.clone().negate());
  };
  function addLine(a, b, color){
    lineVerts.push(a.x,a.y,a.z, b.x,b.y,b.z);
    lineCols.push(color.r,color.g,color.b, color.r,color.g,color.b);
  }
  // a gently bowed line (away from the centre), drawn as short straight pieces
  const nearestTip = (tips, target)=> tips.reduce((best, t)=> t.distanceToSquared(target) < best.distanceToSquared(target) ? t : best);
  // farthest-point sampling: an even spread of tips around the cell instead of a clump on one branch
  function spread(points, count, center){
    if(points.length <= count) return points.slice();
    const chosen = [points.reduce((best, p)=> p.distanceToSquared(center) > best.distanceToSquared(center) ? p : best)];
    while(chosen.length < count){
      let pick = null, pickD = -1;
      points.forEach((p)=>{
        if(chosen.includes(p)) return;
        const d = Math.min(...chosen.map((c)=> c.distanceToSquared(p)));
        if(d > pickD){ pickD = d; pick = p; }
      });
      chosen.push(pick);
    }
    return chosen;
  }
  // small neurons are drawn bare: no dots (spines) around them
  function plain(group){ group.traverse((o)=>{ if(o.isPoints) o.visible = false; }); }
  const SAT_SCALE = .3;

  // Where the five small neurons of a big neuron go: evenly round it, a little taller than wide, so they read
  // as one cell with its five parts and never reach the next cell.
  // Every cell gets its own arrangement: the ring is turned differently, and each dendrite has its own
  // length and angle, so no two cells look alike.
  function planRing(app, position){
    const rng = NR.makeRng('satellites:'+app.id), out = [];
    const turn = (rng()-.5) * 1.1;
    for(let k=0;k<5;k++){
      const theta = Math.PI/2 - k * Math.PI*2/5 + turn + (rng()-.5)*.6;
      const r = (.72 + rng()*.6);
      out.push(new THREE.Vector3(position.x + Math.cos(theta)*2.1*r, position.y + Math.sin(theta)*2.5*r, position.z + (rng()-.5)*1.2));
    }
    // Behavior OS: its leftmost small neuron sits level with the middle of the cell, straight to the left,
    // at the same distance it had
    if(app.id === 'behavior-os'){
      const left = out.reduce((best, p)=> p.x < best.x ? p : best);
      const d = Math.hypot(left.x - position.x, left.y - position.y);
      left.set(position.x - d, position.y, left.z);
    }
    return out;
  }

  let waiting=Boolean(window.frameElement?.inert);
  // Yield between cells so typing and swiping the book remain responsive.
  for(const [index,app] of apps.entries()){
    if(waiting)await new Promise(resolve=>setTimeout(resolve,0));
    const position = positions[index];
    const color = colorFor(app);
    // the big neuron grows one dendrite to each of its five small neurons and nothing else
    const ring = planRing(app, position);
    const node = NR.buildNeuron({ type:NR.NEURON_TYPES[index % NR.NEURON_TYPES.length], position, color, shared, basis:basisFor(position), rng:NR.makeRng('main-neuron:'+app.id), reach:ring });
    scene.add(node.group);
    const baseGlow = app.status === 'live' ? .3 : app.status === 'build' ? .12 : .06;
    const glow = sprite(color, app.status === 'live' ? 2.2 : 1.8, baseGlow);
    glow.position.copy(position); scene.add(glow);

    const satellites = [], sources = [];
    // The five stops hang round the big neuron at different distances; a clean dendrite runs from the big neuron to each.
    for(let k=0;k<5;k++){
      const satellitePosition = ring[k];
      const stopTip = position.clone().add(satellitePosition.clone().sub(position).setLength(.5));   // where its dendrite leaves the cell body
      const satelliteColor = NR.muted(color, .78);
      const satellite = NR.buildNeuron({ type:'multipolar', tiny:mobileGPU, position:satellitePosition, color:satelliteColor, shared, basis:basisFor(satellitePosition), rng:NR.makeRng('satellite:'+app.id+':'+k) });
      const size = .8 + NR.makeRng('sat-size:'+app.id+':'+k)() * .45;   // small neurons differ in size too
      satellite.group.scale.setScalar(SAT_SCALE * size);
      plain(satellite.group);
      scene.add(satellite.group);
      // no halo around the small neurons: the sprite stays out of the scene
      const satelliteGlow = sprite(satelliteColor, .45, app.status === 'idea' ? .04 : .09);
      satelliteGlow.position.copy(satellitePosition);
      const item = { neuron:satellite, glow:satelliteGlow, base:satelliteGlow.material.opacity, position:satellitePosition, flash:0, hit:-99, size };
      satellites.push(item);
      const source = stopTip;
      sources.push(source);
      outgoing[index].push({ a:source, b:satellitePosition, target:item });
    }
    satelliteGroups.push(satellites);

    budGroups.push({ uniforms:{ uFlash:{ value:0 }, uFront:{ value:0 } }, buds:[] });   // no dendrite-tip buds: five small neurons per big one

    mainNodes.push({ app, node, glow, baseGlow, position, index, featured:index===3 });
  }

  // The tour: each neuron's next stop is the nearest one not yet visited, closing back into a loop,
  // so stepping forward is always a short flight along a visible link.
  const tour = [0];
  while(tour.length < positions.length){
    const last = positions[tour[tour.length-1]];
    let best = -1, bestD = Infinity;
    positions.forEach((p, i)=>{
      if(tour.includes(i)) return;
      const d = p.distanceTo(last);
      if(d < bestD){ bestD = d; best = i; }
    });
    tour.push(best);
  }
  const tourStep = (index, dir)=> tour[(tour.indexOf(index) + dir + tour.length) % tour.length];
  const mainLinks = new Map();
  const linkKey = (a, b)=> a < b ? a+'-'+b : b+'-'+a;
  function linkMains(a, b, color){
    const key = linkKey(a, b);
    if(mainLinks.has(key)) return;
    const ta = nearestTip(mainNodes[a].node.tips, positions[b]), tb = nearestTip(mainNodes[b].node.tips, positions[a]);
    mainLinks.set(key, { a, b, ta, tb });
    outgoing[a].push({ a:ta, b:tb, target:{ main:b } });
    outgoing[b].push({ a:tb, b:ta, target:{ main:a } });
  }
  tour.forEach((index, k)=> linkMains(index, tour[(k+1) % tour.length], NR.muted(NR.palette.tissue, .55)));
  [[0,3],[1,8],[2,6],[4,5],[5,9],[6,7],[3,7]].forEach(([a,b])=> linkMains(a, b, NR.muted(NR.palette.tissue, .38)));

  // Join facing branches within each row and along the inside of both columns.
  const bridges=[];
  if(portraitLayout){
    function bridge(a,b){
      const horizontal=b===a+1;
      const inward=a%2===0?1:-1;
      function end(index,direction){
        const center=positions[index];
        const target=center.clone().add(new THREE.Vector3(horizontal?direction*3:inward*1.3,horizontal?0:-direction*2.3,0));
        return nearestTip(mainNodes[index].node.tips,target);
      }
      const start=end(a,1),stop=end(b,-1);
      const control=start.clone().lerp(stop,.5);
      if(horizontal) control.y-=.63;
      else control.x+=inward*1.15;
      const path=new THREE.QuadraticBezierCurve3(start,control,stop);
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(path.getPoints(22)),
        new THREE.LineBasicMaterial({color:NR.palette.membrane,...additive}));
      scene.add(line);
      bridges.push({a,b,line,horizontal});
    }
    for(let i=0;i<10;i++){
      if(i%2===0)bridge(i,i+1);
      if(i<8)bridge(i,i+2);
    }
  }
  // In portrait, the extension starts from the outermost small neuron
  // reaches up to the first letter, and the energy that arrives there lights the whole headline.
  const HEAD_FROM = 0;
  const headlineEl = document.getElementById('headline');
  // every letter in its own span, so the opening can light the headline letter by letter
  (()=>{
    const text = headlineEl.textContent; headlineEl.textContent = '';
    [...text].forEach((ch, i)=>{
      if(ch === ' '){ headlineEl.append(' '); return; }
      const span = document.createElement('span'); span.className = 'ch'; span.textContent = ch;
      span.style.transitionDelay = (i * .045).toFixed(3) + 's';
      headlineEl.append(span);
    });
  })();
  const headAnchor = new THREE.Vector3();
  const outerCell=satelliteGroups[HEAD_FROM].reduce((l,r)=>l.position.x<r.position.x?l:r);
  const headTip = portraitLayout ? outerCell.position : mainNodes[HEAD_FROM].node.tips.reduce((best, t)=> t.y > best.y ? t : best);
  const headLinePos = new Float32Array(33*3);
  const headLineGeo = new THREE.BufferGeometry();
  headLineGeo.setAttribute('position',new THREE.BufferAttribute(headLinePos,3));
  const headLine = new THREE.Line(headLineGeo,new THREE.LineBasicMaterial({color:NR.palette.membrane,...additive}));
  const bendA=new THREE.Vector3(),bendB=new THREE.Vector3(),point=new THREE.Vector3();
  const stem=new THREE.CubicBezierCurve3(headTip,bendA,bendB,headAnchor);
  function onTipPlane(out,x,y){
    headRay.set(x/stage.clientWidth*2-1,1-y/stage.clientHeight*2,.5).unproject(camera);
    headRay.sub(camera.position).normalize();
    out.copy(camera.position).addScaledVector(headRay,camera.position.distanceTo(headTip));
  }
  headLine.frustumCulled = false;
  scene.add(headLine);
  outgoing[HEAD_FROM].push({ a:headTip, b:headAnchor, target:{ headline:true } });
  const headRay = new THREE.Vector3();
  // Keep the original left edge while aiming the one extension at the C in Choose.
  const HEAD_MAX = 72, HEAD_MARGIN = 16, HEAD_GAP = 34;
  const sizeCam = camera.clone();
  let headSizedFor = '', letterX = 0, letterY = 0, headWidth = 0;
  const headScreen = { x:0, y:0 };
  function tipOnScreen(cam, out){
    const p = headTip.clone().project(cam);
    out.x = (p.x*.5+.5)*stage.clientWidth; out.y = (-p.y*.5+.5)*stage.clientHeight;
    return out;
  }
  let titleHeight,offerWidth;
  function sizeHeadline(){
    // sized for the overview, so flying back from a close-up does not make it jump in size
    sizeCam.copy(camera); sizeCam.position.copy(baseCamera); sizeCam.lookAt(baseLook); sizeCam.updateMatrixWorld();
    const tip = tipOnScreen(sizeCam, {});
    headlineEl.style.fontSize = '100px';
    const natural = headlineEl.offsetWidth;
    // on a phone the headline uses the full width, centred; elsewhere it starts at the dendrite tip
    const room = portraitLayout ? stage.clientWidth - 2*HEAD_MARGIN : stage.clientWidth - HEAD_MARGIN - Math.max(HEAD_MARGIN, tip.x);
    const size = Math.max(16, Math.min(HEAD_MAX, 100 * room / natural));
    headlineEl.style.fontSize = size + 'px';
    headWidth = headlineEl.offsetWidth;
    titleHeight= headlineEl.offsetHeight;
    offerWidth= offers.offsetWidth;
    const box=headlineEl.getBoundingClientRect();
    const first=headlineEl.querySelector('.ch').getBoundingClientRect();
    letterX=first.left+first.width*.5-box.left;
    letterY=first.bottom-box.top-size*.16;
  }
  if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>{ headSizedFor = ''; });
  function placeHeadAnchor(){
    const key = stage.clientWidth + 'x' + stage.clientHeight;
    if(key !== headSizedFor){ headSizedFor = key; sizeHeadline(); }
    tipOnScreen(camera, headScreen);
    const x = portraitLayout ? (stage.clientWidth - headWidth) / 2
      : THREE.MathUtils.clamp(headScreen.x - letterX, HEAD_MARGIN, Math.max(HEAD_MARGIN, stage.clientWidth - HEAD_MARGIN - headWidth));
    // the headline floats a short line above the tip, clear of the small neurons of the top row
    const compact=stage.clientHeight<510;
    const y = portraitLayout ? mobileTitleY : Math.max(compact?76:125, headScreen.y - letterY - HEAD_GAP - 86);
    headlineEl.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
    if(!portfolio.classList.contains('is-scrolled')){
      offers.style.top=(y+titleHeight+(compact?6:14)).toFixed(1)+'px';
    }
    const sx = x + letterX, sy = y + letterY;
    onTipPlane(headAnchor,sx,sy);
    // Only this hairline passes the left edge of the offers to touch C.
    const left=(stage.clientWidth-offerWidth)/2;
    const lane=Math.max(7,Math.min(left-18,sx-8));
    const mid=y+titleHeight+(compact?6:14);
    onTipPlane(bendA,portraitLayout?Math.max(5,headScreen.x-24):lane,mid+57);
    onTipPlane(bendB,lane,sy+12);
    for(let i=0;i<=32;i++)stem.getPoint(i/32,point).toArray(headLinePos,i*3);
    headLineGeo.attributes.position.needsUpdate = true;
  }
  let headlineTimer = 0;
  function flareHeadline(){
    headlineEl.classList.add('is-lit');
    clearTimeout(headlineTimer);
    headlineTimer = setTimeout(()=> headlineEl.classList.remove('is-lit'), 420);
  }

  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lineVerts),3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(lineCols),3));
  // Lines: only a big neuron's dendrite reaching each of its small neurons. Small neurons are not joined to each other, nor are big ones.
  scene.add(new THREE.LineSegments(lineGeo, new THREE.LineBasicMaterial({ vertexColors:true, opacity:.34, ...additive })));

  const ambientPositions=[], ambientColors=[];
  for(let i=0;i<260;i++){
    const theta=rand()*Math.PI*2, phi=Math.acos(2*rand()-1), radius=8+rand()*24;
    const point=new THREE.Vector3(Math.sin(phi)*Math.cos(theta)*radius,(Math.cos(phi)*radius)*.6,-18+Math.sin(phi)*Math.sin(theta)*radius*.68);
    ambientPositions.push(point); ambientColors.push(NR.muted(NR.toneColor(-.6+rand()*1.2),.28));
  }
  const ambientPos=new Float32Array(ambientPositions.length*3), ambientCol=new Float32Array(ambientPositions.length*3);
  ambientPositions.forEach((point,i)=>{ambientPos.set([point.x,point.y,point.z],i*3); const color=ambientColors[i]; ambientCol.set([color.r,color.g,color.b],i*3);});
  const ambientGeo=new THREE.BufferGeometry(); ambientGeo.setAttribute('position',new THREE.BufferAttribute(ambientPos,3)); ambientGeo.setAttribute('color',new THREE.BufferAttribute(ambientCol,3));
  scene.add(new THREE.Points(ambientGeo,new THREE.PointsMaterial({size:.42,map:glowMap,vertexColors:true,opacity:.45,...additive})));

  // ---- energy: sparks that run along a line and light up whatever sits at its end ----
  const MAX_SPARKS = 600;
  const sparkPos = new Float32Array(MAX_SPARKS*3), sparkCol = new Float32Array(MAX_SPARKS*3);
  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos,3));
  sparkGeo.setAttribute('color', new THREE.BufferAttribute(sparkCol,3));
  sparkGeo.setDrawRange(0, 0);
  const sparkPoints = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ size:.22, map:glowMap, vertexColors:true, ...additive }));
  sparkPoints.frustumCulled = false;
  scene.add(sparkPoints);
  const sparks = [];
  const SPARK_SPEED = 5.5;
  function launch(a, b, target, duration, delay){
    if(sparks.length >= MAX_SPARKS) return;
    const dur = duration || Math.max(.22, a.distanceTo(b) / SPARK_SPEED);
    sparks.push({ a, b, t:-(delay||0)/dur, dur, target });
  }

  // ---- heartbeat: each neuron beats, the wave runs out along its dendrites, then the energy leaves along every line ----
  const BEAT = 3.6, WAVE_TO_TIPS = .7;
  const AMP = { live:1, build:.8, idea:.6 };
  // A neuron whose application does not work yet stays dark everywhere, in the overview and up close.
  // Only a live application lights up; the one wired to the headline's first letter is always alive.
  const unlocked = new Set();
  const checkout=document.querySelector('#checkout');
  const offers=document.querySelector('#offers');
  const prompts=[
    'When I reach for my phone, I will first…','Say one sentence aloud. What word deserves more emphasis?',
    'What is one question you could ask your next customer?', 'Combine two ideas you wrote down this week.',
    'What changed outside your window since yesterday?', 'When did you feel most energized today?',
    'What small ritual could you share tonight?', 'What evidence challenges a belief you hold?',
    'What happened just before your mood changed?', 'How could you ask for what you need in one sentence?'
  ];
  function showPractice(index,card){
    const app=mainNodes[index].app;
    const area=document.createElement('section');
    area.className='practice';
    area.innerHTML='<small>ONE MINUTE PRACTICE</small><label for="response"></label><textarea id="response" placeholder="Write your answer"></textarea><button class="app-card-action">Done</button>';
    area.querySelector('label').textContent=prompts[index];
    const answer=area.querySelector('textarea');
    area.querySelector('button').onclick=()=>{
      if(!answer.value.trim()){answer.focus();return}
      area.replaceChildren(Object.assign(document.createElement('small'),{textContent:'PRACTICE COMPLETE'}),Object.assign(document.createElement('p'),{textContent:answer.value}));
      const back=document.createElement('button');
      back.className='app-card-action';
      back.textContent='Back to all neurons';
      back.onclick=closeCard;
      area.append(back);
    };
    card.querySelector('.app-card-features').remove();
    card.querySelector('.app-card-footer').replaceWith(area);
    answer.focus();
  }
  const isAlive = (index)=> index === HEAD_FROM || unlocked.has(index);
  document.getElementById('live-count').textContent = String(mainNodes.filter((_, i)=> isAlive(i)).length).padStart(2,'0');
  const beats = mainNodes.map((_, i)=> ({ next:i === HEAD_FROM ? 1.0 : .5 + i*.37, last:-99, sent:true, nudge:0 }));
  function arrive(target, time){
    if(!target) return;
    if(target.headline){ if(focusIndex===null) flareHeadline(); revealHeadline(time); return; }
    if(target.main !== undefined){ if(!isAlive(target.main)) return; beats[target.main].nudge = Math.max(beats[target.main].nudge, .45); return; }
    target.flash = 1; target.hit = time;
  }

  const portfolio = document.getElementById('portfolio');
  let focusIndex=null, flight=null;
  // the view looks a little above the network, so the neurons sit in the middle-low part of the screen
  // and the top stays open for the headline
  const baseCamera=new THREE.Vector3(0,1.5,15), baseLook=new THREE.Vector3(0,3.6,-20);
  const cameraGoal=baseCamera.clone(), lookGoal=baseLook.clone(), lookNow=baseLook.clone();
  camera.position.copy(baseCamera); camera.lookAt(baseLook);
  // where the camera sits for a neuron: close in front of it; on a narrow screen the neuron rides
  // in the top half, above the card, and on a wide one a little left of the card
  function focusPose(index){
    const p = positions[index], narrow = camera.aspect < .8;   // portrait: the card goes under the neuron; otherwise it stands on the left
    if(narrow){
      const shift = new THREE.Vector3(0,-1.9,0);
      return { pos:p.clone().add(shift).add(new THREE.Vector3(0,0,8.5)), look:p.clone().add(shift) };
    }
    // wide screens: the card stands on the left, the neuron fills the right side, close up
    const distance = 5.2;
    const halfWidth = distance * Math.tan(THREE.MathUtils.degToRad(camera.fov/2)) * camera.aspect;
    const shift = new THREE.Vector3(-.36 * halfWidth, .25, 0);
    return { pos:p.clone().add(shift).add(new THREE.Vector3(0,0,distance)), look:p.clone().add(shift) };
  }
  // Overview: all ten neurons sit in the middle of the screen, whatever its shape. The camera backs off
  // until every neuron (with its dendrites) fits, then slides so the whole group is centred between the
  // header at the top and the legend at the bottom.
  const FIT_PAD = 3.1, FIT_X = .93, FIT_TOP = .34, FIT_BOTTOM = -.8;
  const fitCam = camera.clone(), fitPoint = new THREE.Vector3();
  let maxScroll = 0, overviewScroll = 0, unitsPerPx = .01;
  function fitBounds(){
    let x0=9, x1=-9, y0=9, y1=-9;
    positions.forEach((p)=>{
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy])=>{
        fitPoint.set(p.x+sx*FIT_PAD, p.y+sy*FIT_PAD*.8, p.z).project(fitCam);
        x0=Math.min(x0,fitPoint.x); x1=Math.max(x1,fitPoint.x); y0=Math.min(y0,fitPoint.y); y1=Math.max(y1,fitPoint.y);
      });
    });
    return { x0, x1, y0, y1 };
  }
  let mobileTitleY=0,gridTop=0;
  function fitOverview(){
    if(portraitLayout){
      const w=stage.clientWidth,h=stage.clientHeight;
      mobileTitleY=THREE.MathUtils.clamp(h*.184,136,176);
      const belowOffers=mobileTitleY+Math.min(72,w*.12)+122;
      gridTop=belowOffers;
      stage.style.setProperty('--grid-top',gridTop+'px');
      // Keep three pairs in the space below the controls, then scroll to the last two.
      const scale=Math.min(w/12.6,(h-belowOffers)/18.45);
      const depth=h/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*scale);
      const firstY=belowOffers+3.35*scale;
      const center=positions[0].y+(firstY-h/2)/scale;
      baseLook.set(0,center,-20);
      baseCamera.set(0,center,depth-20);
      unitsPerPx=1/scale;
      maxScroll=2*rowPitch;
      overviewScroll=Math.min(overviewScroll,maxScroll);
      return;
    }
    fitCam.aspect = camera.aspect; fitCam.fov = camera.fov; fitCam.updateProjectionMatrix();
    const look = new THREE.Vector3(0,3.6,-20), pos = new THREE.Vector3(0,1.5,15);
    let b;
    for(let z=12; z<=60; z+=.25){
      pos.z = z;
      fitCam.position.copy(pos); fitCam.lookAt(look); fitCam.updateMatrixWorld(); fitCam.matrixWorldInverse.copy(fitCam.matrixWorld).invert();
      b = fitBounds();
      // on a phone only the width has to fit: the network is taller than the screen and scrolls
      if(b.x0 >= -FIT_X && b.x1 <= FIT_X && (portraitLayout || (b.y0 >= FIT_BOTTOM && b.y1 <= FIT_TOP))) break;
    }
    // slide the camera sideways and up/down so the group is centred in the free band
    const depth = pos.distanceTo(new THREE.Vector3(0,0,-20));
    const halfH = depth * Math.tan(THREE.MathUtils.degToRad(camera.fov/2)), halfW = halfH * camera.aspect;
    const dx = ((b.x0+b.x1)/2) * halfW;
    const dy = portraitLayout ? (b.y1 - FIT_TOP) * halfH : ((b.y0+b.y1)/2 - (FIT_TOP+FIT_BOTTOM)/2) * halfH;
    maxScroll = portraitLayout ? Math.max(0, (FIT_BOTTOM - b.y0) * halfH - (b.y1 - FIT_TOP) * halfH) : 0;
    unitsPerPx = 2 * halfH / Math.max(1, stage.clientHeight);
    overviewScroll = Math.min(overviewScroll, maxScroll);
    pos.x += dx; look.x += dx; pos.y += dy; look.y += dy;
    baseCamera.copy(pos); baseLook.copy(look);
  }
  let overviewReady = false;
  // sharpness vs. speed: phones start a little softer; if frames come slowly, everything drops to 1x
  let pixelCap = (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 1.25 : 1.6;
  const perf = { frames:0, total:0, done:false };
  function resize(){
    const width=stage.clientWidth, height=stage.clientHeight;
    camera.aspect=width/height; camera.updateProjectionMatrix();
    fitOverview();
    if(focusIndex===null && !flight && !explore){
      cameraGoal.copy(baseCamera); lookGoal.copy(baseLook);
      if(!overviewReady){ camera.position.copy(baseCamera); lookNow.copy(baseLook); camera.lookAt(baseLook); }
    }
    overviewReady = true;
    shared.uPx.value=height*(window.devicePixelRatio||1);
    post.setSize(width,height,Math.min(window.devicePixelRatio||1,pixelCap));
    if(focusIndex!==null && !flight){ const pose=explore?satellitePose(explore.index,explore.stop):focusPose(focusIndex); cameraGoal.copy(pose.pos); lookGoal.copy(pose.look); }
  }
  function statusLabel(status){ return status==='live' ? 'LIVE' : status==='build' ? 'IN DEVELOPMENT' : 'IDEA'; }
  function renderCard(index){
    const item=mainNodes[index], app=item.app;
    const card=document.createElement('article'); card.className='app-card';
    const top=document.createElement('div'); top.className='app-card-top';
    const status=document.createElement('div'); status.className='app-card-status'; status.style.color=app.status==='live'?'var(--signal)':app.status==='build'?'var(--membrane)':'#8b9aaa'; status.append(Object.assign(document.createElement('i'),{ariaHidden:'true'}),document.createTextNode(isAlive(index)?(index===HEAD_FROM?'FREE':'UNLOCKED'):'PREMIUM PREVIEW'));
    const close=document.createElement('button'); close.className='app-card-close'; close.textContent='×'; close.setAttribute('aria-label','All neurons'); close.title='All neurons (Esc)'; close.addEventListener('click',closeCard);
    top.append(status,close); card.append(top);
    // picture on the left, title and one-line summary on the right, spread between the two edges of the card
    const hero=document.createElement('div'); hero.className='app-card-hero';
    const heading=document.createElement('h2'); heading.textContent=app.title;
    const summary=document.createElement('p'); summary.className='app-card-summary'; summary.textContent=app.summary;
    const heroText=document.createElement('div'); heroText.className='app-card-hero-text'; heroText.append(heading,summary);
    hero.append(buildCover(app),heroText); card.append(hero);
    const features=document.createElement('ul'); features.className='app-card-features'; app.features.forEach((feature)=>{const li=document.createElement('li');li.textContent=feature;features.append(li);}); card.append(features);
    const footer=document.createElement('div'); footer.className='app-card-footer';
    const platforms=document.createElement('div'); platforms.className='app-card-platforms'; platforms.textContent=app.how;
    const action=document.createElement('button'); action.className='app-card-action'; action.textContent=isAlive(index)?'Try a practice':'Unlock all 10 apps'; action.onclick=()=>isAlive(index)?showPractice(index,card):checkout.showModal();
    if(offers.hidden && index>1){
      status.lastChild.textContent='IN DEVELOPMENT';
      action.textContent='Included · Back to neurons';
      action.onclick=closeCard;
    }
    requestAnimationFrame(()=> sparkToButton(index, action));
    footer.append(platforms,action); card.append(footer);
    // moving between neurons without leaving the close-up
    card.append(buildNav(
      { label:mainNodes[tourStep(index,-1)].app.title, title:'Previous neuron (←)', run:()=>step(-1) },
      { label:'All neurons', small:(tour.indexOf(index)+1)+' / '+tour.length, title:'Back to all neurons (Esc)', run:closeCard },
      { label:mainNodes[tourStep(index,1)].app.title, title:'Next neuron (→)', run:()=>step(1) }));
    root.replaceChildren(card);
  }
  const IMAGE_TYPES=['webp','jpg','png'], imageFound=new Map();   // base path -> working url, or false when no file exists
  function loadImage(base,alt,done){
    if(imageFound.has(base)){ const url=imageFound.get(base); if(url) done(Object.assign(new Image(),{src:url,alt})); return; }
    const img=new Image(); let k=0; img.alt=alt; img.decoding='async';
    img.onload=()=>{ imageFound.set(base,img.src); done(img); };
    img.onerror=()=>{ if(++k<IMAGE_TYPES.length) img.src=base+'.'+IMAGE_TYPES[k]; else imageFound.set(base,false); };
    img.src=base+'.'+IMAGE_TYPES[0];
  }
  // The main picture of an app. The frame keeps its size while the file loads, so the card does not jump.
  function buildCover(app){
    const frame=document.createElement('div'); frame.className='app-shot';
    const id=mainNodes.findIndex(item=>item.app===app);
    const curves=Array.from({length:16},(_,i)=>'<ellipse cx="60" cy="75" rx="44" ry="'+(8+id*2)+'" transform="rotate('+(i*(11+id))+' 60 75)" />').join('');
    frame.innerHTML='<svg viewBox="0 0 120 150" fill="none" stroke="currentColor" stroke-width=".65">'+curves+'</svg>';
    return frame;
  }
  function buildNav(back, middle, forward){
    const nav=document.createElement('nav'); nav.className='app-card-nav';
    let prev;
    if(back){
      prev=document.createElement('button'); prev.className='nav-step'; prev.title=back.title;
      prev.append(Object.assign(document.createElement('span'),{className:'nav-arrow',textContent:'←'}),Object.assign(document.createElement('span'),{className:'nav-name',textContent:back.label}));
      prev.addEventListener('click',back.run);
    }else{ prev=document.createElement('span'); }   // keeps the grid steady where there is nothing to go back to
    const all=document.createElement(middle.run?'button':'div'); all.className='nav-all'; if(middle.title) all.title=middle.title;
    all.append(Object.assign(document.createElement('span'),{textContent:middle.label}),Object.assign(document.createElement('small'),{textContent:middle.small}));
    if(middle.run) all.addEventListener('click',middle.run);
    const next=document.createElement(forward.href?'a':'button'); next.className='nav-step is-next'+(forward.primary?' is-primary':''); next.title=forward.title;
    next.append(Object.assign(document.createElement('span'),{className:'nav-name',textContent:forward.label}),Object.assign(document.createElement('span'),{className:'nav-arrow',textContent:'→'}));
    if(forward.href){ next.href=forward.href; next.target='_blank'; next.rel='noopener'; }
    else if(forward.disabled){ next.disabled=true; next.classList.add('is-disabled'); }
    else next.addEventListener('click',forward.run);
    nav.append(prev,all,next);
    return nav;
  }

  // ---- Explore product: fly into the neuron and ride its five satellites, one stop of the story each ----
  const STOPS=[['Problem','problem'],['Idea','idea'],['How it works','how'],['Features','features'],['Status','status']];
  let explore=null;   // { index, stop, visited:Set }
  const flashEl=document.createElement('div'); flashEl.className='explore-flash'; portfolio.append(flashEl);
  function satellitePose(index,k){
    const p=satelliteGroups[index][k].position, narrow=camera.aspect<.8;
    if(narrow){
      const shift=new THREE.Vector3(0,-.8,0);
      return { pos:p.clone().add(shift).add(new THREE.Vector3(0,0,3.4)), look:p.clone().add(shift) };
    }
    const distance=3, halfWidth=distance*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))*camera.aspect;
    const shift=new THREE.Vector3(-.36*halfWidth,.1,0);
    return { pos:p.clone().add(shift).add(new THREE.Vector3(0,0,distance)), look:p.clone().add(shift) };
  }
  function glide(pose,dur,lift){ flight={ t:0, dur, fromPos:camera.position.clone(), fromLook:lookNow.clone(), toPos:pose.pos, toLook:pose.look, lift:lift||0 }; }
  // a spark of the cell's light leaves the neuron on screen and runs into the Explore product button,
  // which flares as it arrives
  function sparkToButton(index, button){
    if(reduceMotion || !button.isConnected) return;
    const p=positions[index].clone().project(camera);
    const x0=(p.x*.5+.5)*stage.clientWidth, y0=(-p.y*.5+.5)*stage.clientHeight;
    const r=button.getBoundingClientRect(), x1=r.left+r.width*.5, y1=r.top+r.height*.5;
    const dot=document.createElement('div'); dot.className='card-spark'; document.body.append(dot);
    const mid={ x:(x0+x1)/2, y:Math.min(y0,y1)-60 };
    const run=dot.animate([
      { transform:`translate(${x0}px,${y0}px) scale(.6)`, opacity:0 },
      { transform:`translate(${mid.x}px,${mid.y}px) scale(1.2)`, opacity:1, offset:.45 },
      { transform:`translate(${x1}px,${y1}px) scale(.9)`, opacity:1 },
    ], { duration:750, easing:'cubic-bezier(.45,0,.2,1)' });
    run.onfinish=()=>{ dot.remove(); button.classList.remove('is-charged'); void button.offsetWidth; button.classList.add('is-charged'); };
  }
  function startExplore(){
    if(focusIndex===null||explore) return;
    const index=focusIndex, first=satelliteGroups[index][0], route=outgoing[index][0];
    explore={ index, stop:0, visited:new Set([0]) };
    satelliteGroups[index].forEach((satellite)=>{ satellite.visitAt=Infinity; });
    first.visitAt=clock.elapsedTime+1.3;
    launch(route.a,route.b,null,1.3);
    glide(satellitePose(index,0),1.7);
    flashEl.style.setProperty('--flash','#'+colorFor(mainNodes[index].app).getHexString());
    flashEl.classList.remove('is-on'); void flashEl.offsetWidth; flashEl.classList.add('is-on');
    portfolio.classList.add('is-exploring');

    renderStop();
  }
  function exploreStep(dir){
    const next=explore.stop+dir, satellites=satelliteGroups[explore.index];
    if(next<0){ exitExplore(); return; }
    if(next>=STOPS.length) return;   // the last stop ends in the product itself, not in another neuron
    // small neurons are not joined to each other: the impulse goes back along its dendrite to the big neuron,
    // and out along the next dendrite to the next small neuron
    const outRoute=outgoing[explore.index][explore.stop], inRoute=outgoing[explore.index][next];
    launch(outRoute.b,outRoute.a,null,.4);
    launch(inRoute.a,inRoute.b,null,.45,.45);
    if(!explore.visited.has(next)){ explore.visited.add(next); satellites[next].visitAt=clock.elapsedTime+.9; }
    explore.stop=next;
    glide(satellitePose(explore.index,next),1.25,.12);
    renderStop();
  }
  function leaveExplore(){ explore=null; portfolio.classList.remove('is-exploring'); }
  function exitExplore(){
    leaveExplore();
    glide(focusPose(focusIndex),1.3);
    renderCard(focusIndex);
  }
  function renderStop(){
    const { index, stop, visited }=explore, app=mainNodes[index].app, [label,key]=STOPS[stop];
    const card=document.createElement('article'); card.className='app-card explore-card';
    const top=document.createElement('div'); top.className='app-card-top';
    const name=document.createElement('div'); name.className='app-card-status'; name.style.color='var(--membrane)'; name.append(Object.assign(document.createElement('i'),{ariaHidden:'true'}),document.createTextNode(app.title));
    const close=document.createElement('button'); close.className='app-card-close'; close.textContent='×'; close.title='Back to neuron (Esc)'; close.setAttribute('aria-label','Back to neuron'); close.addEventListener('click',exitExplore);
    top.append(name,close); card.append(top);
    const progress=document.createElement('div'); progress.className='explore-progress';
    STOPS.forEach((_,k)=>{ const seg=document.createElement('i'); if(visited.has(k)) seg.classList.add('is-done'); if(k===stop) seg.classList.add('is-on'); progress.append(seg); });
    card.append(progress);
    card.append(Object.assign(document.createElement('div'),{className:'explore-kicker',textContent:String(stop+1).padStart(2,'0')+' / '+label}));
    if(key==='features'){
      const list=document.createElement('ul'); list.className='explore-features';
      app.features.forEach((feature)=>{ const li=document.createElement('li'); li.textContent=feature; list.append(li); });
      card.append(list);
    }else if(key==='status'){
      card.append(Object.assign(document.createElement('p'),{className:'explore-text',textContent:app.status==='live'?'Live':app.status==='build'?'In development':'Idea'}));
      if(app.note) card.append(Object.assign(document.createElement('p'),{className:'explore-note',textContent:app.note}));
    }else{
      card.append(Object.assign(document.createElement('p'),{className:'explore-text',textContent:app[key]}));
    }
    const last=stop===STOPS.length-1;
    // the first stop has no back button (the × already goes back to the neuron), so "next" is the one
    // clear action; the last stop leads into the product itself
    const productUrl=PRODUCT_URL[app.id]||'';
    card.append(buildNav(
      stop===0 ? null : { label:STOPS[stop-1][0], title:'Previous stop (←)', run:()=>exploreStep(-1) },
      { label:label, small:(stop+1)+' / '+STOPS.length },
      last ? { label:productUrl?'Open '+app.title:'Product link soon', title:productUrl?'Open '+app.title:'The product link is not set yet', primary:true, href:productUrl||null, disabled:!productUrl }
           : { label:STOPS[stop+1][0], title:'Next stop (→)', primary:true, run:()=>exploreStep(1) }));
    root.replaceChildren(card);
  }
  function openCard(index){
    if(offers.hidden && unlocked.size<2)return;
    if(focusIndex!==null && index!==focusIndex){ flyTo(index); return; }
    focusIndex=index;
    const pose=focusPose(index);
    portfolio.classList.add('is-focused');
    if(reduceMotion){ flight=null; cameraGoal.copy(pose.pos); lookGoal.copy(pose.look); renderCard(index); return; }
    // the dive: the camera plunges almost into the cell body, a flash of its light, then it settles back to
    // the close-up and the card appears
    const p=positions[index], via=p.clone().add(new THREE.Vector3(0,0,1.6));
    flight={ t:0, dur:1.9, fromPos:camera.position.clone(), fromLook:lookNow.clone(), toPos:pose.pos, toLook:pose.look, lift:0,
      via, viaLook:p.clone(), cardAt:.72, cardFor:index, flashAt:.45 };
    root.replaceChildren();
  }
  // a flight from one close-up to the next: the camera glides alongside the link between them,
  // never pulling back to the overview, and a spark rides the same line
  function flyTo(index){
    const from=focusIndex, to=index, a=focusPose(from), b=focusPose(to);
    const distance=positions[from].distanceTo(positions[to]);
    flight={ t:0, dur:THREE.MathUtils.clamp(distance/6.5,1.1,2.2), fromPos:camera.position.clone(), fromLook:lookNow.clone(), toPos:b.pos, toLook:b.look, lift:Math.min(.9,distance*.06) };
    const link=mainLinks.get(linkKey(from,to));
    if(link){ const forward=link.a===from; launch(forward?link.ta:link.tb, forward?link.tb:link.ta, { main:to }, flight.dur*.92); }
    focusIndex=to;
    renderCard(to);
  }
  function step(dir){ if(explore) exploreStep(dir); else if(focusIndex===null) openCard(tour[0]); else flyTo(tourStep(focusIndex,dir)); }
  function closeCard(){ leaveExplore(); focusIndex=null; flight=null; root.replaceChildren(); portfolio.classList.remove('is-focused'); cameraGoal.copy(baseCamera); lookGoal.copy(baseLook); }
  function hitAt(event){
    if(explore || (event.target && event.target.closest && event.target.closest('#app-card-root'))) return -1;
    const rect=stage.getBoundingClientRect(), x=event.clientX-rect.left, y=event.clientY-rect.top, projected=new THREE.Vector3();
    let found=-1, nearest=Infinity;
    mainNodes.forEach((item,index)=>{
      projected.copy(item.position).project(camera);
      const sx=(projected.x*.5+.5)*stage.clientWidth, sy=(-projected.y*.5+.5)*stage.clientHeight;
      const distance=Math.hypot(x-sx,y-sy), radius=Math.max(38,Math.min(82,1200/camera.position.distanceTo(item.position)));
      if(portraitLayout && focusIndex===null && (y<gridTop || sy<gridTop))return;
      if(projected.z<1&&distance<radius&&distance<nearest){nearest=distance;found=index;}
    });
    return found;
  }
  stage.addEventListener('click',(event)=>{const index=hitAt(event);if(index>=0&&index!==focusIndex)openCard(index);});
  stage.addEventListener('pointermove',(event)=>{const index=hitAt(event);hoverIndex=index;stage.style.cursor=index>=0&&index!==focusIndex?'pointer':'';});
  stage.addEventListener('pointerleave',()=>{ hoverIndex=-1; });
  window.addEventListener('keydown',(event)=>{
    if(portfolio.inert || checkout.open || event.target.closest?.('.practice'))return;
    if(event.key==='Escape'&&explore) exitExplore();
    else if(event.key==='Escape'&&focusIndex!==null) closeCard();
    else if(event.key==='ArrowRight'||event.key==='ArrowDown'){ event.preventDefault(); step(1); }
    else if(event.key==='ArrowLeft'||event.key==='ArrowUp'){ event.preventDefault(); step(-1); }
  });
  // mouse wheel / trackpad: scroll down goes forward, up goes back, one step per gesture
  let wheelAt=0, wheelSum=0;
  window.addEventListener('wheel',(event)=>{
    if(portfolio.inert || checkout.open || event.target.closest?.('.practice'))return;
    event.preventDefault();
    // a tall phone-shaped window: the wheel scrolls the overview instead of opening a cell
    if(focusIndex===null && maxScroll>0){ overviewScroll = THREE.MathUtils.clamp(overviewScroll + event.deltaY*unitsPerPx, 0, maxScroll); return; }
    const now=performance.now();
    if(now-wheelAt<1100){ wheelSum=0; return; }
    wheelSum+=event.deltaY;
    if(Math.abs(wheelSum)<40) return;
    const dir=wheelSum>0?1:-1; wheelSum=0;
    if(explore){ const next=explore.stop+dir; if(next<0||next>=STOPS.length) return; }
    else if(focusIndex===null && dir<0) return;
    wheelAt=now;
    step(dir);
  },{passive:false});
  // on a phone: swipe left for the next neuron, right for the previous one
  let touch=null;
  let pan=null;
  window.addEventListener('touchstart',(event)=>{
    if(portfolio.inert || checkout.open || event.target.closest?.('.practice'))return;
    if(focusIndex===null && event.touches.length===1 && maxScroll>0) pan={ y:event.touches[0].clientY, from:overviewScroll };
    if(focusIndex===null||event.touches.length!==1){ touch=null; return; }
    touch={ x:event.touches[0].clientX, y:event.touches[0].clientY };
  },{passive:true});
  window.addEventListener('touchmove',(event)=>{
    if(portfolio.inert || checkout.open || event.target.closest?.('.practice'))return;
    if(!pan || focusIndex!==null) return;
    overviewScroll = THREE.MathUtils.clamp(pan.from + (pan.y - event.touches[0].clientY) * unitsPerPx, 0, maxScroll);
  },{passive:true});
  window.addEventListener('touchend',(event)=>{
    if(portfolio.inert || checkout.open || event.target.closest?.('.practice'))return;
    pan=null;
    if(!touch) return;
    const end=event.changedTouches[0], dx=end.clientX-touch.x, dy=end.clientY-touch.y;
    touch=null;
    if(Math.abs(dx)>50&&Math.abs(dx)>1.4*Math.abs(dy)) step(dx<0?1:-1);
  },{passive:true});
  window.addEventListener('resize',resize); resize();

  // ---- opening: darkness, Behavior OS wakes and fires, the impulse lights the headline letter by letter,
  // the line above fades in, then the other cells appear one by one. Any click, scroll or key skips it.
  const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const prelit=waiting || reduceMotion;
  const appearAt = mainNodes.map((_, i)=> prelit ? -10 : (i === HEAD_FROM ? .3 : Infinity));
  const appear = mainNodes.map(()=> prelit ? 1 : 0);
  let revealedAt = prelit ? 0 : Infinity;
  mainNodes.forEach((item)=>{
    item.baseColor = item.node.uniforms.uColor.value.clone(); item.baseNucleus = item.node.uniforms.uNucleus.value.clone();
    satelliteGroups[item.index].forEach((sat)=>{ sat.baseColor = sat.neuron.uniforms.uColor.value.clone(); sat.baseNucleus = sat.neuron.uniforms.uNucleus.value.clone(); });
  });
  function revealHeadline(time){
    if(revealedAt !== Infinity) return;
    revealedAt = time;
    portfolio.classList.add('is-revealed');
    // the rest of the cells wake in order of distance from the first one
    mainNodes.map((_, i)=> i).filter((i)=> i !== HEAD_FROM)
      .sort((a, b)=> positions[a].distanceTo(positions[HEAD_FROM]) - positions[b].distanceTo(positions[HEAD_FROM]))
      .forEach((i, rank)=>{ appearAt[i] = Math.min(appearAt[i], time + 1.1 + rank * .16); });
  }
  if(prelit) portfolio.classList.add('is-revealed');
  function skipIntro(){
    if(revealedAt !== Infinity && appearAt.every((t)=> t !== Infinity)) return;
    const now = clock.elapsedTime;
    appearAt.forEach((t, i)=>{ if(t > now) appearAt[i] = now; });
    revealHeadline(now);
    appearAt.forEach((t, i)=>{ appearAt[i] = Math.min(t, now); });
  }
  ['pointerdown','wheel','keydown','touchstart'].forEach((type)=> window.addEventListener(type, skipIntro, { passive:true }));

  // the ten apps as real buttons, for keyboard and screen readers; hidden until one of them has focus
  const appList = document.createElement('nav'); appList.className = 'app-list'; appList.setAttribute('aria-label', 'Applications');
  mainNodes.forEach(({ app }, i)=>{
    const b = document.createElement('button'); b.type = 'button'; b.textContent = app.title + (isAlive(i) ? ' (free)' : ' (preview)');
    b.addEventListener('click', ()=> openCard(i)); appList.append(b);
  });
  document.querySelector('.portfolio-chrome').append(appList);

  // the name of each cell, small, under it; brighter for the live one and the one under the cursor
  let hoverIndex = -1, lastHover = -1;
  // where the pointer is, -1..1, for a gentle parallax of the whole network
  const pointer = { x:0, y:0 }, parallax = { x:0, y:0 };
  window.addEventListener('pointermove', (event)=>{ pointer.x = event.clientX / innerWidth * 2 - 1; pointer.y = event.clientY / innerHeight * 2 - 1; });
  const nameEls = mainNodes.map(({ app }, i)=>{
    const el = document.createElement('div'); el.className = 'node-name' + (isAlive(i) ? ' is-alive' : ''); el.textContent = app.title + (i===HEAD_FROM&&!portraitLayout?' · FREE':'');
    if(portraitLayout){
      el.classList.add('paired-name');
      if(i===HEAD_FROM)el.append(Object.assign(document.createElement('small'),{textContent:'FREE'}));
    }
    document.body.append(el); return el;
  });
  document.querySelector('#free').onclick=()=>openCard(HEAD_FROM);
  document.querySelector('#unlock').onclick=()=>checkout.showModal();
  document.querySelector('#dismiss').onclick=()=>checkout.close();
  document.querySelector('#confirm').onclick=()=>{
    window.dispatchEvent(new Event('bravovic:demo-purchase'));
    checkout.close();
    closeCard();
    offers.hidden=true;
    const result=document.querySelector('#result');
    result.textContent='Unlocking…';
    const order=[HEAD_FROM,1];
    order.forEach((i,k)=>setTimeout(()=>{
      unlocked.add(i);
      beats[i].next=0;
      beats[i].nudge=1;
      nameEls[i].classList.add('is-alive');
      nameEls[i].textContent=mainNodes[i].app.title;
      appList.children[i].textContent=mainNodes[i].app.title+' (unlocked)';
      document.querySelector('#live-count').textContent=String(k+1).padStart(2,'0');
      if(k===1)result.textContent='2 apps unlocked · 8 to come';
    },reduceMotion?0:k*145));
  };
  const namePoint = new THREE.Vector3();
  function placeNames(){
    const width=stage.clientWidth,height=stage.clientHeight;
    mainNodes.forEach((item, i)=>{
      const el = nameEls[i];
      if(focusIndex !== null || (portraitLayout && (-namePoint.copy(item.position).project(camera).y*.5+.5)*height<gridTop)){ el.style.opacity = 0; return; }
      namePoint.copy(item.position); namePoint.y -= portraitLayout?1.53:3.1;
      namePoint.project(camera);
      el.style.left = ((namePoint.x*.5+.5)*width).toFixed(1) + 'px';
      el.style.top = ((-namePoint.y*.5+.5)*height).toFixed(1) + 'px';
      // on a narrow screen only the live name stays, the others would crowd each other
      const base = portraitLayout ? .94 : isAlive(i) ? .95 : (i === hoverIndex ? 1 : (width < 600 ? 0 : .42));
      el.classList.toggle('is-hover', i === hoverIndex);
      el.style.opacity = (base * appear[i] * (revealedAt === Infinity ? 0 : 1)).toFixed(3);
    });
  }

  const clock=new THREE.Clock();
  const ease=(x)=> x<.5 ? 4*x*x*x : 1-Math.pow(-2*x+2,3)/2;
  let pending=0,lastFrame=0,activeUntil=0,lost=false;
  function schedule(){
    if(pending)cancelAnimationFrame(pending);
    pending=0;
    if(!waiting && !document.hidden && !checkout.open && !lost)pending=requestAnimationFrame(render);
  }
  function wake(){activeUntil=performance.now()+900;}
  for(const event of ['pointerdown','pointermove','wheel','resize','keydown'])
    window.addEventListener(event,wake,{passive:true});
  window.addEventListener('message',e=>{
    if(waiting && e.source===parent && e.origin===location.origin &&
       (e.data==='bravovic:reveal'||e.data==='bravovic:arrived')){
      waiting=false;
      clock.start();
      wake();
      schedule();
    }
  });
  document.addEventListener('visibilitychange',schedule);
  new MutationObserver(schedule).observe(checkout,{attributes:true,attributeFilter:['open']});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;schedule();});
  canvas.addEventListener('webglcontextrestored',()=>{lost=false;resize();schedule();});
  function render(now=performance.now()){
    pending=0;
    const idle=mobileGPU && !flight && now>activeUntil && clock.elapsedTime>4 && perf.done;
    if(idle && now-lastFrame<32){schedule();return;}
    lastFrame=now;
    const dt=Math.min(clock.getDelta(),.05), time=clock.elapsedTime;
    if(flight){
      flight.t=Math.min(1,flight.t+dt/flight.dur);
      const e=ease(flight.t);
      if(flight.via){
        // through the cell and back out: a curve that passes close to the body before settling
        const u=1-e;
        camera.position.set(0,0,0).addScaledVector(flight.fromPos,u*u).addScaledVector(flight.via,2*u*e).addScaledVector(flight.toPos,e*e);
        lookNow.set(0,0,0).addScaledVector(flight.fromLook,u*u).addScaledVector(flight.viaLook,2*u*e).addScaledVector(flight.toLook,e*e);
        if(flight.flashAt!==null && flight.t>=flight.flashAt){
          flight.flashAt=null;
          flashEl.style.setProperty('--flash','#'+colorFor(mainNodes[flight.cardFor].app).getHexString());
          flashEl.classList.remove('is-on'); void flashEl.offsetWidth; flashEl.classList.add('is-on');
        }
        if(flight.cardAt!==null && flight.t>=flight.cardAt){ flight.cardAt=null; if(focusIndex===flight.cardFor) renderCard(flight.cardFor); }
      }else{
        camera.position.lerpVectors(flight.fromPos,flight.toPos,e).addScaledVector(UP,Math.sin(Math.PI*e)*flight.lift);
        lookNow.lerpVectors(flight.fromLook,flight.toLook,e);
      }
      if(flight.t>=1){ cameraGoal.copy(flight.toPos); lookGoal.copy(flight.toLook); flight=null; }
    }else{
      const k=1-Math.exp(-dt*2.8);
      if(focusIndex===null){
        // overview: the camera drifts a little with the pointer, so near and far cells slide past each other;
        // on a phone it also follows the vertical scroll
        if(!reduceMotion){ parallax.x += (pointer.x - parallax.x) * (1 - Math.exp(-dt*2.5)); parallax.y += (pointer.y - parallax.y) * (1 - Math.exp(-dt*2.5)); }
        cameraGoal.set(baseCamera.x + parallax.x*1.1, baseCamera.y - parallax.y*.6 - overviewScroll, baseCamera.z);
        lookGoal.set(baseLook.x, baseLook.y - overviewScroll, baseLook.z);
        portfolio.classList.toggle('is-scrolled', overviewScroll > .8);
        portfolio.classList.toggle('can-scroll', maxScroll > .5 && overviewScroll < .8);
      }
      camera.position.lerp(cameraGoal,k); lookNow.lerp(lookGoal,k);
    }
    camera.lookAt(lookNow);
    camera.updateMatrixWorld();
    headLine.visible = focusIndex===null && !portfolio.classList.contains("is-scrolled");
    if(headLine.visible) placeHeadAnchor();
    if(revealedAt === Infinity && time > 3.4) revealHeadline(time);   // in case the impulse never arrives
    mainNodes.forEach((_, i)=>{ const x = THREE.MathUtils.clamp((time - appearAt[i]) / .8, 0, 1); appear[i] = x * x * (3 - 2 * x); });
    headLine.material.opacity = .15 * appear[HEAD_FROM];
    for(const {a,b,line,horizontal} of bridges){
      line.material.opacity=(horizontal?.32:.21)*Math.min(appear[a],appear[b]);
    }
    placeNames();
    const hoverNow = focusIndex===null ? hoverIndex : -1;

    mainNodes.forEach((item,index)=>{
      const beat=beats[index], amp=AMP[item.app.status];
      // a dark cell under the pointer half wakes up: a preview of what it would look like alive
      const hoverGoal = (index===hoverIndex && focusIndex===null) ? 1 : 0;
      item.hover = (item.hover||0) + (hoverGoal - (item.hover||0)) * (1 - Math.exp(-dt*6));
      if(hoverGoal && lastHover!==index){ satelliteGroups[index].forEach((sat, k)=>{ sat.hit = time + .1 + k*.08; sat.flash = 1; }); }
      const rest = isAlive(index) ? 0 : 1 - .6*item.hover;   // 0 = alive, 1 = dark
      if(time>=beat.next && rest>.6){ beat.next=time+.4; }
      else if(time>=beat.next){ beat.last=time; beat.next=time+BEAT*(.9+.2*rand()); beat.sent=false; }
      const since=time-beat.last, pulse=Math.exp(-since*5);
      if(!beat.sent&&since>=WAVE_TO_TIPS){ beat.sent=true; outgoing[index].forEach((route)=>{ if(route.target.headline&&focusIndex!==null) return; if(route.target.main!==undefined&&!isAlive(route.target.main)) return; launch(route.a,route.b,route.target); }); }
      beat.nudge*=Math.exp(-dt*3);
      // a resting neuron goes back to its waiting-dim state (front below zero), so it is plainly off
      item.node.uniforms.uFront.value=Math.min(1.15,since*1.3)*(1-rest)-.5*rest;
      // up close the cell body must stay glassy: halo and flash step back as the camera comes in
      const far=THREE.MathUtils.smoothstep(camera.position.distanceTo(item.position),4,16);
      item.node.uniforms.uFlash.value=Math.min(1,amp*pulse*.9+beat.nudge)*(.35+.65*far)*(1-.9*rest);
      item.node.group.scale.setScalar(1+.03*amp*pulse);
      item.glow.material.opacity=(item.baseGlow+.22*amp*pulse+.15*beat.nudge+(item.featured?.1:0))*(.12+.88*far)*(1-.92*rest)*appear[index];
      // fading in during the opening (additive light: darker colour = less visible)
      // dark cells breathe very slowly, so the screen never looks frozen
      const breath = (isAlive(index) || reduceMotion) ? 1 : 1 + .16*Math.sin(time*.7 + index*1.7);
      const a=appear[index]*breath;
      item.node.uniforms.uColor.value.copy(item.baseColor).multiplyScalar(a);
      item.node.uniforms.uNucleus.value.copy(item.baseNucleus).multiplyScalar(a);
      item.node.uniforms.uFlash.value*=a;
      satelliteGroups[index].forEach((sat)=>{ sat.neuron.uniforms.uColor.value.copy(sat.baseColor).multiplyScalar(a); sat.neuron.uniforms.uNucleus.value.copy(sat.baseNucleus).multiplyScalar(a); });

      // while a product is explored its satellites grow into the stops of the story:
      // dark until visited, lit for good once the impulse has reached them
      const exploring=explore&&explore.index===index;
      satelliteGroups[index].forEach((satellite,k)=>{
        satellite.flash*=Math.exp(-dt*3);
        const group=satellite.neuron.group, goal=(exploring?(k===explore.stop?.4:.3):SAT_SCALE)*satellite.size;
        const size=group.scale.x+(goal-group.scale.x)*(1-Math.exp(-dt*4));
        group.scale.setScalar(size); satellite.glow.scale.setScalar(4.5*size);
        if(exploring){
          const since=time-satellite.visitAt, on=since>=0;
          satellite.neuron.uniforms.uFront.value=on?Math.min(1.15,since*1.4):0;
          satellite.neuron.uniforms.uFlash.value=on?Math.max(0,1-since*1.2)*.8:0;
          satellite.glow.material.opacity=satellite.base+(on?.22:0)+(k===explore.stop?.1:0);
          return;
        }
        // small neurons of an application that does not work yet stay off; only the live one (Behavior OS) is on
        const on=isAlive(index), lit=on?1:item.hover;
        const wave=time<satellite.hit?0:Math.min(1.15,(time-satellite.hit)*2.2);
        satellite.neuron.uniforms.uFront.value=-.5+(wave+.5)*lit;
        satellite.neuron.uniforms.uFlash.value=satellite.flash*.8*lit;
        satellite.glow.material.opacity=satellite.base+.25*satellite.flash;
      });
      // the small neurons at the tips only matter up close; far away they are under a pixel
      const group=budGroups[index], near=camera.position.distanceTo(item.position)<24;
      let budFlash=0, budHit=-99;
      group.buds.forEach((bud)=>{
        bud.group.visible=near&&!bud.removed; bud.glow.visible=near&&!bud.removed;
        bud.flash*=Math.exp(-dt*3.5);
        bud.glow.material.opacity=.05+.3*bud.flash;
        budFlash=Math.max(budFlash,bud.flash); budHit=Math.max(budHit,bud.hit);
      });
      group.uniforms.uFlash.value=budFlash*.9;
      group.uniforms.uFront.value=Math.min(1.15,(time-budHit)*3);

    });

    lastHover = hoverNow;
    for(let i=sparks.length-1;i>=0;i--){
      const s=sparks[i];
      s.t+=dt/s.dur;
      if(s.t>=1){ arrive(s.target,time); sparks[i]=sparks[sparks.length-1]; sparks.pop(); }
    }
    const signal=NR.palette.signal;
    sparks.forEach((s,i)=>{
      const {a,b}=s, t=Math.max(0,s.t), glow=s.t<0?0:.55+.45*Math.sin(Math.PI*t);
      if(s.target.headline)stem.getPoint(t,point).toArray(sparkPos,i*3);
      else {sparkPos[i*3]=a.x+(b.x-a.x)*t; sparkPos[i*3+1]=a.y+(b.y-a.y)*t; sparkPos[i*3+2]=a.z+(b.z-a.z)*t;}
      sparkCol[i*3]=signal.r*glow; sparkCol[i*3+1]=signal.g*glow; sparkCol[i*3+2]=signal.b*glow;
    });
    sparkGeo.setDrawRange(0,sparks.length);
    sparkGeo.attributes.position.needsUpdate=true; sparkGeo.attributes.color.needsUpdate=true;

    if(!perf.done && time > 4 && document.visibilityState === 'visible'){
      perf.frames++; perf.total += dt;
      if(perf.frames === 120){ perf.done = true; if(perf.total / perf.frames > 1/42 && pixelCap > 1){ pixelCap = 1; resize(); } }
    }
    post.render(time); schedule();
  }
  render();
  if(waiting)parent.postMessage('bravovic:ready',location.origin);
})();
