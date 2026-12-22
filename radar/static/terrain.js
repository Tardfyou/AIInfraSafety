// Ground positions are reconstructed from the per-site Copernicus height grid.
// The camera, atmosphere and reflections are rendered locally. See docs/scenery.md.
import { clamp, canRenderOffscreen } from './motion.js';

const { sin, cos, atan, min, max } = Math;
const rad = Math.PI / 180;
const optics = {
  // eye above sea level in km, lake level, elevation of view, bearing offset, field of view
  fuji: { eye: 0.869, water: 0.831, pitch: 0.047, heading: 0.273, half: 0.755, region: 0 },
  valley: { eye: 1.628, water: -2, pitch: 0.037, heading: 0.29, half: 0.854, region: 1 },
  sound: { eye: 0.143, water: 0, pitch: 0.062, heading: 0.23, half: 0.98, region: 2 },
};
const vertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 xyz;
layout(location=1) in vec2 features;
uniform vec2 extent;
uniform vec3 eye;
uniform vec4 rotation;
uniform float shore;
uniform float reflection;
out vec3 point;
out vec2 terrain;
void main(){
  point=xyz;
  terrain=features;
  vec3 p=xyz-eye;
  if(reflection<0.)p.y=2.*shore-xyz.y-eye.y;
  vec3 q=vec3(rotation.y*p.x-rotation.x*p.z,p.y,rotation.x*p.x+rotation.y*p.z);
  vec3 v=vec3(q.x,rotation.w*q.y-rotation.z*q.z,rotation.z*q.y+rotation.w*q.z);
  gl_Position=vec4(v.xy/extent,1.00024*v.z-.019,v.z);
}`;
const functions = `
uniform highp int region;
uniform float shore;
uniform float night;
uniform vec3 eye;
uniform sampler2D noiseField;
float noise(vec2 x){return texture(noiseField,x*.00390625).r;}
float ridge(vec2 x){
 return .54*noise(x)+.27*noise(x*2.17+21.3)+.13*noise(x*4.96)+.06*noise(x*10.1);
}
`;
const mountain = `#version 300 es
precision highp float;
in vec3 point;
in vec2 terrain;
out vec4 pixel;
uniform float reflection;
${functions}
void main(){
 float h=point.y;
 float dist=length(point-eye);
 bool lake=region==2?h<.0015:h<.833 && dist<3.58 && h>.813;
 if (shore>=0. && lake){
   if(reflection<0.) discard;
   pixel=vec4(0.,0.,0.,.5);
   return;
 }
// Surfaces in metres, with a consistent ground scale at any zoom.
 vec2 xy=point.xz;
 float cliff=1.-terrain.y;
 vec3 view=normalize(point-eye);
 float slope=terrain.y;
 vec2 face=vec2(point.x+.46*point.z,h);
 vec2 shear=vec2(noise(face*3.)+.3*noise(face*12.),noise(face*4.1+2.));
 float stone1=ridge(face*vec2(12.,3.7)+shear*.47);
 float stone2=ridge((face+shear*.0021)*vec2(155.,32.)+stone1*4.);
 float cracks=pow(abs(sin((stone1*2.4+stone2)*6.28)),6.);
 float grove=ridge(xy*66.+.2*h);
 float grain=noise(xy*507.);
 float canopy=ridge(xy*227.)*.76+grove*.24;
 float rough=(.57*stone1+.43*stone2);
 float terrainLight=terrain.x;
 float lit=clamp((terrainLight-.06)*1.46,0.,1.);
 float forest=smoothstep(region==2?.22:.42,region==2?.83:.88,slope+(grove-.52)*.48);
 float limit=region==0?2.07:region==1?2.74:1.16;
 forest*=1.-smoothstep(limit-.34,limit+.14,h+grove*.26);
 float altitude=max(0.,h-((region==1)?1.12:shore));
 vec3 trees=mix(vec3(.022,.067,.137),vec3(.055,.245,.263),.6);
 if(region==1)trees=vec3(.038,.085,.141);
 if(region==2)trees=vec3(.026,.145,.17);
 trees*=.66+.57*grove+.38*(canopy-.5)+.24*(grain-.5);
 trees+=vec3(.404,.223,.068)*pow(lit,1.42)*(.35+.82*canopy);
 float faceLight=clamp(.81*lit+(.21*stone2+.32*stone1-.26)+.09*cracks-.046,0.,1.);
 vec3 rock=mix(vec3(.114,.136,.244),vec3(.996,.511,.271),sqrt(faceLight));
 if(region==1)rock=mix(vec3(.165,.166,.277),vec3(1.13,.60,.296),smoothstep(.01,.65,faceLight));
 if(region==2)rock=mix(vec3(.055,.137,.205),vec3(.52,.685,.708),faceLight);
 // Two scales of joints on the granite faces. Avoid shimmer at long range.
 float grainScale=1.-smoothstep(.004,.036,fwidth(h));
 float joint=abs(sin((face.x+.32*face.y)*39.+2.6*stone1+.77*stone2));
 float stain=smoothstep(.56,.91,noise(face*vec2(3.1,1.33)+.66*rough));
 rock*=(.63+.53*rough+stone2*.11)*(1.-grainScale*cliff*(.23*stain+.14*(1.-smoothstep(.03,.22,joint))));
 rock+=vec3(.09,.082,.062)*cliff*(1.-terrainLight)*stone1;
 vec3 color=mix(rock,trees,forest);
 float snowline=region==0?2.46:region==1?3.12:1.58;
 float veins=0.;
 if(region==0){
   float angle=atan(point.x-4.94,point.z-17.66);
   vec2 a=vec2(angle*32.+.5*(rough-.5),h*1.77);
   veins=ridge(a*2.6+ridge(a)*1.5);
   snowline-=.59*(veins-.42);
   color=mix(color,mix(vec3(.133,.199,.413),vec3(.554,.342,.353),lit),.64*smoothstep(1.4,2.22,h));
 }
 float snow=smoothstep(snowline-.115,snowline+.115,h+(rough-.5)*.39-.52*cliff-sin(h*38.)*.009);
 vec3 frost=mix(vec3(.425,.571,.858),vec3(1.13,.873,.811),clamp(.05+lit*1.54,0.,1.));
 frost*=.86+.16*rough+.04*veins+.035*grain;
 color=mix(color,frost,snow);
 // Rayleigh tint in the distance and a denser, low bank of valley mist.
 float air=region==0?.061:region==1?.18:.154;
 float thickness=max(0.,dist-.68)*air*exp(-altitude*.53);
 float haze=clamp(1.-exp(-thickness),.0,.88);
 float glow=exp(-.8*abs(view.x-.54));
 vec3 aerial=region==0?vec3(.38,.545,.862):region==1?vec3(.526,.471,.705):vec3(.26,.576,.73);
 vec3 horizon=region==0?vec3(1.,.701,.684):region==1?vec3(1.,.624,.50):vec3(.785,.865,.93);
 aerial=mix(aerial,horizon,clamp(haze*haze*.83*glow,0.,1.));
 color=mix(color,aerial,haze);
 float floorFog=exp(-altitude*(region==0?6.6:3.9))*(.72+.28*ridge(face*vec2(4.,12.)));
 float distances=smoothstep(.85,region==2?7.:15.,dist);
 float mist=clamp(floorFog*distances*(.6+.36*glow),0.,.9);
 color=mix(color,horizon,mist);
 if(region==0)color=mix(color,vec3(.077,.205,.44),.38*(1.-smoothstep(.84,2.28,h)));
 if(region==1)color=mix(color,vec3(.076,.098,.237),.44*exp(-altitude*.71)*(1.-haze));
 vec3 dusk=color*vec3(.302,.41,.67)+vec3(.008,.009,.05);
 dusk=mix(dusk,vec3(.246,.335,.627),.32*haze);
 if(region==0 && h<.991 && dist>2.){
   float house=smoothstep(.858,.974,noise(xy*93.))*smoothstep(.3,.68,noise(xy*7.));
   dusk+=vec3(1.,.67,.32)*house;
 }
 color=mix(color,dusk,night);
 pixel=vec4(color,1.);
}`;

const quad = `#version 300 es
precision highp float;
out vec2 uv;
void main(){
  vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  uv=p;gl_Position=vec4(p*2.-1.,0.,1.);
}`;

const atmosphere = `#version 300 es
precision highp float;
in vec2 uv;
out vec4 pixel;
uniform vec2 extent;
uniform vec4 rotation;
uniform float clock;
uniform sampler2D land;
uniform sampler2D mirror;
${functions}
vec3 sky(vec3 ray) {
  float h=clamp(ray.y,.0,.98);
  float x=ray.x;
  float flare=pow(max(dot(ray,normalize(vec3(.53,.088,.88))),0.),13.);
  vec3 zenith=region==0?vec3(.106,.308,.786):region==1?vec3(.202,.227,.601):vec3(.064,.365,.627);
  vec3 horizon=region==0?vec3(1.,.692,.677):region==1?vec3(1.02,.62,.495):vec3(.673,.832,.967);
  vec3 blue=mix(horizon,zenith,1.-exp(-h*(region==2?4.25:5.46)));
  blue+=flare*vec3(.204,.137,.054)*exp(-h*2.);
  float drift=clock*.003;
  vec2 p=vec2(x*3.+drift,h*23.-1.4*x);
  float patchwork=ridge(p+ridge(p*2.)*.77);
  float striae=ridge(3.45*p+patchwork*1.52+ridge(p)*2.8);
  float stratus=.53*patchwork+.34*striae+.13*ridge(p*11.);
  float cloud=smoothstep(.468,.739,stratus)*smoothstep(.01,.08,h);
  vec3 cloudColor=mix(vec3(1.,.751,.72),vec3(1.,.946,.875),striae);
  if(region==2)cloudColor=vec3(.92,.98,.998);
  blue=mix(blue,cloudColor,cloud*(.57+.18*flare));
  if(night>0.){
    vec3 dusk=mix(vec3(.291,.377,.67),vec3(.022,.042,.154),1.-exp(-h*6.9));
    vec2 field=vec2(atan(ray.x,ray.z),asin(ray.y));
    vec2 cell=field*163.;
    vec2 seed=floor(cell)+.5;
    vec2 origin=.19+vec2(noise(seed+66.),noise(seed+22.))*.62;
    float radius=length(fract(cell)-origin);
    float magnitude=texture(noiseField,seed/256.).r;
    float star=smoothstep(.917,1.,magnitude)*(1.-smoothstep(.00,.159,radius));
    dusk+=star*.84*smoothstep(.03,.23,h);
    // Vary the density and tint of the distant starlight, in sky coordinates.
    float milky=exp(-abs(field.x*1.1+field.y-.41)*9.5);
    dusk+=vec3(.13,.135,.29)*milky*striae*smoothstep(.09,.22,h);
    vec3 moon=normalize(vec3(region==2?.15:-.126,.17,1.));
    float m=length(ray-moon);
    dusk+=vec3(.61,.76,1.)*(.31*exp(-30.*m)+.15*exp(-12.*m));
    if(m<.0135){
      vec2 pos=(ray.xy-moon.xy)/.012;
      float depth=sqrt(max(0.,1.-dot(pos,pos)));
      float highlands=ridge((pos+vec2(depth*.33,0.))*3.8);
      float roughness=.92+.14*noise(pos*30.)-.14*smoothstep(.45,.68,highlands);
      float light=smoothstep(-.17,.44,.75*depth+.63*pos.x+.19*pos.y);
      vec3 disk=mix(vec3(.345,.424,.635),vec3(1.06,1.044,.979)*roughness,light);
      dusk=mix(dusk,disk,1.-smoothstep(.0116,.0124,m));
    }
    dusk=mix(dusk,vec3(.5,.605,.905),cloud*.215);
    blue=mix(blue,dusk,night);
  }
  return blue;
}

