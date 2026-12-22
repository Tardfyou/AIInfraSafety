import { studio, range, tau } from './studio.js';
import { clamp, rich, mix } from './motion.js';

const { cos, sin } = Math;
const forms = {
  silicon: 'systems confidential private-inference verification offload capabilities structured',
  grid: 'cloud parallel cluster kv ingestion artifacts sandbox planning control assurance',
  loop: 'decode adapters compression watermark safe-rl offline reward-audit preferences teams',
  flow: 'moe communication coordination federated lineage attribution agency tooluse multiagent process grounding reliance',
  stack: 'retrieval vector-store release erasure memory delegation runtime',
  lattice: 'isolation dp evidence privacy human oversight evaluation judges clarification ood sanitization',
  shield: 'certification resilience operations refusal injection',
  tile: 'on-device subgroups contamination explanations web mobile visual multilingual embodied annotation compiler',
  processor: 'accelerators numerics rl-systems coding',
  bolt: 'energy horizon service-metrics',
};
const type = new Map();
for (const [k, s] of Object.entries(forms)) for (const slug of s.split(' ')) type.set(slug, k);
const cobalt = ['#daf2ff', '#83d3ff', '#459ffb', '#1663d6', '#143994', '#162750'];
const orange = ['#fff5dc', '#ffd089', '#ff9658', '#f35b2e', '#bb411b', '#682b28'];

