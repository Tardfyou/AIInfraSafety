import { TAU, planet, project, surface, camera, random } from './constellation.js';
import { clamp, mix, rich } from './motion.js';

const { sin, cos, PI } = Math;
export const colors = { agent: '#ff9159', infra: '#47ead5', both: '#c6adff' };

function pin(record, i) {
  const a = parseInt(record.id.slice(0, 8), 16) / 4294967296;
  const b = parseInt(record.id.slice(8, 16), 16) / 4294967296;
  const c = parseInt(record.id.slice(16, 24), 16) / 4294967296;
  const lon = a * TAU;
  const side = record.track === 'both' ? 0 : record.track === 'infra' ? 1 : -1;
  const lat = clamp(
    Math.asin(b * 0.98) * side * 0.96 + 0.205 * sin(lon * 2.8 + 1.1) - 0.1 + (side ? 0 : (b - 0.5) * 0.77),
    -1.46,
    1.46,
  );
  return {
    i,
    record,
    xyz: surface(lon, lat, 0.025 + c * 0.067),
    color: colors[record.track],
    seed: c,
    kind: record.kind,
  };
}

function line(ctx, path, color, alpha, size = 1) {
  if (!path.length) return;
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.globalAlpha = alpha;
  ctx.beginPath();
  ctx.moveTo(path[0][0], path[0][1]);
  for (let i = 1; i < path.length; i++) ctx.lineTo(path[i][0], path[i][1]);
  ctx.stroke();
}
function spot(ctx, [x, y], r, color, opacity = 1, weight = 0) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.globalAlpha = opacity;
  if (weight) {
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  } else {
    ctx.fillStyle = color;
    ctx.fill();
  }
}
const lights = new Map();
function light(ctx, [x, y], size, color, alpha = 1) {
  if (!lights.has(color)) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 84;
    const layer = sprite.getContext('2d');
    const fill = layer.createRadialGradient(42, 42, 0, 42, 42, 42);
    for (const [r, o] of [
      [0, 'f8'],
      [0.12, 'c9'],
      [0.26, '72'],
      [0.47, '32'],
      [0.76, '0e'],
      [1, '00'],
    ])
      fill.addColorStop(r, color + o);
    layer.fillStyle = fill;
    layer.fillRect(0, 0, 84, 84);
    lights.set(color, sprite);
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(lights.get(color), x - size, y - size, size * 2, size * 2);
}

function mesh() {
  const lines = [];
  for (let i = 0; i < 14; i++) {
    lines.push(Array.from({ length: 49 }, (_, j) => surface((TAU * i) / 14, PI * (j / 48 - 0.5), 0.005)));
  }
  for (let i = 1; i < 10; i++) {
    lines.push(Array.from({ length: 97 }, (_, j) => surface((TAU * j) / 96, PI * (i / 10 - 0.5), 0.005)));
  }
  return lines;
}
const lattice = mesh();
function grid(ctx, state) {
  for (const strip of lattice) {
    const back = [],
      front = [];
    let last = null;
    for (const p of strip) {
      const pt = project(p, state);
      const path = pt[2] > -0.06 ? front : back;
      if (last && last[2] > -0.06 !== pt[2] > -0.06) {
        path.push(null, last);
      }
      path.push(pt);
      last = pt;
    }
    for (const path of [front, back]) {
      if (path.length < 2) continue;
      ctx.lineWidth = 0.62;
      ctx.strokeStyle = '#8ae9f3';
      ctx.globalAlpha = path === front ? 0.225 : 0.075;
      let pen = false;
      ctx.beginPath();
      for (const p of path) {
        if (!p) {
          pen = false;
          continue;
        }
        if (pen) ctx.lineTo(p[0], p[1]);
        else {
          ctx.moveTo(p[0], p[1]);
          pen = true;
        }
      }
      ctx.stroke();
    }
  }
}

