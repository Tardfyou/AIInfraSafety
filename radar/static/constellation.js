// A procedurally modelled sphere and a folded torus. Both use the same parameter
// domain as the data pins. One continuous transform moves them between views.
import { clamp, mix } from './motion.js';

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

const VERTEX = `
attribute vec3 sphere;
attribute vec3 torus;
attribute vec4 light;
uniform mat3 view;
uniform vec2 span;
uniform vec2 center;
uniform float phase;
uniform float scale;
uniform float time;
varying vec3 color;
varying float energy;
void main() {
  vec3 v=mix(sphere,torus,phase)*view;
  float depth=1.0/(1.0-.085*v.z);
  gl_Position=vec4(center+v.xy*span*depth,0.,1.);
  float front=smoothstep(-.2,.5,v.z);
  float flare=.88+.12*sin(2.4*time+v.y*6.+light.a*5.);
  float side=light.x;
  vec3 ice=mix(vec3(.04,.40,.78),vec3(.27,.995,.90),light.y*1.3);
  vec3 amber=mix(vec3(.88,.13,.05),vec3(1.,.60,.24),light.y);
  float shine=smoothstep(.64,.91,light.y);
  color=mix(mix(ice,amber,side),vec3(1.),.36*shine);
  energy=light.y*flare*(.17+front*.86+phase*(.36-.25*front));
  gl_PointSize=max(1.15,scale*(light.z+.21*shine)*depth);
}`;

const FRAGMENT = `
precision mediump float;
varying vec3 color;
varying float energy;
void main(){
  vec2 p=gl_PointCoord*2.-1.;
  float a=(1.-smoothstep(.12,1.,dot(p,p)))*energy;
  gl_FragColor=vec4(color*a,a*.67);
}`;

const QUAD = `
attribute vec2 pos;
varying vec2 coord;
uniform vec2 span;
uniform vec2 center;
void main(){
  coord=pos*1.56;
  gl_Position=vec4(center+coord*span,0.,1.);
}`;
const HALO = `
precision mediump float;
varying vec2 coord;
uniform float phase;
void main(){
  float r=length(coord);
  float z=sqrt(max(0.,1.-r*r));
  float fresnel=pow(1.-z,2.);
  vec3 tint=mix(vec3(1.,.30,.092),vec3(.06,.68,.99),smoothstep(-.74,.2,coord.y-.57*coord.x));
  vec3 light=mix(tint,vec3(.14,.96,.87),smoothstep(.17,.95,coord.y));
  float shell=1.-smoothstep(.994,1.009,r);
  float glow=(exp(-abs(r-1.)*11.)*.135+exp(-abs(r-1.)*2.)*.045)*(1.-smoothstep(1.06,1.16,r));
  float edge=exp(-abs(r-1.003)*148.)*.31;
  vec3 base=vec3(.018,.066,.115)+.052*light+.11*vec3(.04,.46,.58)*max(0.,-coord.x);
  vec3 color=base*shell+light*(fresnel*shell*.29+glow+edge);
  gl_FragColor=vec4(color*(1.-phase),(shell*.9+glow)*(1.-phase));
}`;

function gpu(gl) {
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
    for (const name of ['phase', 'view', 'time', 'span', 'center', 'scale'])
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
      gl.uniform2f(params.span, (state.radius * 2) / state.width, (state.radius * 2) / state.height);
      gl.uniform2f(params.center, (2 * state.cx) / state.width - 1, 1 - (2 * state.cy) / state.height);
      if (params.view) gl.uniformMatrix3fv(params.view, false, state.matrix);
      if (params.scale) gl.uniform1f(params.scale, state.pixel * clamp(state.radius / 139, 0.72, 1.58));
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
  const haze = geometry(QUAD, HALO, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), [['pos', 2]]);
  return {
    draw(state) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.disable(gl.BLEND);
      if (state.bend < 0.999) haze(state, gl.TRIANGLE_STRIP);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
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
    if (data[i + 7] < 0.25 && data[i + 9] < 0.52) continue;
    buckets[Math.round(data[i + 6] * 3)].push([data.subarray(i, i + 6), data[i + 7], data[i + 8]]);
  }
  return (state) => {
    const { width, height, cx, cy, radius: r, bend, pixel } = state;
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (bend < 1) {
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 1.4);
      for (const [k, col] of [
        [0, '#10293a'],
        [0.5, '#0e3546'],
        [0.68, '#1d5c70'],
        [0.714, '#60d9d9'],
        [0.72, '#349eae55'],
        [1, '#2279bd00'],
      ])
        glow.addColorStop(k, col);
      ctx.globalAlpha = (1 - bend) * 0.86;
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.globalCompositeOperation = 'lighter';
    buckets.forEach((bucket, i) => {
      ctx.fillStyle = ['#49f0eb', '#81decc', '#ff9860', '#fa582b'][i];
      for (const [v, amp, size] of bucket) {
        const [x, y, z] = project(v, state);
        const s = size * clamp(r / 145, 0.68, 1.5);
        ctx.globalAlpha = amp * clamp(0.18 + z * 0.72, 0.085, 0.68);
        ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
      }
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}

export function planet(canvas, requestRedraw) {
  // The overlay (real articles) is deliberately independent of the GL context.
  let renderer = null,
    gl = null,
    fallback = null;
  const layer = document.createElement('canvas');
  layer.className = 'planet-surface';
  layer.setAttribute('aria-hidden', 'true');
  canvas.before(layer);
  function start() {
    try {
      gl = layer.getContext('webgl', {
        antialias: false,
        depth: false,
        stencil: false,
        powerPreference: 'low-power',
        alpha: true,
      });
      if (gl) renderer = gpu(gl);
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
  start();
  return {
    draw(state, ctx) {
      if (renderer) {
        if (layer.width !== canvas.width || layer.height !== canvas.height) {
          layer.width = canvas.width;
          layer.height = canvas.height;
        }
        renderer.draw(state);
      } else {
        fallback ||= software(ctx);
        fallback(state);
      }
    },
    dispose() {
      layer.removeEventListener('webglcontextlost', lost);
      layer.removeEventListener('webglcontextrestored', restored);
      renderer?.dispose();
      gl?.getExtension('WEBGL_lose_context')?.loseContext();
      layer.remove();
    },
  };
}
