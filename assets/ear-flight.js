// Coordinates are in macro-image pixels relative to the canal opening.
// Rings share vertices at the meatus, then continue down a curved lumen.
window.buildEarFlight = function(texture, contexts) {
  const surface = document.createElement('canvas');
  const gl = surface.getContext('webgl2',{alpha:true, antialias:true, premultipliedAlpha:false});
  if (!gl) return null;
  const {sin,cos,exp,max,min}=Math;
  const bend=d=>[31*sin(d/96)**2, -18*sin(d/80)**2];
  const vertices=[],indices=[],N=144;
  function ring(sample){
    const base=vertices.length/6;
    for(let j=0;j<N;j++){
      const a=j*2*Math.PI/N;
      const r=1+.09*sin(3*a+.4)-.07*cos(2*a)+.045*sin(5*a);
      vertices.push(...sample(a,26*r*cos(a),37*r*sin(a)));
      if(base){
        const i=base+j,k=base+(j+1)%N;
        indices.push(i-N,k-N,i,i,k-N,k);
      }
    }
  }
  // Sculpt the helix, antihelix, concha, tragus and lobe around the aperture.
  for(let i=140;i>=0;i--){
    const u=i/140;
    ring((a,x,y)=>{
      const s=1+40*u**1.65;
      x*=s;y*=s;
      const bump=(cx,cy,rx,ry)=>exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2));
      const rim=Math.hypot((x+155-.32*y)/335,(y+24)/382);
      const z=(1-1/s**3)*(43*exp(-(((rim-.93)/.113)**2))+
        48*bump(-213,-33,80,222)+35*bump(-146,-178,121,60)+
        65*bump(77,-19,64,115)+38*bump(-65,139,91,67)+
        26*bump(7,298,142,102)-17*bump(-97,-64,95,95));
      return [x,y,z,(910+x)/texture.width,(485+y)/texture.height,0];
    });
  }
  for(let i=1;i<=120;i++){
    const d=i*3,[cx,cy]=bend(d);
    ring((a,x,y)=>{
      const s=1-.14*sin(d/34)+.07*sin(a*3+d/16)*sin(d/28);
      return [cx+x*s,cy+y*s,-d,(910+x*(1+d/160))/texture.width,
        (485+y*(1+d/160))/texture.height,d];
    });
  }
  // Close the far end behind the bend so no background leaks through.
  const end=vertices.length/6;
  vertices.push(...bend(360),-360,.5,.5,360);
  for(let i=0;i<N;i++)indices.push(end,end-N+i,end-N+(i+1)%N);
  const program=gl.createProgram();
  function shader(type,source){
    const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(program,sh);
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
  layout(location=0) in vec3 point;
  layout(location=1) in vec3 mapping;
  uniform vec3 camera;
  uniform vec2 lens;
  uniform vec2 roll;
  out vec3 uv;
  out vec3 world;
  void main(){
    world=point;uv=mapping;
    vec3 v=point-camera;
    float w=-v.z;
    vec2 view=mat2(roll.x,roll.y,-roll.y,roll.x)*v.xy;
    gl_Position=vec4(view*lens,w*1.00001-.5,w);
  }`);
  shader(gl.FRAGMENT_SHADER,`#version 300 es
  precision highp float;
  uniform sampler2D skin;
  uniform vec3 periphery;
  in vec3 uv;
  in vec3 world;
  out vec4 color;
  void main(){
    vec2 edge=gl_FragCoord.xy/periphery.xy*2.-1.;
    float blur=periphery.z*smoothstep(.22,1.12,length(edge));
    vec2 delta=(uv.xy-vec2(910./1670.,485./941.))*.022*blur;
    vec4 pixel=texture(skin,uv.xy)*.4
      +.2*(texture(skin,uv.xy-delta)+texture(skin,uv.xy+delta))
      +.1*(texture(skin,uv.xy-2.*delta)+texture(skin,uv.xy+2.*delta));
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    float d=uv.z;
    float light=.77+.28*dot(n,normalize(vec3(-.4,-.6,.7)));
    vec3 wall=mix(pixel.rgb,vec3(.34,.133,.084),.42)*light;
    vec3 rgb=mix(pixel.rgb,wall,smoothstep(0.,21.,d));
    // Scattered light softens the near edge of the passage.
    rgb=mix(rgb,vec3(.19,.075,.043),smoothstep(0.,90.,d)*.58);
    rgb=mix(rgb,vec3(3.,7.,13.)/255.,smoothstep(2.,183.,d));
    // Cool reflected light grows behind the first bend of the lumen.
    rgb+=vec3(.028,.098,.19)*smoothstep(0.,205.,d) + vec3(.012,.035,.065)*exp(-dot(world.xy,world.xy)/2800.);
    color=vec4(rgb,pixel.a);
  }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);
  for(let i=0;i<2;i++){
    gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,i*12);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,texture);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.enable(gl.DEPTH_TEST);
  const eye=gl.getUniformLocation(program,'camera'),lens=gl.getUniformLocation(program,'lens');
  const roll=gl.getUniformLocation(program,'roll'),periphery=gl.getUniformLocation(program,'periphery');
  contexts?.add(gl);
  return (ctx,w,h,unit,scale,t)=>{
    if(gl.isContextLost())return false;
    if(surface.width!==w||surface.height!==h){
      surface.width=w;surface.height=h;gl.viewport(0,0,w,h);
    }
    // Match incoming magnification and its derivative, then cross z=0.
    const f=.68*unit;
    const z=t<7.9?f/scale:110-550*(t-7.9);
    const [x,y]=bend(max(0,-z));
    // Roll around the viewing ray, returning level at the canal entrance.
    const phase=min(1,max(0,(t-7.16)/.94));
    const angle=.055*sin(Math.PI*phase)**2;
    gl.uniform3f(periphery,w,h,min(1,max(0,(t-7.46)/.35)));
    gl.uniform2f(roll,cos(angle),sin(angle));
    gl.uniform3f(eye,x,y,z);gl.uniform2f(lens,2*f/w,-2*f/h);
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    ctx.drawImage(surface,0,0);
    return true;
  };
};
