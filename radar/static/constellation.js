// A procedurally modelled sphere and a folded torus. Both use the same parameter
// domain as the data pins. One continuous transform moves them between views.
import { clamp, mix, hasPageWebGL2 } from './motion.js';

export const TAU = 2 * Math.PI;
const { cos, sin } = Math;
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}

export function surface(a, v, lift = 0) {
  const w = Math.cos(v);
  const h = Math.sin(v);
  const s = cos(a),
    t = sin(a);
  const radius = 1 + lift;
  const b = 2 * v + 0.54 * sin(a);
  const r = 0.83 + 0.204 * cos(b) + lift;
  return [
    radius * s * w,
    radius * h,
    radius * t * w,
    r * s * 1.18,
    0.27 * sin(2 * a + 0.8) + 0.195 * sin(b) + 0.14 * r * t,
    r * t - 0.1 * cos(2 * a + 0.8),
  ];
}

export function camera(yaw, pitch, axis = -0.16) {
  const c = cos(yaw),
    s = sin(yaw),
    u = cos(pitch),
    v = sin(pitch),
    p = cos(axis),
    q = sin(axis);
  return new Float32Array([
    p * c - q * v * s,
    -q * u,
    p * s + q * v * c,
    q * c + p * v * s,
    p * u,
    q * s - p * v * c,
    -u * s,
    v,
    u * c,
  ]);
}

export function project(vertex, state) {
  const { matrix: m, radius, cx, cy, bend } = state;
  const x = mix(vertex[0], vertex[3], bend),
    y = mix(vertex[1], vertex[4], bend),
    z = mix(vertex[2], vertex[5], bend);
  const depth = m[6] * x + m[7] * y + m[8] * z;
  const k = radius / (1 - 0.085 * depth);
  return [cx + k * (m[0] * x + m[1] * y + m[2] * z), cy - k * (m[3] * x + m[4] * y + m[5] * z), depth];
}

let particles;
function landscape() {
  if (particles) return particles;
  const rand = random(45);
  const vertices = [];
  // Build the point mesh once. Ridge lines are topography, not extra articles.
  const rows = 107;
  for (let j = 0; j <= rows; j++) {
    const v = Math.PI * (j / rows - 0.5);
    const n = Math.max(1, Math.round(cos(v) * 248));
    for (let i = 0; i < n; i++) {
      const a = (TAU * (i + 0.5 * (j % 2))) / n;
      const w = cos(v);
      const f = a + v * 0.57;
      const h = sin(2 * f + v * 3) * 0.7 + sin(5 * f - v * 2 - 0.6) * 0.28 + cos(3 * a - v * 9) * 0.18;
      const wave =
        0.7 * sin(3 * a + v * 8 + sin(2.9 * a) * 2.4) +
        0.57 * cos(5 * a - v * 5 + sin(2 * a) * 0.8) +
        0.36 * sin(a * 8 + v * 15);
      const accent = clamp(0.46 + (-v + 0.38 * h - 0.23) * 2.5);
      const ridge = Math.pow(0.5 + 0.5 * cos(4 * wave + h * 6), 2.7);
      const energy = 0.145 + 0.39 * ridge + 0.245 * clamp(wave + 0.5) + 0.12 * rand();
      const lift = w * (wave * 0.021 + ridge * 0.017 - 0.014);
      const pos = surface(a + 0.008 * sin(v * 9 + 3 * a), v + w * (h * 0.11 + 0.028 * wave), lift);
      vertices.push(...pos, accent, energy, 0.75 + rand() * 0.57 + ridge * 0.67, rand());
    }
  }
  particles = new Float32Array(vertices);
  return particles;
}

// Draw a refracting surface beneath the points. Adjacent strips share vertices,
// and the same two surfaces as the markers, including intermediate shapes.
let shellVertices;
function shell() {
  if (shellVertices) return shellVertices;
  const cols = 128,
    rows = 72,
    points = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i <= cols; i++) {
      // Return precisely to longitude zero at each seam. The two extra triangles
      // collapse to a line, keeping the front-face winding consistent.
      const longitude = ((i % cols) * TAU) / cols;
      for (let t = 0; t < 2; t++) points.push(...surface(longitude, Math.PI * ((j + t) / rows - 0.5)));
    }
  }
  shellVertices = new Float32Array(points);
  return shellVertices;
}

