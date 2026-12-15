// The "lens": everything the scene goes through before it reaches the screen.
//   scene -> bloom (real glow) -> grade (tone curve, colour fringing, vignette, film grain)
window.NR = window.NR || {};

// Tunables for the look, in one place.
NR.LOOK = {
  bloomStrength: 0.85,
  bloomRadius: 0.7,
  bloomThreshold: 0.12,
  exposure: 1.2,     // filmic roll-off: bright overlaps go soft instead of clipping
  fringe: 0.002,     // colour fringing at the corners (0 at the centre)
  vignette: 0.55,
  grain: 0.035,
};

NR.GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uExposure: { value: 1 },
    uFringe: { value: 0 },
    uVignette: { value: 0 },
    uGrain: { value: 0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime, uExposure, uFringe, uVignette, uGrain;
    varying vec2 vUv;
    float hash(vec2 p){
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    void main(){
      vec2 c = vUv - 0.5;
      float r = length(c);
      // colour fringing grows towards the corners, like a real lens
      vec2 off = c * (r * r) * uFringe * 4.0;
      vec3 col = vec3(
        texture2D(tDiffuse, vUv + off).r,
        texture2D(tDiffuse, vUv).g,
        texture2D(tDiffuse, vUv - off).b);
      col = 1.0 - exp(-col * uExposure);
      col *= 1.0 - uVignette * smoothstep(0.28, 0.78, r);
      col += vec3(0.004, 0.006, 0.012);           // blacks are deep blue, never dead
      // fine grain; it also dithers the dark gradients so they survive video compression
      float n = hash(gl_FragCoord.xy + mod(floor(uTime * 24.0), 64.0) * vec2(37.0, 91.0)) - 0.5;
      col += n * uGrain;
      gl_FragColor = vec4(col, 1.0);
    }`,
};

NR.createPost = function(renderer, scene, camera){
  const L = NR.LOOK;
  // if the post-processing scripts did not load, fall back to a plain render
  if(!THREE.EffectComposer || !THREE.UnrealBloomPass || !THREE.ShaderPass){
    return {
      setSize(w, h, pr){ renderer.setPixelRatio(pr); renderer.setSize(w, h, false); },
      render(){ renderer.render(scene, camera); },
    };
  }
  // half-float buffers: overlapping glows can exceed 1.0 and bloom properly instead of clamping.
  // multisampled where available, so the thin lines stay smooth.
  const params = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.HalfFloatType };
  const phone=matchMedia("(pointer: coarse)").matches;
  const target = renderer.capabilities.isWebGL2
    ? new THREE.WebGLMultisampleRenderTarget(4, 4, params)
    : new THREE.WebGLRenderTarget(4, 4, params);
  const composer = new THREE.EffectComposer(renderer, target);
  composer.addPass(new THREE.RenderPass(scene, camera));
  const bloom = new THREE.UnrealBloomPass(new THREE.Vector2(4, 4), L.bloomStrength, L.bloomRadius, L.bloomThreshold);
  composer.addPass(bloom);
  const grade = new THREE.ShaderPass(NR.GradeShader);
  grade.uniforms.uExposure.value = L.exposure;
  grade.uniforms.uFringe.value = L.fringe;
  grade.uniforms.uVignette.value = L.vignette;
  grade.uniforms.uGrain.value = L.grain;
  composer.addPass(grade);

  return {
    setSize(w, h, pr){
      renderer.setPixelRatio(pr);
      renderer.setSize(w, h, false);
      composer.setPixelRatio(pr);
      composer.setSize(w, h);
      if(phone)bloom.setSize(Math.ceil(w*pr*.75),Math.ceil(h*pr*.75));
    },
    render(time){
      grade.uniforms.uTime.value = time;
      composer.render();
    },
  };
};
