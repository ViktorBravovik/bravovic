// Real neuron anatomy: a translucent cell body with a nucleus, tapering dendrites
// that branch like the real thing, and tiny spines along them.
//   NR.buildNeuron({ type, position, basis, color, rng, shared }) -> { group, uniforms, tips }
// One neuron is one mesh (soma + nucleus + every dendrite merged) plus one set of points (spines).
window.NR = window.NR || {};
(function(){
  const V3 = THREE.Vector3;

  const MIN_RADIUS = 0.006;

  NR.NEURON_TYPES = ['pyramidal', 'multipolar', 'purkinje', 'bipolar'];

  // Shapes are built in the neuron's own frame: +x right, +y up, +z towards the arriving camera.
  const PRESETS = {
    // triangular body, one thick apical trunk ending in a tuft, basal dendrites fanning down and out
    pyramidal: { spines: 60 },
    // round body, thin dendrites in every direction
    multipolar: { spines: 34 },
    // round body, one or two trunks opening into a flat, densely branched fan
    purkinje: { spines: 60 },
    // elongated body, one process at each end
    bipolar: { spines: 26, tilt: new THREE.Euler(0.15, 0, 0.5) },
  };

  const vertexShader = `
    attribute float aPath;
    attribute float aKind;
    uniform float uFog;
    varying vec3 vN;
    varying vec3 vV;
    varying float vPath;
    varying float vKind;
    varying float vFade;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float d = length(mv.xyz);
      vN = normalize(normalMatrix * normal);
      vV = normalize(-mv.xyz);
      vPath = aPath;
      vKind = aKind;
      // fades out right in front of the lens (the camera rides through the cell) and into the distance
      vFade = smoothstep(0.6, 3.5, d) * exp(-uFog * uFog * d * d);
      gl_Position = projectionMatrix * mv;
    }`;
  const fragmentShader = `
    #define REST_DIM 0.38
    uniform vec3 uColor;
    uniform vec3 uNucleus;
    uniform vec3 uSignal;
    uniform vec3 uSignalHot;
    uniform float uFront;   // how far the firing wave has run out from the cell body (0..1.15 along aPath)
    uniform float uFlash;   // cell-body flash as the wave sets off
    varying vec3 vN;
    varying vec3 vV;
    varying float vPath;
    varying float vKind;
    varying float vFade;
    void main(){
      float rim = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
      // dendrites: soft glow, a little dimmer towards the tips
      vec3 dend = uColor * (0.2 + 0.8 * rim) * (1.0 - 0.4 * vPath);
      // cell body: nearly clear in the middle, bright membrane at the edge
      vec3 soma = uColor * (0.07 + 1.25 * rim);
      vec3 nucl = uNucleus * (0.16 + 0.4 * rim);
      vec3 col = vKind < 0.5 ? dend : (vKind < 1.5 ? soma : nucl);
      // firing: a hot head with a short tail runs outwards; what it has passed stays lit, the rest waits dim
      float x = uFront - vPath;
      // a waiting cell body is dimmer still, so the next neuron down the line does not outshine the one you are at
      float rest = mix(vKind > 0.5 ? 0.5 * REST_DIM : REST_DIM, 1.0, smoothstep(0.0, 0.12, x));
      float head = smoothstep(-0.02, 0.0, x) * exp(-max(x, 0.0) / 0.14) * (1.0 - smoothstep(1.0, 1.15, uFront));
      // amber stays amber: the blue underneath steps back while the wave is on it, only the very tip runs hot
      vec3 fire = (uSignal * head + uSignalHot * 0.35 * head * head * head) * (0.4 + 0.5 * rim);
      float flash = vKind > 0.5 ? uFlash : 0.0;
      fire += uSignal * flash * (vKind < 1.5 ? 0.06 + 0.5 * rim : 0.22);
      gl_FragColor = vec4((col * rest * (1.0 - 0.75 * max(head, flash)) + fire) * vFade, 1.0);
    }`;
  const spineVertex = `
    attribute float aPath;
    uniform float uFog;
    uniform float uPx;
    uniform float uFront;
    varying float vFade;
    varying float vRest;
    varying float vHead;
    void main(){
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      float d = length(mv.xyz);
      vFade = smoothstep(0.6, 3.5, d) * exp(-uFog * uFog * d * d) * (1.0 - 0.3 * aPath);
      float x = uFront - aPath;
      vRest = mix(0.38, 1.0, smoothstep(0.0, 0.12, x));
      vHead = smoothstep(-0.02, 0.0, x) * exp(-max(x, 0.0) / 0.1) * (1.0 - smoothstep(1.0, 1.15, uFront));
      gl_PointSize = max(1.5, 0.06 * (1.0 + 0.8 * vHead) * uPx * projectionMatrix[1][1] * 0.5 / d);
      gl_Position = projectionMatrix * mv;
    }`;
  const spineFragment = `
    uniform vec3 uColor;
    uniform vec3 uSignalHot;
    varying float vFade;
    varying float vRest;
    varying float vHead;
    void main(){
      float r = length(gl_PointCoord - 0.5) * 2.0;
      // each spine flashes as the wave passes it
      vec3 col = uColor * 0.9 * vRest * (1.0 - 0.7 * vHead) + uSignalHot * vHead * 0.9;
      gl_FragColor = vec4(col * vFade * smoothstep(1.0, 0.2, r), 1.0);
    }`;

  // reach (optional): world points to grow toward. The cell then has exactly one dendrite to each of them
  // and no other branches, so every dendrite it has ends in something.
  NR.buildNeuron = function({ type, position, basis, color, rng, shared, reach, tiny=false }){
    // Preserve branch paths and random seeds for distant satellites.
    const RADIAL=tiny?4:6, TUBULAR=tiny?7:10;
    const P = PRESETS[type] || PRESETS.multipolar;
    const M = basis.clone();
    if(P.tilt) M.multiply(new THREE.Matrix4().makeRotationFromEuler(P.tilt));
    const pos = [], nor = [], path = [], kind = [], idx = [];
    const segments = [];   // every dendrite piece, for placing spines
    const tips = [];
    const leafFlags = [];   // true where a branch ends without children: the outermost tips
    let maxPath = 0.001;

    const jitter = (k)=> new V3(rng()*2-1, rng()*2-1, rng()*2-1).multiplyScalar(k);
    const perpTo = (v)=>{
      const p = new V3(rng()*2-1, rng()*2-1, rng()*2-1).cross(v);
      return p.lengthSq() < 1e-6 ? new V3(1,0,0) : p.normalize();
    };

    function addSphere(radius, wSeg, hSeg, kindId, shape){
      const g = new THREE.SphereGeometry(radius, tiny?14:wSeg, tiny?10:hSeg);
      const p = g.attributes.position;
      const v = new V3();
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p, i);
        if(shape) shape(v, radius);
        p.setXYZ(i, v.x, v.y, v.z);
      }
      g.computeVertexNormals();
      const base = pos.length / 3, n = g.attributes.normal;
      for(let i=0;i<p.count;i++){
        pos.push(p.getX(i), p.getY(i), p.getZ(i));
        nor.push(n.getX(i), n.getY(i), n.getZ(i));
        path.push(0); kind.push(kindId);
      }
      const gi = g.index.array;
      for(let i=0;i<gi.length;i++) idx.push(base + gi[i]);
      g.dispose();
    }

    // a tube whose radius shrinks along its length (TubeGeometry cannot taper)
    function addTube(curve, r0, r1, path0, len){
      const frames = curve.computeFrenetFrames(TUBULAR, false);
      const base = pos.length / 3;
      const p = new V3(), n = new V3();
      for(let i=0;i<=TUBULAR;i++){
        const t = i / TUBULAR;
        curve.getPointAt(t, p);
        const r = r0 + (r1 - r0) * t;
        for(let j=0;j<RADIAL;j++){
          const a = (j / RADIAL) * Math.PI * 2;
          n.copy(frames.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a));
          pos.push(p.x + n.x*r, p.y + n.y*r, p.z + n.z*r);
          nor.push(n.x, n.y, n.z);
          path.push(path0 + len * t); kind.push(0);
        }
      }
      for(let i=0;i<TUBULAR;i++) for(let j=0;j<RADIAL;j++){
        const a = base + i*RADIAL + j, b = base + i*RADIAL + (j+1)%RADIAL;
        const c = a + RADIAL, d = b + RADIAL;
        idx.push(a, c, b, b, c, d);
      }
    }

    // o: branch options { wander, bias, flat, kids, tipKids, from, span, shrink, angMin, angMax }
    function branch(origin, dir, len, r0, depth, path0, o){
      r0 = Math.max(r0, MIN_RADIUS);
      const n = 4 + Math.floor(rng()*3);
      const pts = [origin.clone()];
      const d = dir.clone().normalize(), p = origin.clone();
      for(let k=1;k<n;k++){
        d.add(jitter(o.wander));
        if(o.bias) d.addScaledVector(o.bias, 0.12);
        if(o.flat) d.z *= 0.2;
        d.normalize();
        p.addScaledVector(d, len / (n-1));
        pts.push(p.clone());
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      // branches that end here thin out to a point; ones that carry children keep some body
      const r1 = Math.max(r0 * (depth > 0 ? 0.55 : 0.25), MIN_RADIUS * 0.5);
      addTube(curve, r0, r1, path0, len);
      segments.push({ curve, r0, r1, path0, len });
      maxPath = Math.max(maxPath, path0 + len);
      tips.push(pts[n-1].clone());
      leafFlags.push(depth === 0);
      if(depth > 0){
        const kids = depth === 1 && o.tipKids ? o.tipKids : (o.kids || 2);
        for(let c=0;c<kids;c++){
          const t = o.from + rng() * o.span;
          const at = curve.getPointAt(t), tan = curve.getTangentAt(t);
          const ang = THREE.MathUtils.degToRad(o.angMin + rng() * (o.angMax - o.angMin));
          let cd;
          if(o.flat){
            // stay in the plane of the fan, alternating sides
            const side = kids === 3 ? c - 1 : (c % 2 ? 1 : -1);
            cd = tan.clone().applyAxisAngle(new V3(0,0,1), ang * side + (rng()-0.5)*0.25);
          }else{
            cd = tan.clone().applyAxisAngle(perpTo(tan), ang);
          }
          branch(at, cd, len * o.shrink, (r0 + (r1 - r0) * t) * 0.8, depth - 1, path0 + len * t, o);
        }
      }
      return curve;
    }

    // organic, slightly lumpy membrane
    const ph = [rng()*6.28, rng()*6.28, rng()*6.28];
    const lumps = (v)=> 1 + 0.05*Math.sin(v.x*7 + ph[0]) + 0.05*Math.sin(v.y*6 + ph[1]) + 0.04*Math.sin(v.z*8 + ph[2]);
    const SOMA = 0.5;

    if(reach && reach.length){
      // every cell its own body: size and how tall or round it is
      const bodyScale = 0.82 + rng() * 0.42, tall = 0.95 + rng() * 0.45, wide = 0.9 + rng() * 0.25;
      addSphere(SOMA * bodyScale, 28, 20, 1, (v)=>{ const f = lumps(v); v.x *= f * wide; v.z *= f; v.y *= tall * f; });
      const thick = 0.8 + rng() * 0.5;
      const Minv = M.clone().invert();
      reach.forEach((target)=>{
        const local = target.clone().sub(position).applyMatrix4(Minv);
        const dir = local.clone().normalize(), start = dir.clone().multiplyScalar(SOMA * bodyScale * 0.85);
        const len = start.distanceTo(local);
        // a gentle, slightly organic curve from the cell body to the target
        const side = perpTo(dir).multiplyScalar(len * (0.05 + rng() * 0.1) * (rng() < .5 ? -1 : 1));
        const pts = [start, start.clone().lerp(local, .35).add(side), start.clone().lerp(local, .7).addScaledVector(side, .4), local.clone()];
        const curve = new THREE.CatmullRomCurve3(pts);
        const r0 = 0.055 * thick * (0.8 + rng() * 0.4), r1 = 0.02 * thick;
        addTube(curve, r0, r1, 0, len);
        segments.push({ curve, r0, r1, path0:0, len });
        maxPath = Math.max(maxPath, len);
        tips.push(local.clone()); leafFlags.push(true);
      });
    }else if(type === 'pyramidal'){
      addSphere(SOMA, 28, 20, 1, (v, r)=>{
        const h = (v.y / r + 1) / 2;                    // 0 at the base, 1 at the apex
        const f = (1.2 - 0.62 * h * h) * lumps(v);
        v.x *= f; v.z *= f; v.y *= 1.4;
      });
      const apical = branch(new V3(0, 0.6, 0), new V3(0.05, 1, 0), 3.0, 0.07, 2, 0,
        { wander:0.14, kids:3, from:0.8, span:0.2, shrink:0.42, angMin:20, angMax:60 });
      for(let k=0;k<3;k++){       // oblique branches off the trunk
        const t = 0.2 + rng()*0.45;
        const tan = apical.getTangentAt(t);
        branch(apical.getPointAt(t), tan.clone().applyAxisAngle(perpTo(tan), 0.9 + rng()*0.4), 0.9 + rng()*0.5, 0.022, 1, 3.0*t,
          { wander:0.25, from:0.5, span:0.35, shrink:0.6, angMin:25, angMax:55 });
      }
      const basal = 4 + Math.floor(rng()*2);
      for(let k=0;k<basal;k++){
        const az = (k / basal) * Math.PI * 2 + rng()*0.6;
        const dir = new V3(Math.cos(az), -0.5 - rng()*0.3, Math.sin(az)).normalize();
        branch(new V3(dir.x*0.5, -0.5, dir.z*0.5), dir, 1.7 + rng()*0.6, 0.04, 2, 0,
          { wander:0.25, bias:new V3(0,-1,0), from:0.5, span:0.35, shrink:0.62, angMin:25, angMax:55 });
      }
    }else if(type === 'purkinje'){
      addSphere(SOMA, 28, 20, 1, (v)=>{ const f = lumps(v); v.x *= f; v.z *= f; v.y *= 1.12 * f; });
      const trunks = 1 + Math.floor(rng()*2);
      for(let k=0;k<trunks;k++){
        const lean = trunks === 1 ? (rng()-0.5)*0.3 : (k ? 0.45 : -0.45);
        const dir = new V3(lean, 1, 0).normalize();
        branch(dir.clone().multiplyScalar(0.48), dir, 1.25, 0.06, 4, 0,
          { wander:0.16, flat:true, tipKids:3, from:0.5, span:0.45, shrink:0.76, angMin:24, angMax:50 });
      }
    }else if(type === 'bipolar'){
      addSphere(SOMA, 28, 20, 1, (v)=>{ const f = 0.78 * lumps(v); v.x *= f; v.z *= f; v.y *= 1.45; });
      [1, -1].forEach((s)=>{
        branch(new V3(0, 0.66*s, 0), new V3(0, s, 0), 2.6, 0.03, 2, 0,
          { wander:0.16, from:0.6, span:0.35, shrink:0.5, angMin:22, angMax:50 });
      });
    }else{   // multipolar
      addSphere(SOMA, 28, 20, 1, (v)=>{ v.multiplyScalar(lumps(v)); });
      const count = 6 + Math.floor(rng()*4);
      for(let k=0;k<count;k++){
        // spread evenly over the sphere, then loosen
        const y = 1 - 2 * (k + 0.5) / count, rad = Math.sqrt(1 - y*y), az = k * 2.39996 + rng()*0.5;
        const dir = new V3(Math.cos(az)*rad, y, Math.sin(az)*rad).add(jitter(0.25));
        dir.z *= 0.6;          // lean into the picture plane: fewer branches straight at the lens
        dir.normalize();
        branch(dir.clone().multiplyScalar(0.45), dir, 2.0 + rng()*0.8, 0.034, 2, 0,
          { wander:0.26, from:0.45, span:0.4, shrink:0.6, angMin:25, angMax:55 });
      }
    }
    addSphere(0.17, 16, 12, 2, (v)=>{ v.multiplyScalar(lumps(v)); });   // nucleus

    // spines: tiny bumps standing just off the dendrite surface
    const spinePos = [], spinePath = [];
    for(let k=0;k<P.spines;k++){
      const sgm = segments[Math.floor(rng() * segments.length)];
      const t = 0.1 + rng()*0.85;
      const at = sgm.curve.getPointAt(t), tan = sgm.curve.getTangentAt(t);
      const r = sgm.r0 + (sgm.r1 - sgm.r0) * t;
      at.addScaledVector(perpTo(tan), r + 0.02 + rng()*0.03);
      spinePos.push(at.x, at.y, at.z);
      spinePath.push((sgm.path0 + sgm.len * t) / maxPath);
    }

    // into the ride's frame: turn to face the arriving camera, then move into place
    const v = new V3();
    const turn = (arr, isDir)=>{
      for(let i=0;i<arr.length;i+=3){
        v.set(arr[i], arr[i+1], arr[i+2]);
        if(isDir) v.transformDirection(M); else v.applyMatrix4(M);
        arr[i] = v.x; arr[i+1] = v.y; arr[i+2] = v.z;
      }
    };
    turn(pos); turn(nor, true); turn(spinePos);
    for(let i=0;i<path.length;i++) path[i] /= maxPath;

    const uniforms = {
      uColor: { value: color.clone() },
      uNucleus: { value: NR.palette.nucleus.clone() },
      uSignal: { value: NR.palette.signal },
      uSignalHot: { value: NR.palette.signalHot },
      uFront: { value: 0 },
      uFlash: { value: 0 },
      uFog: shared.uFog,
      uPx: shared.uPx,
    };
    const blend = { transparent:true, blending:THREE.AdditiveBlending, depthWrite:false };

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('aPath', new THREE.Float32BufferAttribute(path, 1));   // 0 at the cell body, 1 at the farthest tip
    geo.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1));   // 0 dendrite, 1 cell body, 2 nucleus
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, side:THREE.DoubleSide, ...blend }));

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(spinePos, 3));
    sGeo.setAttribute('aPath', new THREE.Float32BufferAttribute(spinePath, 1));
    const spines = new THREE.Points(sGeo, new THREE.ShaderMaterial({ uniforms, vertexShader:spineVertex, fragmentShader:spineFragment, ...blend }));

    const group = new THREE.Group();
    group.add(mesh, spines);
    group.position.copy(position);
    const worldTips = tips.map((t)=> t.applyMatrix4(M).add(position));   // world positions, for wiring into the network
    return {
      group, uniforms,
      tips: worldTips,
      leaves: worldTips.filter((_, i)=> leafFlags[i]),
      vertices: pos.length / 3,
    };
  };
})();