function belt(ctx, state, side) {
  const { radius: r, cy, cx, clock, bend } = state;
  const angle = side === 1 ? -0.34 + 0.054 * sin(clock * 0.28) : 0.43 - 0.047 * cos(clock * 0.26);
  const inclination = side === 1 ? 0.32 : 0.275;
  const scale = r * (side === 1 ? 1.51 : 1.32);
  const tone = side === 1 ? '#32decf' : '#ff794a';
  const u = cos(angle),
    v = sin(angle);
  function point(a, offset = 0) {
    const z = sin(a);
    const x = scale * cos(a) * (1 + offset),
      y = scale * z * (inclination + offset * 0.45) + bend * scale * sin(a * 2 + clock * 0.1) * 0.06;
    return [cx + x * u - y * v, cy + x * v + y * u, z];
  }
  for (const t of [0, PI]) {
    const path = Array.from({ length: 111 }, (_, i) => point(t + (i * PI) / 110));
    line(ctx, path, tone, t ? 0.18 : 0.64, 0.78);
    ctx.setLineDash(t ? [2, 5] : [1.4, 3.6]);
    line(
      ctx,
      Array.from({ length: 101 }, (_, i) => point(t + (i * PI) / 100, 0.031)),
      tone,
      t ? 0.13 : 0.31,
      0.7,
    );
    ctx.setLineDash([]);
    if (!t) {
      line(ctx, path, tone, 0.073, 4);
      for (let i = 0; i < path.length; i += 5) spot(ctx, path[i], i % 10 === 0 ? 1.18 : 0.64, tone, 0.69);
    }
  }
  for (let i = 0; i < 3; i++) {
    const a = clock * (0.32 + 0.09 * i) * side + (i * TAU) / 3 + (side === 1 ? 1.2 : 2.9);
    const pos = point(a);
    const strength = clamp(0.52 + pos[2] * 0.65, 0.09, 0.96);
    for (let k = 0; k < 6; k++) {
      const t = a - 0.091 * k * side;
      line(
        ctx,
        [point(t), point(t - 0.045 * side), point(t - 0.094 * side)],
        tone,
        strength * (1 - k / 6),
        1.55 - k * 0.18,
      );
    }
    light(ctx, pos, i ? 10 : 17, tone, strength * 0.94);
    spot(ctx, pos, i ? 1.4 : 2.3, '#fff8dc', strength);
    if (!i) spot(ctx, pos, 4.3, tone, strength * 0.85, 0.9);
  }
}