const projection = `
attribute vec3 sphere;
attribute vec3 torus;
uniform mat3 view;
uniform vec2 span;
uniform vec2 center;
uniform float phase;
uniform float night;
uniform float time;
vec4 position(vec3 p){
  float inv=1.-.085*p.z;
  return vec4(center*inv+p.xy*span,-p.z*.5,inv);
}`;

const VERTEX =
  projection +
  `
attribute vec4 light;
uniform float scale;
varying vec3 color;
varying float energy;
void main() {
  vec3 v=mix(sphere,torus,phase)*view;
  gl_Position=position(v);
  float front=smoothstep(-.24,.72,v.z);
  float flare=.89+.11*sin(.76*time+v.y*5.+light.a*6.);
  vec3 sea=mix(vec3(.08,.28,.7),vec3(.62,.87,1.),night);
  vec3 sun=mix(vec3(.84,.42,.17),vec3(1.,.77,.52),night);
  color=mix(sea,sun,light.x);
  energy=(.04+.43*front)*light.y*flare;
  gl_PointSize=max(1.12,scale*light.z/(1.-.085*v.z));
}`;

const FRAGMENT = `
precision mediump float;
varying vec3 color;
varying float energy;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float a=(1.-smoothstep(.08,1.,dot(p,p)))*energy;
  gl_FragColor=vec4(color*a,a);
}`;

const WATER_VERTEX =
  projection +
  `
varying vec3 eye;
varying vec3 local;
void main(){
  local=mix(sphere,torus,phase);
  eye=local*view;
  gl_Position=position(eye);
}`;

const WATER_FRAGMENT = `
#extension GL_OES_standard_derivatives : enable
precision highp float;
varying vec3 eye;
varying vec3 local;
uniform float night;
uniform float time;
uniform float phase;
uniform vec3 wave;

float veil(float d,float width) {
  return exp(-abs(d)/width);
}

void main(){
  vec3 direction=normalize(vec3(0.,0.,11.7647)-eye);
  vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
  n*=sign(dot(n,direction));
  n=normalize(mix(normalize(eye),n,smoothstep(.02,.6,phase)));
  float f=clamp(dot(n,direction),0.,1.);
  float grazing=1.-f;
  float rim=pow(grazing,2.35);
  float t=.185*time;
  vec3 reflected=reflect(-direction,n);
  // Continuous bands of refracted light follow the curvature, like folded silk.
  vec3 q=mix(eye,local,.32)+n*.32;
  float ripple=0.;
  if(wave.z<1.){
    float d=distance(eye.xy/(1.-.085*eye.z),wave.xy)-.8*(1.-pow(1.-wave.z,2.));
    ripple=sin(62.*d)*veil(d,.083)*(1.-wave.z);
    q.xy+=n.xy*.12*ripple;
  }
  float u=q.x+.16*q.z;
  float v=q.y-.22*q.x+.10*sin(1.4*u-t*.54);
  float drift=v + .235*sin(2.7*u-.6*v+t) + .14*cos(.9*u+2.3*q.z-t*.75);
  float fold=drift+.11*cos(2.8*u+3.4*v+t*.78);
  float shore=drift+.235*cos(3.85*u-1.1*v-t*.82)-.27;
  float silk=sin(fold*15.+.65*sin(u*4.7)+t*.44);
  float soft=.5+.5*cos(fold*3.45+t*.55);
  float light=clamp(.58+.44*dot(n,vec3(-.46,.78,.44)),0.,1.);
  vec3 deep=mix(vec3(.22,.50,.915),vec3(.08,.12,.37),night);
  vec3 pale=mix(vec3(.864,.943,1.),vec3(.112,.38,.70),night);
  vec3 water=mix(deep,pale,.55*soft+.45*light);
  vec3 blue=mix(vec3(.51,.52,.94),vec3(.36,.24,.69),night);
  vec3 cyan=mix(vec3(.36,.752,.975),vec3(.1,.502,.89),night);
  vec3 pink=mix(vec3(1.,.758,.795),vec3(.69,.4,.61),night);
  vec3 chalk=mix(vec3(.995,1.,1.),vec3(.62,.81,.991),night);
  water=mix(water,blue, .62*smoothstep(.1,.94,eye.x-eye.y*.24+.17*silk));
  water=mix(water,cyan,.62*veil(shore+.32,.29));
  water=mix(water,pink,.78*smoothstep(.32,1.28,-v-.28*u+.12*sin(u*4.+t)));
  water=mix(water,chalk, .37*veil(fold-.22,.23)+.40*veil(shore,.15));
  float gleam=pow(max(0.,sin(fold*60.+sin(fold*11.))),8.)*.17*veil(fold-.05,.48);
  gleam+=(veil(fold+.27,.014)+veil(shore,.01)+veil(shore-.062,.006))*.32;
  water=mix(water,chalk,gleam);
  water=mix(water,deep, .38*grazing);
  // Reflected skylight, a warm underside and a narrow, clear edge.
  float sky=dot(reflected,normalize(vec3(-.49,.788,.20)));
  float glint=pow(max(sky,0.),8.)*.45+pow(max(sky,0.),62.)*.63;
  float arc=smoothstep(.1,.85,n.y)*veil(f-.55,.068);
  float below=pow(max(dot(reflected,normalize(vec3(.6,-.7,-.34))),0.),8.);
  water=mix(water,pink,below*.55);
  float edge=veil(f-.19,.06)*.41 + rim*.65;
  water=mix(water,vec3(1.),clamp(glint+arc*.64+edge,0.,1.)*(1.-night*.37));
  water+=.14*ripple;
  float a=.885+.11*grazing;
  gl_FragColor=vec4(water*a,a);
}`;