void main(){
  vec2 slope=(uv*2.-1.)*extent;
  vec3 r=vec3(slope.x,rotation.w*slope.y+rotation.z,rotation.w-rotation.z*slope.y);
  vec3 ray=normalize(vec3(rotation.y*r.x+rotation.x*r.z,r.y,rotation.y*r.z-rotation.x*r.x));
  vec4 sample0=texture(land,uv);
  vec3 color=sample0.rgb;
  if(sample0.a<.25)color=sky(ray);
  else if(sample0.a<.75 && shore>=0.){
     // The second camera is mirrored about the level of the actual lake/fjord.
     vec2 waterUV=vec2(ray.x*38.,ray.y*806.);
     float f=clock*.12;
     float ripple=noise(waterUV+vec2(f,-f))+noise(waterUV*1.9+vec2(-f,1.2*f))-.98;
     float roughness=clamp(-ray.y*2.,0.,.85);
     vec2 sampleUV=uv+vec2(.002,.0086)*ripple*(1.+roughness*3.);
     vec2 blur=vec2(.00048,.00175)*(1.+roughness);
     vec4 ground=(texture(mirror,sampleUV-blur)+texture(mirror,sampleUV+blur)+texture(mirror,sampleUV)*2.)*.25;
     vec3 reflected=ground.rgb+(1.-ground.a)*sky(vec3(ray.x,-ray.y,ray.z));
     vec3 ink=region==0?vec3(.086,.358,.746):vec3(.023,.36,.438);
     color=mix(reflected,ink*(1.-night*.69),.33+.46*roughness);
     color+=(1.-night*.54)*(.041+.084*roughness)*ripple;
     color+=smoothstep(.59,.84,ripple)*(.11+.37*roughness)*vec3(.8,.89,1.)*(1.-.62*night);
  }
  // Very restrained dithering keeps smooth sky gradients intact at 8 bpc.
  color+=(noise(gl_FragCoord.xy)-.5)*.008;
  pixel=vec4(color,1.);
}`;

const canopyVertex = `#version 300 es
precision highp float;
layout(location=0) in vec3 xyz;
layout(location=1) in vec2 features;
uniform vec2 extent;
uniform vec3 eye;
uniform vec4 rotation;
uniform float shore;
uniform float reflection;
uniform float screenY;
uniform highp int region;
out vec4 treeData;
void main(){
  float seed=features.y;
  float size=(.006+.017*seed)*(region==1?1.22:.82);
  float top=xyz.y+size*.39;
  vec3 p=xyz-eye;
  p.y=(reflection<0.?2.*shore-top:top)-eye.y;
  vec3 q=vec3(rotation.y*p.x-rotation.x*p.z,p.y,rotation.x*p.x+rotation.y*p.z);
  vec3 v=vec3(q.x,rotation.w*q.y-rotation.z*q.z,rotation.z*q.y+rotation.w*q.z);
  gl_Position=vec4(v.xy/extent,1.00024*v.z-.019,v.z);
  gl_PointSize=clamp(size*screenY/(2.*extent.y*max(.05,v.z)),1.,95.);
  treeData=vec4(seed,features.x,length(p),xyz.y);
}`;

const canopyFragment = `#version 300 es
precision highp float;
in vec4 treeData;
out vec4 pixel;
uniform float reflection;
${functions}
void main(){
   vec2 p=gl_PointCoord;
   if(reflection<0.)p.y=1.-p.y;
   float seed=treeData.x;
   float skew=.5+(seed-.5)*.097*sin(p.y*7.);
   float b=p.y*(.20+.083*seed);
   float u=abs(p.x-skew);
   float edge=b*(.60+.66*fract(p.y*7.+seed)+1.26*(noise(vec2(seed*54.+p.x*17.,p.y*22.))-.5));
   if(u>edge || (p.y>.90&&u>.028))discard;
   float halfSide=(p.x-skew)/max(.03,b);
   float facing=clamp(.42+.34*halfSide+.39*seed,0.,1.);
   vec3 color=region==1?vec3(.032,.065,.129):vec3(.016,.086,.163);
   if(region==2)color=vec3(.011,.118,.157);
   color*=.63+.57*seed+.17*facing;
   float light=smoothstep(.04,.64,treeData.y);
   color+=light*vec3(.269,.175,.091)*facing;
   float alt=max(0.,treeData.w-(region==1?1.12:shore));
   float dist=treeData.z;
   float density=(region==0?.061:region==1?.18:.154)*exp(-alt*.53);
   float hazy=clamp(1.-exp(-density*max(0.,dist-.68)),.0,.88);
   vec3 air=region==0?vec3(.38,.545,.862):region==1?vec3(.526,.471,.705):vec3(.26,.576,.73);
   vec3 warm=region==0?vec3(1.,.701,.684):region==1?vec3(1.02,.62,.495):vec3(.785,.865,.93);
   color=mix(color,mix(air,warm,hazy*hazy*.62),hazy);
   float fogLayer=exp(-alt*(region==0?6.6:3.9))*smoothstep(.85,region==2?7.:15.,dist)*.76;
   color=mix(color,warm,fogLayer);
   if(region==0)color=mix(color,vec3(.077,.205,.44),.38*(1.-smoothstep(.84,2.28,treeData.w)));
   if(region==1)color=mix(color,vec3(.076,.098,.237),.44*exp(-alt*.71)*(1.-hazy));
   vec3 dusk=color*vec3(.302,.41,.67)+vec3(.008,.009,.05);
   pixel=vec4(mix(color,dusk,night),1.);
}`;

// Barycentric placement keeps the trunk of each tree on the same triangular
// surface as the slope, including when the viewpoint changes.
function scatterTrees(positions, triangles, id) {
  let seed = 55019;
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const minHeight = id === 'fuji' ? 0.837 : id === 'valley' ? 1.09 : 0.016;
  const maxHeight = id === 'fuji' ? 1.911 : id === 'valley' ? 2.55 : 0.83;
  const maxDistance = id === 'fuji' ? 7.5 : id === 'sound' ? 5 : 9;
  const threshold = id === 'sound' ? 0.74 : 0.76;
  const result = [];
  for (let i = 0; i < triangles.length; i += 3) {
    const a = triangles[i] * 5,
      b = triangles[i + 1] * 5,
      c = triangles[i + 2] * 5;
    const h = positions[a + 1],
      z = positions[a + 2];
    if (z < 0.35 || z > maxDistance || h < minHeight || h > maxHeight || positions[a + 4] < threshold)
      continue;
    const count = Math.floor((1.8 + random() * 3.1) * Math.min(1, (maxDistance - z) * 0.89));
    for (let k = 0; k < count; k++) {
      let s = random(),
        t = random();
      if (s + t > 1) {
        s = 1 - s;
        t = 1 - t;
      }
      for (let f = 0; f < 4; f++)
        result.push(positions[a + f] * (1 - s - t) + positions[b + f] * s + positions[c + f] * t);
      result.push(random());
    }
  }
  return new Float32Array(result);
}

function unpack(bytes, id) {
  if (new TextDecoder().decode(bytes.subarray(0, 4)) !== 'SRF1') throw Error('未知的地形版本');
  const n = new DataView(bytes.buffer).getUint32(4, true);
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(8, 8 + n)));
  const { cols, rows, far } = meta;
  if (meta.id !== id || cols !== 609 || rows !== 337 || n > 2048 || bytes.length !== 8 + n + rows * cols * 4)
    throw Error('模型数据不完整');
  const field = bytes.subarray(8 + n),
    stride = rows * cols;
  const pos = new Float32Array(5 * stride);
  const tris = new Uint32Array((cols - 1) * (rows - 1) * 6);
  let size = 0;
  for (let j = 0; j < rows; j++) {
    const z = far * Math.pow(j / (rows - 1), 1.34) + 0.02;
    for (let i = 0; i < cols; i++) {
      const k = j * cols + i;
      if (i) for (let b = k; b < 4 * stride; b += stride) field[b] += field[b - 1];
      const height = field[k] + 256 * field[k + stride];
      pos[k * 5] = (z * 1.31 + 0.27) * ((2 * i) / (cols - 1) - 1);
      pos[k * 5 + 1] = height * 0.0005 - 0.512;
      pos[k * 5 + 2] = z;
      pos[k * 5 + 3] = field[k + 2 * stride] / 255;
      pos[k * 5 + 4] = field[k + 3 * stride] / 255;
      if (
        i &&
        j &&
        height &&
        pos[(k - 1) * 5 + 1] > -0.51 &&
        pos[(k - cols) * 5 + 1] > -0.51 &&
        pos[(k - cols - 1) * 5 + 1] > -0.51
      ) {
        tris[size++] = k - cols - 1;
        tris[size++] = k - cols;
        tris[size++] = k;
        tris[size++] = k - cols - 1;
        tris[size++] = k;
        tris[size++] = k - 1;
      }
    }
  }
  return { pos, tris: tris.subarray(0, size), meta };
}
export async function fetchSite(id, signal) {
  if (!Object.hasOwn(optics, id)) throw Error('未知地点');
  const r = await fetch('/assets/scenery/' + id + '.mesh', { signal });
  if (!r.ok) throw Error('未能载入地形');
  const data = r.body.pipeThrough(new DecompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(data).arrayBuffer());
  if (signal.aborted) throw new DOMException('interrupted', 'AbortError');
  return unpack(bytes, id);
}

export function landscapeRenderer(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: false,
    depth: true,
    antialias: false,
    powerPreference: 'low-power',
  });
  if (!gl) throw Error('未启用 WebGL 2');
  const free = [];
  function resource(obj, remove) {
    if (!obj) throw Error('无法分配图形资源');
    free.push(() => gl[remove](obj));
    return obj;
  }
  function program(vs, fs) {
    const program = resource(gl.createProgram(), 'deleteProgram');
    for (const [stage, source] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const shader = gl.createShader(stage);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    const u = {};
    for (const key of [
      'extent',
      'screenY',
      'eye',
      'rotation',
      'shore',
      'reflection',
      'region',
      'night',
      'noiseField',
      'clock',
      'land',
      'mirror',
    ])
      u[key] = gl.getUniformLocation(program, key);
    return { program, u };
  }
  const a = program(vertex, mountain);
  const b = program(quad, atmosphere);
  const trees = program(canopyVertex, canopyFragment);
  let treeCount = 0;
  const saplings = resource(gl.createVertexArray(), 'deleteVertexArray');
  const plants = resource(gl.createBuffer(), 'deleteBuffer');
  gl.bindVertexArray(saplings);
  gl.bindBuffer(gl.ARRAY_BUFFER, plants);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  const geom = resource(gl.createVertexArray(), 'deleteVertexArray');
  const vertices = resource(gl.createBuffer(), 'deleteBuffer');
  const indices = resource(gl.createBuffer(), 'deleteBuffer');
  gl.bindVertexArray(geom);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.bindVertexArray(null);
  function texture(unit, tile) {
    const tex = resource(gl.createTexture(), 'deleteTexture');
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, k, tile ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    return tex;
  }
  texture(0, true);
  const rand = new Uint8Array(256 ** 2);
  let seed = 88208;
  for (let i = 0; i < rand.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    rand[i] = seed >>> 24;
  }
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 256, 256, 0, gl.RED, gl.UNSIGNED_BYTE, rand);
  const maps = [texture(1, false), texture(2, false)];
  const fbo = resource(gl.createFramebuffer(), 'deleteFramebuffer');
  const depth = resource(gl.createRenderbuffer(), 'deleteRenderbuffer');
  let w = 0,
    h = 0,
    spec = null,
    n = 0,
    lastKey = '';
  function resize(width, height) {
    if (w === width && h === height) return;
    w = canvas.width = width;
    h = canvas.height = height;
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    for (let i = 0; i < 2; i++) {
      gl.activeTexture(gl.TEXTURE1 + i);
      gl.bindTexture(gl.TEXTURE_2D, maps[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    lastKey = '';
  }
  function setSite(site) {
    spec = optics[site.meta.id];
    n = site.tris.length;
    const data = scatterTrees(site.pos, site.tris, site.meta.id);
    treeCount = data.length / 5;
    gl.bindBuffer(gl.ARRAY_BUFFER, plants);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.bindVertexArray(geom);
    gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
    gl.bufferData(gl.ARRAY_BUFFER, site.pos, gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, site.tris, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    lastKey = '';
  }
  function draw(t, camera, night) {
    if (!spec || !w || !h || gl.isContextLost()) return;
    const aspect = w / h;
    const portrait = camera.portrait && aspect < 0.87;
    const half = min(spec.half, max(portrait ? 0.307 : 0.405, aspect * 0.258)) / camera.zoom;
    const tanV = max(0.139, half / aspect);
    const limit = max(0.015, atan(1.29) - atan(half));
    const angle = clamp(spec.heading - atan(half * 0.35) + camera.yaw * rad, -limit, limit);
    const pitch = portrait ? 0.115 - 0.48 * tanV : spec.pitch + camera.pitch * rad;
    const px = camera.x * 0.058;
    const key = [half, angle, pitch, px, night].join('/');
    function bind(program) {
      gl.useProgram(program.program);
      const u = program.u;
      gl.uniform2f(u.extent, half, tanV);
      gl.uniform3f(u.eye, px, spec.eye, 0);
      gl.uniform4f(u.rotation, sin(angle), cos(angle), sin(pitch), cos(pitch));
      gl.uniform1i(u.region, spec.region);
      gl.uniform1f(u.shore, spec.water);
      gl.uniform1i(u.noiseField, 0);
      gl.uniform1f(u.night, night ? 1 : 0);
    }
    // Keep depth-tested landscape and reflection passes while the camera rests.
    const passes = key === lastKey ? 0 : spec.water >= 0 ? 2 : 1;
    if (passes) {
      bind(a);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.enable(gl.DEPTH_TEST);
      gl.bindVertexArray(geom);
      for (let i = 0; i < passes; i++) {
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, maps[i], 0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE)
          throw Error('此设备无法绘制反射层');
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        bind(a);
        gl.bindVertexArray(geom);
        gl.uniform1f(a.u.reflection, i === 0 ? 1 : -1);
        gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0);
        bind(trees);
        gl.bindVertexArray(saplings);
        gl.uniform1f(trees.u.reflection, i === 0 ? 1 : -1);
        gl.uniform1f(trees.u.screenY, h);
        gl.drawArrays(gl.POINTS, 0, treeCount);
      }
      gl.bindVertexArray(null);
      gl.disable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      lastKey = key;
    }
    bind(b);
    gl.uniform1i(b.u.land, 1);
    gl.uniform1i(b.u.mirror, 2);
    gl.uniform1f(b.u.clock, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return passes;
  }
  function dispose() {
    for (const release of free.reverse()) release();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return { draw, setSite, resize, dispose };
}

export function cropView(cam) {
  cam.zoom = clamp(cam.zoom, 0.9, 1.9);
  cam.yaw = clamp(cam.yaw, -6, 6);
  cam.pitch = clamp(cam.pitch, -7, 8);
  cam.x = clamp(cam.x, -1, 1);
  return cam;
}

// Browsers with OffscreenCanvas can keep the expensive terrain passes away from
// the reading UI. A bounded queue prevents input lag during sustained dragging.
export function terrainSurface(canvas, done, fallback) {
  if (canvas.transferControlToOffscreen && canRenderOffscreen()) {
    const worker = new Worker(new URL('./terrain-worker.js', import.meta.url), { type: 'module' });
    let busy = false,
      next = null,
      width = 0,
      height = 0,
      stopped = false;
    function dispose() {
      stopped = true;
      next = null;
      worker.terminate();
    }
    function send(message) {
      if (stopped) return;
      if (busy) {
        next = message;
        return;
      }
      busy = true;
      worker.postMessage(message);
    }
    function failed() {
      if (stopped) return;
      dispose();
      fallback();
    }
    worker.onerror = failed;
    worker.onmessage = ({ data }) => {
      if (stopped) return;
      if (data.type === 'fallback') {
        failed();
        return;
      }
      busy = false;
      if (data.type === 'rendered') done(data.site);
      if (next) {
        const pending = next;
        next = null;
        send(pending);
      }
    };
    try {
      const offscreen = canvas.transferControlToOffscreen();
      worker.postMessage({ type: 'init', canvas: offscreen }, [offscreen]);
    } catch (error) {
      dispose();
      throw error;
    }
    return {
      resize(w, h) {
        width = w;
        height = h;
      },
      setSite(site) {
        next = null;
        worker.postMessage({ type: 'site', site }, [site.pos.buffer, site.tris.buffer]);
      },
      draw(time, view, night) {
        send({ type: 'paint', time, view, night, width, height });
      },
      dispose,
    };
  }
  const renderer = landscapeRenderer(canvas);
  let name = '';
  return {
    ...renderer,
    setSite(site) {
      name = site.meta.id;
      renderer.setSite(site);
    },
    draw(time, view, night) {
      renderer.draw(time, view, night);
      done(name);
    },
  };
}