function connection(ctx, from, to, state, weight, animate) {
  const [x0, y0] = from.pos,
    [x1, y1] = to.pos;
  const k = 0.19 * (1 + Math.cos(from.seed * 24) * 0.38);
  const cx = (x0 + x1) * 0.5 + k * (y0 - y1),
    cy = (y0 + y1) * 0.5 - k * (x0 - x1);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.globalAlpha = weight;
  ctx.strokeStyle = from.color;
  ctx.lineWidth = animate ? 1 : 0.7;
  ctx.stroke();
  if (animate) {
    const t = (state.clock * 0.28 + to.seed) % 1;
    const u = 1 - t;
    const pos = [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
    light(ctx, pos, 7, from.color, 0.76);
    spot(ctx, pos, 1.45, '#ffffff', 0.98);
  }
}

function links(pins) {
  const seen = new Map();
  const lines = [];
  for (const p of pins) {
    const tag = p.record.tags[0];
    if (!tag) continue;
    const near = seen.get(tag) || [];
    const dist = (q) => (p.xyz[0] - q.xyz[0]) ** 2 + (p.xyz[1] - q.xyz[1]) ** 2 + (p.xyz[2] - q.xyz[2]) ** 2;
    const previous = near.filter((q) => dist(q) < 0.78).sort((a, b) => dist(a) - dist(b))[0];
    if (previous) lines.push([p, previous]);
    near.push(p);
    seen.set(tag, near);
  }
  return lines;
}

export function scene(canvas, records, anchors, requestRedraw) {
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.dataset.renderer = 'unavailable';
    return {
      draw() {},
      resize() {},
      dispose() {},
      setRecords() {},
      nearest() {
        return -1;
      },
    };
  }
  const world = planet(canvas, requestRedraw);
  const state = { cx: 0, cy: 0, radius: 0, width: 0, height: 0, pixel: 1 };
  const rand = random(45096);
  const stars = Array.from({ length: 260 }, () => [rand(), rand(), rand() ** 3, rand() * TAU]);
  let pins = records.map(pin);
  let connections = links(pins);
  let leaders = [];
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const pixel = Math.min(devicePixelRatio || 1, rich() ? 2 : 1.4, Math.sqrt(2400000 / (w * h)));
    const big = w > 790;
    Object.assign(state, { width: w, height: h, cx: w / 2, cy: h * 0.515, pixel });
    canvas.width = Math.round(pixel * w);
    canvas.height = Math.round(pixel * h);
    state.base = Math.min(w * (big ? 0.276 : 0.286), h * 0.412);
    leaders = anchors.map(({ node, label }) => {
      const left = node.offsetLeft + node.offsetWidth * 0.5 < w * 0.5;
      return {
        node,
        left,
        label,
        x: node.offsetLeft + (left ? node.offsetWidth : 0),
        y: node.offsetTop,
        color: node.classList.contains('agent') ? colors.agent : colors.infra,
      };
    });
  }
  function draw({
    yaw,
    pitch,
    zoom = 1,
    bend = 0,
    clock = 0,
    selected = -1,
    highlight = null,
    track = '',
    kind = '',
    day = '',
    focusTag = '',
    intro = 1,
  }) {
    const { width: w, height: h, pixel } = state;
    if (!w || !h) return;
    const radius = state.base * zoom * mix(0.9, 1, intro);
    const matrix = camera(yaw, pitch - 0.87 * bend, -0.14 + sin(clock * 0.11) * 0.028);
    Object.assign(state, { radius, matrix, bend, clock });
    ctx.setTransform(pixel, 0, 0, pixel, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    world.draw(state, ctx);
    ctx.globalCompositeOperation = 'lighter';
    for (const [a, b, d, t] of stars) {
      const x = (a + 0.009 * sin(t + clock * 0.24)) * w,
        y = (b + 0.008 * cos(t + clock * 0.32)) * h;
      const alpha = (0.21 + d * 0.35) * (0.72 + 0.28 * sin(clock * 0.9 + t));
      const size = 0.58 + d * 1.14;
      ctx.fillStyle = d > 0.81 ? '#c4eceb' : '#bedbff';
      ctx.globalAlpha = alpha;
      ctx.fillRect(x, y, size, size);
      if (d > 0.89) light(ctx, [x, y], 4, '#74baf4', alpha * 0.42);
    }
    grid(ctx, state);
    belt(ctx, state, 1);
    belt(ctx, state, -1);
    ctx.globalCompositeOperation = 'source-over';
    const filtering = !!(day || track || kind || focusTag);
    const active = highlight === null ? selected : highlight;
    let current;
    for (const p of pins) {
      p.pos = project(p.xyz, state);
      p.match =
        (!track || p.record.track === track || p.record.track === 'both') &&
        (!kind || p.kind === kind) &&
        (!day || p.record.day === day) &&
        (!focusTag || p.record.tags.includes(focusTag));
      if (p.i === active) current = p;
    }
    pins.sort((a, b) => a.pos[2] - b.pos[2]);
    for (const [a, b] of connections) {
      if (a.pos[2] > -0.1 && b.pos[2] > -0.1 && a.match && b.match) connection(ctx, a, b, state, 0.29, false);
    }
    if (current?.match) {
      const same = pins.filter(
        (p) =>
          p.match &&
          p !== current &&
          p.pos[2] > 0 &&
          p.record.tags.some((t) => current.record.tags.includes(t)),
      );
      for (const p of same.slice(-4)) connection(ctx, current, p, state, 0.73, true);
    }
    const factor = clamp(radius / 147, 0.78, 1.34) * (pins.length > 230 ? 0.83 : 1);
    for (const p of pins) {
      const front = clamp(0.6 + p.pos[2] * 0.72, 0.2, 1);
      const c = p.color;
      const pos = p.pos;
      const opacity = p.match ? (filtering ? Math.max(0.73, front) : front) : 0.115;
      const r = factor * (p.match && filtering ? 3.85 : 2.25 + front * 0.8 + p.seed * 0.48);
      if (opacity > 0.53) light(ctx, pos, r * (filtering ? 4.2 : 3.4), c, opacity * 0.88);
      spot(ctx, pos, r + 0.86, '#05182b', opacity * 0.92);
      if (p.kind === 'advisory') {
        const [x, y] = pos;
        const d = r * 1.38;
        const shape = [
          [x, y - d],
          [x + d, y],
          [x, y + d],
          [x - d, y],
          [x, y - d],
        ];
        line(ctx, shape, c, opacity, 1.45);
        spot(ctx, pos, r * 0.48, '#fff5d7', opacity);
      } else {
        spot(ctx, pos, r, c, opacity, p.kind === 'paper' ? 1.4 : 0);
        if (p.kind !== 'paper') spot(ctx, pos, r * 0.42, '#fff5d7', opacity * 0.88);
      }
    }
    // A topic label points to a real matching entry on its own side of the view.
    for (const lead of leaders) {
      if (lead.node.hidden) continue;
      const { label, x, y, left, color } = lead;
      const sign = left ? 1 : -1;
      let target = null,
        closest = Infinity;
      for (const p of pins) {
        if (!p.match || !p.record.tags.includes(label)) continue;
        const d =
          Math.hypot(p.pos[0] - x - sign * radius * 0.43, p.pos[1] - y) +
          Math.max(0, -p.pos[2]) * radius * 0.65;
        if (d < closest) {
          closest = d;
          target = p;
        }
      }
      const strong = label === focusTag;
      const dim = filtering && !strong;
      if (!target || dim || closest > radius * 1.7) continue;
      const tx = target.pos[0],
        ty = target.pos[1];
      const bendX = x + sign * clamp(sign * (tx - x) * 0.42, 7, w * 0.093);
      line(
        ctx,
        [
          [x, y],
          [bendX, y],
          [tx, ty],
        ],
        color,
        strong ? 0.87 : 0.47,
        strong ? 1.25 : 0.74,
      );
      spot(ctx, [bendX, y], 1.3, color, 0.95);
      spot(ctx, target.pos, 5.5 * factor, color, 0.47, 0.8);
    }
    if (current?.match) {
      const pos = current.pos,
        tone = current.color,
        phase = (clock * 0.58) % 1;
      light(ctx, pos, 24 * factor, tone, 1);
      spot(ctx, pos, (10 + phase * 10) * factor, tone, (1 - phase) * 0.76, 1.18);
      spot(ctx, pos, 9 * factor, tone, 0.95, 1.2);
      spot(ctx, pos, 6 * factor, '#0d1b2a', 0.99);
      spot(ctx, pos, 4.2 * factor, '#ffffff');
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  return {
    draw,
    resize,
    dispose: world.dispose,
    setRecords(next) {
      pins = next.map(pin);
      connections = links(pins);
    },
    nearest(x, y, touch = false) {
      let distance = touch ? 19 : 11,
        index = -1;
      for (const p of pins) {
        if (!p.match || !p.pos) continue;
        const d = Math.hypot(x - p.pos[0], y - p.pos[1]);
        if (d < distance) {
          distance = d;
          index = p.i;
        }
      }
      return index;
    },
  };
}