export function globeSurface(gl) {
  if (!gl.getExtension('OES_standard_derivatives')) throw Error('此设备使用二维投影');
  const buffers = [],
    programs = [];
  function program(vertex, frag) {
    const p = gl.createProgram();
    programs.push(p);
    for (const [stage, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, frag],
    ]) {
      const s = gl.createShader(stage);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      const ready = gl.getShaderParameter(s, gl.COMPILE_STATUS);
      if (ready) gl.attachShader(p, s);
      gl.deleteShader(s);
      if (!ready) throw Error('无法编译星图着色器');
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error('无法加载星图程序');
    const params = {};
    for (const name of ['phase', 'view', 'time', 'night', 'wave', 'span', 'center', 'scale'])
      params[name] = gl.getUniformLocation(p, name);
    return { p, params };
  }
  function geometry(vs, fs, data, attributes) {
    const { p, params } = program(vs, fs);
    const buffer = gl.createBuffer();
    buffers.push(buffer);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const stride = attributes.reduce((s, [, n]) => s + n, 0);
    const bindings = attributes.map(([name, size]) => [gl.getAttribLocation(p, name), size]);
    return (state, type) => {
      gl.useProgram(p);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      let offset = 0;
      for (const [loc, count] of bindings) {
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, count, gl.FLOAT, false, stride * 4, offset * 4);
        offset += count;
      }
      gl.uniform1f(params.phase, state.bend);
      gl.uniform1f(params.night, Number(state.dark));
      if (params.wave) gl.uniform3fv(params.wave, state.wave);
      gl.uniform2f(params.span, (state.radius * 2) / state.width, (state.radius * 2) / state.height);
      gl.uniform2f(params.center, (2 * state.cx) / state.width - 1, 1 - (2 * state.cy) / state.height);
      if (params.view) gl.uniformMatrix3fv(params.view, false, state.matrix);
      if (params.scale)
        gl.uniform1f(
          params.scale,
          (gl.drawingBufferWidth / state.width) * clamp(state.radius / 139, 0.72, 1.58),
        );
      if (params.time) gl.uniform1f(params.time, state.clock);
      gl.drawArrays(type, 0, data.length / stride);
      for (const [loc] of bindings) gl.disableVertexAttribArray(loc);
    };
  }
  const cloud = geometry(VERTEX, FRAGMENT, landscape(), [
    ['sphere', 3],
    ['torus', 3],
    ['light', 4],
  ]);
  const glass = geometry(WATER_VERTEX, WATER_FRAGMENT, shell(), [
    ['sphere', 3],
    ['torus', 3],
  ]);
  return {
    draw(state) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      if (state.bend === 0 || state.bend === 1) gl.enable(gl.CULL_FACE);
      glass(state, gl.TRIANGLE_STRIP);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      cloud(state, gl.POINTS);
    },
    dispose() {
      for (const b of buffers) gl.deleteBuffer(b);
      for (const p of programs) gl.deleteProgram(p);
    },
  };
}