function solids(p) {
  return {
    top: [p[0], p[1], p[2]],
    side: [p[3], p[2], p[3], p[4], p[3], p[2], p[3]],
    stroke: p[0],
    edge: p[0],
    base: p[4],
    bevel: 0.019,
  };
}
function tile(m, p, v) {
  const { plate, line, ring, fill } = m;
  plate(0, -0.57, 0, 1.14, 1.05, 0.19, 0.145, solids(p));
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.6,
      y = 0.25 + 0.35 * sin(i + 0.8) + 0.32 * sin(i * 1.62 + v) * 0.45 + 0.26 * v;
    const pos = [x, y, 0.12];
    line([[x, -0.44, 0.12], pos], p[4], 0.048);
    fill(ring(x, -0.53, 0.12, 0.231), p[4], p[0], 0.014);
    m.ball(pos, 0.24, [p[0], p[1], p[2], p[3], p[4]]);
  }
}
function silicon(m, p, v) {
  const { plate, line, rect } = m;
  const material = solids(p);
  const d = 0.53 + v * 0.2;
  for (let i = -1; i <= 1; i++) {
    const y = 0.055 + i * d;
    plate(0, y, 0, 1.1, 1.1, 0.16, 0.17, i === 0 ? { ...material, top: [p[1], p[2], p[3]] } : material);
    line(rect(0, y, 0.01, 0.93, 0.93, 0.096), p[0], 0.021, true);
  }
  plate(0, d + 0.14, 0, 0.48, 0.48, 0.11, 0.07, { ...material, top: [p[3], p[4], p[5]] });
  line(rect(0, d + 0.16, 0, 0.3, 0.3, 0.044), p[1], 0.054, true);
}
function grid(m, p, v) {
  const pile = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const x = i * 0.76,
        z = j * 0.76;
      const h = 0.65 + 0.75 * (i === j && i === 0 ? 1.6 : 0.5 + sin(i * 3.4 + j * 1.54 + 1 + v * 1.4) * 0.5);
      const d = m.project([x, 0, z])[2];
      pile.push({ x, z, h, d });
    }
  for (const { x, z, h } of pile.sort((a, b) => a.d - b.d)) {
    m.plate(x, h - 0.85, z, 0.339, 0.339, h, 0.05, {
      ...solids(p),
      top: h > 1.5 ? [p[2], p[3]] : [p[0], p[1], p[2]],
      base: null,
    });
  }
}
function loop(m, p, v) {
  const parts = [];
  function node(t, b) {
    const a = (tau * t) / 54;
    const lift = 0.31 + 0.54 * sin(a * 2 + v * 0.5);
    const r = 1.04 + 0.33 * cos(b);
    return [r * cos(a), lift + 0.34 * sin(b) - 0.18, r * sin(a)];
  }
  for (let j = 0; j < 54; j++) {
    for (let k = 0; k < 15; k++) {
      const a = (k * tau) / 15,
        b = ((k + 1) * tau) / 15;
      const face = [node(j, a), node(j, b), node(j + 1, b), node(j + 1, a)];
      const depth = m.project(face[0])[2];
      const lum = clamp(0.53 + 0.32 * sin(a) + 0.19 * cos(a + (j * tau) / 54 - 0.2));
      const color = p[Math.min(5, Math.round((1 - lum) * 4.7))];
      parts.push([face, depth, color, j % 3 === 0]);
    }
  }
  for (const [face, , color, cut] of parts.sort((a, b) => a[1] - b[1])) {
    m.fill(face, color, color, 0.014);
    if (cut) m.line(face.slice(0, 2), p[0] + 'ad', 0.018);
  }
}
function flow(m, p, v) {
  const nodes = [
    [-1, 0.83, -0.34],
    [0.75, 1, -0.3],
    [-1, -0.57, 0.58],
    [0.13, -0.61, -1.16],
    [1.1, -0.58, 0.85],
    [-0.25, 0.57, 1.12],
    [0.07, 0.11, 0.06],
  ];
  for (let i = 0; i < nodes.length - 1; i++) {
    nodes[i][1] += sin(i * 1.65 + v) * 0.24;
    m.line([nodes[i], nodes[6]], p[3], 0.055);
    m.line([nodes[i], nodes[(i + 1) % 6]], p[2], 0.034);
  }
  for (const i of [0, 1, 2, 3, 4, 5, 6].sort((a, b) => m.project(nodes[a])[2] - m.project(nodes[b])[2])) {
    m.ball(nodes[i], i === 6 ? 0.49 : 0.267, i === 6 ? p : [p[0], p[1], p[2], p[3]], p[4]);
  }
}
function stack(m, p, v) {
  for (let i = -1; i <= 1; i++) {
    const y = i * (0.66 + v * 0.165);
    m.plate(0, y, 0, 1.02, 1.02, 0.399, 1, solids(p));
    m.line(m.ring(0, y + 0.005, 0, 0.86), p[0], 0.034, true);
    if (i === 1) m.fill(m.ring(0, y + 0.008, 0, 0.35), p[3], p[1], 0.042);
  }
}
function lattice(m, p, v) {
  const lines = [];
  for (let j = 0; j < 14; j++) {
    const a = (j * tau) / 14;
    const band = range(32, (i) => {
      const b = (i * tau) / 32;
      return [1.15 * cos(a) * cos(b), 1.17 * sin(b) + v * 0.08 * sin(a * 2), 1.15 * sin(a) * cos(b)];
    });
    lines.push(band);
  }
  for (let j = -4; j <= 4; j++) {
    const r = Math.cos(j * 0.307) * 1.15;
    lines.push(m.ring(0, 1.17 * sin(j * 0.307), 0, r));
  }
  const fog = m.ring(0, 0, 0, 1.08);
  m.fill(fog, p[1] + '59');
  for (const l of lines) m.line(l, p[3] + 'a8', 0.017, true);
  m.ball([0, 0, 0], 0.495, p, p[0]);
  for (let j = 0; j < 6; j++) m.ball(lines[j * 2][j * 3 + 1], 0.114, p);
}
function shield(m, p) {
  const polygon = [
    [0, 1.4],
    [1.18, 0.94],
    [1.12, -0.16],
    [0.93, -0.66],
    [0.53, -1.04],
    [0, -1.37],
    [-0.53, -1.04],
    [-0.93, -0.66],
    [-1.12, -0.16],
    [-1.18, 0.94],
  ];
  const pt = (x, y, z) => [x * 0.86 + z * 0.48, y, -x * 0.48 + z * 0.86];
  const layer = (z, r) => polygon.map(([a, b]) => pt(a * r, b * r, z));
  m.fill(layer(-0.23, 1), p[4], p[5], 0.021);
  m.fill(layer(0.03, 1), m.gradient(pt(-1, 1, 0), pt(1, -1, 0), [p[1], p[2], p[3]]), p[3], 0.025);
  m.line(layer(0.05, 0.84), p[0], 0.039, true);
  m.line([pt(-0.484, 0.035, 0.08), pt(-0.125, -0.31, 0.08), pt(0.52, 0.43, 0.08)], '#ffffff', 0.17);
}
function processor(m, p, v) {
  const core = solids(p);
  const metal = { ...core, side: [p[2], p[3], p[4]] };
  m.plate(0, 0, 0, 1, 1, 0.33, 0.162, metal);
  const height = 0.21 + v * 0.18;
  m.plate(0, height, 0, 0.62, 0.62, height, 0.124, { ...metal, top: [p[2], p[4], p[5]] });
  for (let n = -2; n <= 2; n++) {
    const t = n * 0.358;
    m.plate(t, -0.105, 1.068, 0.067, 0.16, 0.086, 0.014, core);
    m.plate(1.068, -0.105, t, 0.16, 0.067, 0.086, 0.014, core);
    m.line(
      [
        [t, 0, -0.87],
        [t, 0, -0.68],
      ],
      p[0],
      0.076,
    );
    m.line(
      [
        [-0.87, 0, t],
        [-0.68, 0, t],
      ],
      p[0],
      0.076,
    );
  }
  m.line(m.rect(0, height + 0.05, 0, 0.347, 0.347, 0.04), p[1], 0.071, true);
}
function bolt(m, p, v) {
  m.plate(0, -0.73, 0, 1.02, 1.02, 0.18, 1, solids(p));
  const screen = (x, y, z) => [x * 0.82 + z * 0.48, y + 0.16 + v * 0.11, -0.48 * x + z * 0.82];
  const pts = [
    [0.32, 1.46],
    [-0.76, 0.024],
    [-0.14, 0.024],
    [-0.37, -1.04],
    [0.76, 0.44],
    [0.13, 0.44],
  ];
  for (let i = 0; i < 5; i++)
    m.fill(
      pts.map(([x, y]) => screen(x, y, i * 0.07 - 0.14)),
      i === 4 ? m.gradient([0, 1, 0], [0, -1, 0], ['#ffe284', '#ff852c']) : p[3],
      i === 4 ? '#ffeea4' : p[4],
      0.055,
    );
}
const drawings = { tile, silicon, grid, loop, flow, stack, lattice, shield, processor, bolt };

