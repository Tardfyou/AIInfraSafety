import { clamp, mix } from './motion.js';
import { wind, wake } from './breeze.js';
import { tau } from './studio.js';

// The camera looks down on eleven tilted sets of routes. Only the links
// declared by the curators are drawn. Group labels remain fixed while rotating.
const layouts = [
  [0.125, 0.135],
  [0.375, 0.17],
  [0.37, 0.478],
  [0.126, 0.495],
  [0.206, 0.802],
  [0.493, 0.788],
  [0.632, 0.126],
  [0.87, 0.178],
  [0.624, 0.467],
  [0.874, 0.511],
  [0.778, 0.8],
];
const { sin, cos, sqrt } = Math;
const evening = {
  infra: { fine: '#4679b0', main: '#79baff', dark: '#1456b1', low: '#172e59', top: '#c8e5ff' },
  agent: { fine: '#9f6249', main: '#ff8d58', dark: '#b84c25', low: '#502d33', top: '#ffe8ad' },
};
const daylight = {
  infra: { fine: '#79a9ea', main: '#2373e1', dark: '#2164ba', low: '#bcdcff', top: '#e0efff' },
  agent: { fine: '#e5a27f', main: '#d77347', dark: '#dd7655', low: '#ffdebd', top: '#fff5c7' },
};
const shade = (c, a) =>
  c +
  Math.round(clamp(a) * 255)
    .toString(16)
    .padStart(2, '0');