// Same camera, geometry and hit targets without the GPU. Grouping by hue keeps
// state changes inexpensive on software canvas implementations.
function software(ctx) {
  const data = landscape();
  const buckets = [[], [], [], []];
  for (let i = 0; i < data.length; i += 10) {
    if (data[i + 7] < 0.42 && data[i + 9] < 0.79) continue;
    buckets[Math.round(data[i + 6] * 3)].push([data.subarray(i, i + 6), data[i + 7], data[i + 8]]);
  }
  const ring = Array.from({ length: 152 }, (_, i) => {
    const a = (i * TAU) / 152;
    return [
      0,
      0,
      0,
      0.83 * cos(a) * 1.18,
      0.27 * sin(2 * a + 0.8) + 0.14 * 0.83 * sin(a),
      0.83 * sin(a) - 0.1 * cos(2 * a + 0.8),
    ];
  });
  return (state) => {
    const { width, height, cx, cy, radius: r, bend, dark, clock } = state;
    ctx.save();
    if (bend < 1) {
      const paint = ctx.createLinearGradient(cx - r * 0.54, cy - r, cx + r * 0.38, cy + r);
      const colors = dark
        ? ['#576bb6', '#233772', '#184463', '#976454']
        : ['#adc7ef', '#e4edfe', '#6a93d7', '#ffdfdf'];
      colors.forEach((c, i) => paint.addColorStop(i / 3, c));
      ctx.save();
      ctx.globalAlpha = 1 - bend;
      ctx.beginPath();
      ctx.arc(cx, cy, r * (1 - 0.23 * bend), 0, TAU);
      ctx.clip();
      ctx.fillStyle = paint;
      ctx.fillRect(0, 0, width, height);
      for (let i = 0; i < 16; i++) {
        const p = i / 15;
        const y = cy + (p - 0.57) * r;
        const d = r * (0.34 + 0.55 * sin(clock * 0.21 + p * 3.5));
        ctx.beginPath();
        ctx.moveTo(cx - r, y + d * 0.42);
        ctx.bezierCurveTo(cx - 0.47 * r, y - d, cx + 0.44 * r, y + d * 1.6, cx + r, y - d * 0.83);
        ctx.strokeStyle = i < 8 ? '#ffffff50' : '#106bbf45';
        ctx.lineWidth = i % 4 ? 0.85 : r * 0.043;
        ctx.stroke();
      }
      const light = ctx.createRadialGradient(cx - r * 0.36, cy - r * 0.52, 0, cx, cy, r);
      for (const [k, col] of [
        [0, '#ffffffdb'],
        [0.29, '#ffffff3f'],
        [0.5, '#f2fbfa00'],
        [0.89, '#0e777323'],
        [0.985, '#ffffffb3'],
        [1, '#4880b844'],
      ])
        light.addColorStop(k, col);
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }
    if (bend > 0.001) {
      // Overlapping cross sections of the projected loop, back to front.
      const curve = { ...state, bend: 1, radius: r * (0.78 + 0.22 * bend) };
      const pieces = ring.map((v) => project(v, curve)).sort((a, b) => a[2] - b[2]);
      for (const [x, y, z] of pieces) {
        const a = (0.217 + bend * 0.012) * r * (1 + 0.077 * z);
        const g = ctx.createLinearGradient(x - 0.3 * a, y - a, x + 0.3 * a, y + a);
        const colors = dark
          ? ['#83b4fa', '#294989', '#14404f', '#ebaf83']
          : ['#6ca5e6', '#e9fcf7', '#8897e4', '#e9bd9c'];
        colors.forEach((c, i) => g.addColorStop(i / 3, c));
        ctx.globalAlpha = 0.9 * bend * bend;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, a, 0, TAU);
        ctx.fill();
      }
    }
    buckets.forEach((bucket, i) => {
      ctx.fillStyle = (
        dark ? ['#6dbdff', '#95d7ff', '#ffcd9a', '#ffb797'] : ['#2259a7', '#379bea', '#d88246', '#cb603a']
      )[i];
      for (const [v, amp, size] of bucket) {
        const [x, y, z] = project(v, state);
        const d = size * clamp(r / 172, 0.62, 1.28);
        ctx.globalAlpha = amp * clamp(0.11 + z * 0.37, 0.05, 0.53);
        ctx.fillRect(x - d * 0.5, y - d * 0.5, d, d);
      }
    });
    ctx.restore();
  };
}