export function diagrams(root) {
  const models = Array.from(root.querySelectorAll('canvas[data-diagram]'));
  if (!models.length) return () => {};
  let frame = 0,
    prev = 0;
  const all = new Map(),
    pending = new Set();
  const listeners = new AbortController();
  function draw(item) {
    const { el, shape, ctx, paint, phase } = item;
    if (!ctx || el.offsetWidth === 0) return;
    const size = el.clientWidth;
    const res = Math.round(size * Math.min(2, Math.max(1.5, devicePixelRatio)));
    if (el.width !== res || el.height !== res) {
      el.width = res;
      el.height = res;
    }
    ctx.setTransform(res / size, 0, 0, res / size, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const yaw = 0.65 + item.seed * 0.19 + phase * 0.53;
    const pitch = shape === 'shield' ? 0.28 : 0.51 + sin(phase * 3) * 0.08;
    const model = studio(ctx, { w: size, h: size, yaw, pitch, size: 1.31, dy: 0.025, focal: 12 });
    model.softShadow([0, -1.01, 0], 1.57, 0.48, paint[5], 0.16);
    drawings[shape](model, paint, phase);
  }
  function tick(time) {
    frame = 0;
    const dt = Math.min(46, time - prev);
    prev = time;
    for (const m of pending) {
      if (!rich() || document.hidden || !m.visible) m.phase = m.target = 0;
      m.phase = mix(m.phase, m.target, 1 - Math.exp(-dt / 97));
      if (Math.abs(m.phase - m.target) < 0.006) {
        m.phase = m.target;
        pending.delete(m);
      }
      draw(m);
    }
    if (pending.size) frame = requestAnimationFrame(tick);
  }
  function queue(m, v) {
    if (!rich()) return;
    m.target = v;
    pending.add(m);
    if (!frame) frame = requestAnimationFrame(tick);
  }
  const visible = new IntersectionObserver(
    (rows) => {
      for (const { target, isIntersecting } of rows) {
        const m = all.get(target);
        m.visible = isIntersecting;
        if (isIntersecting) draw(m);
      }
    },
    { rootMargin: '180px' },
  );
  const resize = new ResizeObserver((rows) => {
    for (const { target } of rows) if (all.get(target).visible) draw(all.get(target));
  });
  for (const [i, el] of models.entries()) {
    const card = el.closest('a');
    const slug = el.dataset.diagram;
    const shape = type.get(slug) || Object.keys(drawings)[i % 8];
    const item = {
      el,
      shape,
      seed: ((13 * i) % 7) / 7,
      phase: 0,
      target: 0,
      visible: false,
      paint: card.closest('.agent') ? orange : cobalt,
      ctx: el.getContext('2d'),
    };
    all.set(el, item);
    visible.observe(el);
    resize.observe(el);
    for (const k of ['pointerenter', 'focus'])
      card.addEventListener(k, () => queue(item, 1), { signal: listeners.signal });
    for (const k of ['pointerleave', 'blur'])
      card.addEventListener(k, () => queue(item, 0), { signal: listeners.signal });
  }
  return () => {
    listeners.abort();
    visible.disconnect();
    resize.disconnect();
    cancelAnimationFrame(frame);
    pending.clear();
    all.clear();
  };
}