export function buildBoard(canvas, groups) {
  const ctx = canvas.getContext('2d');
  let tone = daylight,
    dark = false,
    lastPoint = null,
    changed = -2;
  const nodes = groups.flatMap((group) =>
    group.rows.map((data, k) => ({
      data,
      group,
      k,
      c: tone[group.track],
      x: 0,
      y: 0,
      r: 0,
      z: 0,
      visible: true,
    })),
  );
  const lookup = new Map(nodes.map((p) => [p.data.slug, p]));
  const edges = [];
  const pairs = new Set();
  for (const node of nodes) {
    for (const slug of node.data.next_topics) {
      const other = lookup.get(slug);
      if (!other) continue;
      edges.push([node, other]);
      if (node.group !== other.group)
        pairs.add([node.group.id, other.group.id].sort((a, b) => a - b).join('-'));
    }
  }
  const lines = [...pairs].map((k) => k.split('-').map((i) => groups[Number(i)]));
  const sprites = new Map();
  let w = 0,
    h = 0,
    dpr = 1,
    small = false,
    area = 0,
    base = 0,
    root,
    focus = -1;
  function position() {
    if (!w || !root) return;
    for (const [i, btn] of [...root.children].entries()) {
      let x, y;
      if (focus < 0) {
        const g = groups[i];
        x = g.cx;
        y = g.cy + base * 0.53 + (small ? 16 : 21);
      } else {
        const n = groups[focus].rows.length;
        const side = i >= Math.ceil(n / 2);
        const rows = side ? Math.floor(n / 2) : Math.ceil(n / 2);
        const j = i - (side ? Math.ceil(n / 2) : 0);
        x = side ? w - 10 : 10;
        btn.classList.toggle('right', side);
        y = ((j + 0.5) * h) / rows;
      }
      btn.style.left = x + 'px';
      btn.style.top = y + 'px';
    }
  }
  function resize() {
    dark = document.documentElement.dataset.theme === 'dark';
    tone = dark ? evening : daylight;
    for (const p of nodes) p.c = tone[p.group.track];
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    small = w < 570;
    dpr = Math.min(2, window.devicePixelRatio || 1, sqrt(2300000 / (w * h)));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    base = small ? Math.min(w * 0.118, h * 0.113) : Math.min(w * 0.093, h * 0.14);
    area = Math.min(w * (small ? 0.258 : 0.292), h * 0.475);
    for (const [i, g] of groups.entries()) {
      let x, y;
      if (small || groups.length !== 11) {
        const cols = small ? 3 : 4;
        const rows = Math.ceil(groups.length / cols);
        const last = i >= cols * (rows - 1) ? (cols - (groups.length % cols || cols)) * 0.5 : 0;
        x = ((i % cols) + 0.5 + last) / cols;
        y = (Math.floor(i / cols) + 0.375) / rows;
      } else [x, y] = layouts[i];
      Object.assign(g, { cx: w * x, cy: h * y });
    }
    position();
  }
  function ell(x, y, rx, ry, stroke, fill, width = 1, from = 0, to = tau) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, from, to);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  }
  const dot = (x, y, r, c) => ell(x, y, r, r, null, c);
  function glow(x, y, r, c, opacity) {
    if (!sprites.has(c)) {
      const spark = document.createElement('canvas');
      spark.width = spark.height = 64;
      const c2 = spark.getContext('2d');
      const glow = c2.createRadialGradient(32, 32, 0, 32, 32, 32);
      glow.addColorStop(0, c + 'ff');
      glow.addColorStop(0.29, c + '84');
      glow.addColorStop(0.63, c + '21');
      glow.addColorStop(1, c + '00');
      c2.fillStyle = glow;
      c2.fillRect(0, 0, 64, 64);
      sprites.set(c, spark);
    }
    const alpha = ctx.globalAlpha;
    ctx.globalAlpha *= opacity;
    ctx.drawImage(sprites.get(c), x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = alpha;
  }
  function trace(x, y, u, v, color, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(u, v);
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function link(x, y, u, v, color, power, t) {
    const dx = u - x,
      dy = v - y,
      k = Math.min(74, Math.hypot(dx, dy) * 0.16);
    const a = x + dx * 0.3,
      b = y + dy * 0.3 - k,
      c = x + dx * 0.7,
      d = y + dy * 0.7 - k;
    ctx.lineWidth = power ? 1.4 : 0.82;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(a, b, c, d, u, v);
    ctx.stroke();
    if (power) {
      const f = t % 1,
        s = 1 - f;
      const px = x * s ** 3 + 3 * a * s * s * f + 3 * c * s * f * f + u * f ** 3;
      const py = y * s ** 3 + 3 * b * s * s * f + 3 * d * s * f * f + v * f ** 3;
      glow(px, py, 10, power, 0.77);
      dot(px, py, 1.9, '#e9ffff');
    }
  }
  function platform(g, r, state, selected) {
    const { x, y } = g,
      c = tone[g.track];
    const light = selected ? 0.71 : 0.35;
    const tilt = state.pitch;
    const a = r * tilt;
    const sides = ctx.createLinearGradient(x - r, y, x + r, y);
    sides.addColorStop(0, c.fine + 'aa');
    sides.addColorStop(0.18, c.low);
    sides.addColorStop(0.52, c.low + 'da');
    sides.addColorStop(0.9, c.dark);
    sides.addColorStop(1, c.fine);
    const top = ctx.createLinearGradient(x, y - a, x, y + a);
    top.addColorStop(0, dark ? c.low + 'ec' : '#fffffff9');
    top.addColorStop(0.6, dark ? c.low + 'ed' : c.top + 'f7');
    top.addColorStop(1, dark ? '#132e38ec' : c.low + 'ef');
    if (dark) glow(x, y, r * 1.29, c.dark, selected ? 0.34 : 0.18);
    else {
      ell(x, y + r * 0.176, r * 1.022, a * 1.055, null, shade(c.dark, 0.06));
      ell(x, y + r * 0.108, r * 0.97, a * 1.035, null, shade(c.dark, 0.08));
    }
    ell(x, y + r * 0.077, r, a, shade(c.main, light * 0.58), sides);
    ell(x, y, r, a, shade(c.main, light), top, selected ? 1.5 : 1);
    ctx.setLineDash([1, 3]);
    ell(x, y, 0.91 * r, 0.91 * a, shade(c.main, light * 0.67), null, 0.95);
    ctx.setLineDash([]);
    for (const f of [0.47, 0.7]) ell(x, y, r * f, a * f, shade(c.main, 0.175), null, 0.68);
    for (let j = 0; j < 6; j++) {
      const alpha = state.yaw + (j * tau) / 6;
      trace(x, y, x + r * cos(alpha), y + a * sin(alpha), shade(c.main, 0.12), 0.75);
    }
    const ix = state.yaw + state.time * 0.21 + g.id;
    ell(x, y, r, a, shade(c.main, light + 0.08), null, 1.45, ix, ix + 0.66);
    const bx = x + r * cos(ix + 0.66),
      by = y + a * sin(ix + 0.66);
    glow(bx, by, 8, c.main, 0.54);
    dot(bx, by, 1.36, c.top);
    const total = g.rows.reduce((n, r) => n + r.n, 0);
    const done = g.rows.reduce((n, r) => n + r.done, 0);
    if (done) ell(x, y, 1.065 * r, 1.065 * a, c.main, null, 2, -tau / 4, -tau / 4 + (tau * done) / total);
  }
  function pin(p, state, selected, focus) {
    const { x, y, r, c, foot } = p;
    const isRead = p.data.done > 0;
    const opacity = selected ? 1 : clamp(0.74 + 0.18 * p.z, 0.56, 1);
    const n = state.depth;
    const weight = selected ? 1.6 : 1;
    trace(x, y, x, foot, shade(c.main, opacity * 0.52), weight);
    ell(x, foot, r * 0.87, r * 0.37, c.main + '80', c.dark + '9a', 0.8);
    if (n > 0.18 && focus) {
      for (let i = 0; i < p.data.n; i++) {
        const z = ((foot - y) * (i + 0.5)) / p.data.n;
        ell(
          x,
          foot - z,
          r * 0.78,
          r * 0.29,
          i < p.data.done ? c.main : c.fine + '8a',
          i < p.data.done ? c.dark : c.low,
          0.7,
        );
      }
    }
    const radius = r * (selected ? 1.27 : 1);
    const hot = selected || isRead;
    glow(x, y, radius * (hot ? 3.7 : 2.8), c.main, selected ? 0.56 : isRead ? 0.4 : 0.16);
    const g = ctx.createRadialGradient(
      x - 0.32 * radius,
      y - 0.4 * radius,
      0.07 * radius,
      x,
      y,
      radius * 1.05,
    );
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.3, dark ? (hot ? c.top : c.main) : c.low);
    g.addColorStop(0.74, c.dark);
    g.addColorStop(1, dark ? c.low : c.fine);
    ell(x, y, radius, radius, shade(c.main, opacity), g, selected ? 1.55 : 0.92);
    if (isRead)
      ell(
        x,
        y,
        radius + 2.35,
        radius + 2.35,
        dark ? c.top : c.dark,
        null,
        1.52,
        -tau / 4,
        -tau / 4 + (tau * p.data.done) / p.data.n,
      );
    if (selected) {
      const size = radius + 5 + Math.cos(state.time * 1.65);
      ell(x, y, size, size, (dark ? c.top : c.main) + 'd9', null, 1.23);
      ell(x, y, size + 3, size + 3, c.main + '62', null, 0.75);
    }
  }

  function placeNodes(s) {
    for (const g of groups) {
      const d = g.id === s.group ? s.depth : 0;
      const r = mix(base, area, d);
      const x = mix(g.cx, w * 0.5, d);
      const y = mix(g.cy, h * 0.556, d);
      Object.assign(g, { x, y, rad: r });
    }
    for (const p of nodes) {
      const g = p.group;
      const focused = g.id === s.group;
      const d = focused ? s.depth : 0;
      const n = g.rows.length;
      const angle = s.yaw + ((p.k + 0.32) * tau) / n + g.id * 1.95;
      const arm = g.rad * (0.67 + 0.09 * cos(p.k * 2.73 + g.id * 2));
      const z = sin(angle);
      const r = arm / (1 - z * 0.085);
      const count = p.data.done / p.data.n;
      const level = (0.31 + 0.28 * count + 0.04 * cos(s.time * 0.83 + p.k + g.id)) * (1 - 0.08 * d);
      const energy = g.rad * mix(0.092, 0.059, d);
      p.r = clamp(energy * (1 + z * 0.115), small ? 3 : 4, 13);
      p.x = g.x + r * cos(angle);
      p.foot = g.y + s.pitch * r * z;
      p.y = p.foot - g.rad * level;
      p.z = z;
      p.visible = focused || s.depth < 0.4;
    }
  }
  function draw(s) {
    if (!w || !h || !ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    wind(ctx, w, h, s.time, dark, 0.62, 0.31);
    placeNodes(s);
    const picked = lookup.get(s.highlight) || lookup.get(s.selected);
    if (lastPoint && lastPoint !== picked) changed = s.time;
    lastPoint = picked;
    const focused = groups[s.group];
    const rest = clamp(1 - s.depth * 1.35);
    ctx.globalAlpha = rest;
    for (const [a, b] of lines) {
      const hue = a.track === b.track ? tone[a.track].main : dark ? '#aacaff' : '#687f89';
      link(a.cx, a.cy, b.cx, b.cy, hue + '29', false, 0);
    }
    for (const g of groups) if (g !== focused) platform(g, g.rad, s, g === picked?.group);
    ctx.globalAlpha = 1;
    if (focused) platform(focused, focused.rad, s, true);
    for (const [a, b] of edges) {
      const same = a.group === b.group;
      const alpha = a.group === focused && same ? 1 : rest;
      if (alpha < 0.05) continue;
      const from = a === picked,
        to = b === picked;
      if (!from && !to && !same) continue;
      if (from || to) {
        link(
          a.x,
          a.y,
          b.x,
          b.y,
          shade(a.c.main, alpha * (from ? 0.93 : 0.42)),
          a.c.main,
          s.time * 0.202 + 0.13 * a.k,
        );
      } else {
        trace(a.x, a.y, b.x, b.y, shade(a.c.main, 0.23 * alpha), 0.76);
      }
    }
    const list = nodes.filter((p) => p.visible).sort((a, b) => a.z - b.z);
    for (const p of list) {
      ctx.globalAlpha = p.group === focused ? 1 : rest;
      if (p !== picked) pin(p, s, false, p.group === focused);
    }
    ctx.globalAlpha = 1;
    if (picked?.visible) {
      wake(ctx, [picked.x, picked.y], (s.time - changed) / 1.13, picked.r * 6.1, picked.c.main);
      pin(picked, s, true, picked.group === focused);
    }
    if (focus >= 0 && s.depth > 0.65) {
      const points = list.filter((n) => n.group === focused);
      for (const [i, label] of [...root.children].entries()) {
        const p = points.find((p) => p.k === i);
        if (!p) continue;
        const right = label.classList.contains('right');
        const tx = right ? w - label.offsetWidth - 10 : label.offsetWidth + 10;
        const ty = label.offsetTop;
        trace(p.x, p.y, tx, ty, shade(p.c.main, p === picked ? 0.9 : 0.34), p === picked ? 1.32 : 0.75);
      }
    }
  }
  return {
    resize,
    draw,
    labels(el, g) {
      root = el;
      focus = g;
      position();
    },
    hit(x, y, touch) {
      let target,
        distance = Infinity;
      for (const p of nodes) {
        if (!p.visible) continue;
        const gap = Math.hypot(x - p.x, y - p.y);
        if (gap < p.r + (touch ? 13 : 6) && gap < distance) {
          target = p.data;
          distance = gap;
        }
      }
      return target;
    },
  };
}