export function planet(canvas, requestRedraw) {
  // The overlay (real articles) is deliberately independent of the GL context.
  let renderer = null,
    gl = null,
    fallback = null;
  const layer = document.createElement('canvas');
  let worker = null,
    ready = false,
    painting = false,
    newest = null;
  // Long frames may be caused by a software WebGL implementation. Measure only
  // moving frames, then scale the decorative pass. The pin canvas, layout and
  // picking coordinates never change. A new viewport gets a new measurement.
  let targetWidth = 0,
    targetHeight = 0,
    quality = 1,
    previousClock = 0,
    cost = 0,
    count = 0;
  function fit(state) {
    if (targetWidth !== canvas.width || targetHeight !== canvas.height) {
      targetWidth = canvas.width;
      targetHeight = canvas.height;
      quality = Math.min(1, Math.sqrt(1540000 / (targetWidth * targetHeight)));
      previousClock = state.clock;
      cost = count = 0;
    }
    const span = state.clock - previousClock;
    previousClock = state.clock;
    if (state.adaptive && span > 0 && span <= 0.085) {
      cost += span;
      if (++count === 18) {
        const minScale = Math.min(
          1,
          Math.max(0.66 / state.pixel, Math.sqrt(218000 / (targetWidth * targetHeight))),
        );
        if (cost / count > 0.043 && quality > minScale) quality = Math.max(minScale, quality * 0.81);
        cost = count = 0;
      }
    }
    const w = Math.round(targetWidth * quality),
      h = Math.round(targetHeight * quality);
    if (worker) return { w, h };
    if (layer.width !== w || layer.height !== h) {
      layer.width = w;
      layer.height = h;
    }
  }
  layer.className = 'planet-surface';
  layer.setAttribute('aria-hidden', 'true');
  canvas.before(layer);
  function start() {
    try {
      gl = layer.getContext('webgl', {
        antialias: false,
        depth: true,
        stencil: false,
        powerPreference: 'low-power',
        alpha: true,
      });
      if (gl) renderer = globeSurface(gl);
    } catch {
      renderer = null;
    }
    canvas.dataset.renderer = renderer ? 'webgl' : 'canvas';
    layer.hidden = !renderer;
  }
  function lost(event) {
    event.preventDefault();
    renderer = null;
    layer.hidden = true;
    canvas.dataset.renderer = 'canvas';
    requestRedraw();
  }
  function restored() {
    start();
    requestRedraw();
  }
  layer.addEventListener('webglcontextlost', lost);
  layer.addEventListener('webglcontextrestored', restored);
  function stopWorker() {
    worker?.terminate();
    worker = null;
    newest = null;
    layer.hidden = true;
    canvas.dataset.renderer = 'canvas';
  }
  function post(frame) {
    if (painting) {
      newest = frame;
      return;
    }
    painting = true;
    worker.postMessage(frame);
  }
  function startWorker() {
    if (!window.Worker || !window.OffscreenCanvas || !layer.transferControlToOffscreen || !hasPageWebGL2())
      return false;
    try {
      worker = new Worker(new URL('./sky-worker.js', import.meta.url), { type: 'module' });
      const offscreen = layer.transferControlToOffscreen();
      layer.hidden = true;
      canvas.dataset.renderer = 'canvas';
      worker.onmessage = ({ data }) => {
        if (!worker) return;
        if (data === 'fallback') {
          stopWorker();
          requestRedraw();
          return;
        }
        painting = false;
        if (newest) {
          const next = newest;
          newest = null;
          post(next);
        }
        if (!ready) {
          ready = true;
          layer.hidden = false;
          canvas.dataset.renderer = 'webgl';
          requestRedraw();
        }
      };
      worker.onerror = () => {
        if (worker) {
          stopWorker();
          requestRedraw();
        }
      };
      worker.postMessage({ canvas: offscreen }, [offscreen]);
      return true;
    } catch {
      stopWorker();
      return true;
    }
  }
  if (!startWorker()) start();
  return {
    draw(state, ctx) {
      if (worker) {
        post({ ...fit(state), state: { ...state } });
        if (ready) return;
      }
      if (renderer) {
        fit(state);
        renderer.draw(state);
      } else {
        fallback ||= software(ctx);
        fallback(state);
      }
    },
    dispose() {
      if (worker) stopWorker();
      layer.removeEventListener('webglcontextlost', lost);
      layer.removeEventListener('webglcontextrestored', restored);
      renderer?.dispose();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      layer.remove();
    },
  };
}
