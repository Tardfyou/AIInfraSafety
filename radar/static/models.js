import { wind, pool } from './breeze.js';
import { studio, range, tau } from './studio.js';
import { clamp, rich, viewport, mix } from './motion.js';
const { sin, cos, PI } = Math;
const glass = {
  top: ['#057682d6', '#4ce7e6aa', '#95ffff59', '#167d9973', '#34d5bfac'],
  side: ['#05526a', '#41cfcd', '#148996', '#8df8ed', '#0c6e7c', '#29a885', '#137f7c'],
  base: '#76ffea',
  stroke: '#ccfff9',
  edge: '#e4fffa',
};
const circuit = {
  top: ['#388688', '#065563', '#10445b', '#0e6a76'],
  side: ['#062331', '#007574', '#005266', '#44c0ba', '#073a53', '#176272', '#003d54'],
  base: '#2c829b',
  edge: '#68dadb',
};
const orangeGlass = {
  top: ['#943625ef', '#f65227b2', '#ffba6759', '#ff6c39b0', '#923424d8'],
  side: ['#9a4c34', '#ff9c47', '#98331c', '#ffcf98', '#bc4c1f', '#ff774a', '#853624'],
  base: '#ff8e46',
  edge: '#ffe2a2',
  stroke: '#fff2d4',
};
const amber = ['#fff9d1', '#ffcb64', '#f86523', '#a02818'];
const mineral = ['#fcffff', '#79ffd7', '#16bdb6', '#075575'];

function layout(m, v, r, tag, y, low = 0) {
  const { line, rect, fill, ring, shine } = m;
  const width = tag === 'agent' ? 1.93 : 1.82;
  const dark = v.dark;
  const shade = dark ? '#7cb9cb62' : '#31778b44';
  const bright = tag === 'agent' ? (dark ? '#ff9866' : '#e55224') : dark ? '#8af3e5' : '#068f81';
  // Projected construction lines and illuminated circuit terminals.
  line(ring(0, y, 0, r), shade, 0.005, true, [0.035, 0.043]);
  line(ring(0, y, 0, r - 0.072), shade, 0.004, true);
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32;
    line(
      [
        [r * cos(a), y, r * sin(a)],
        [(r + (i % 4 ? 0.03 : 0.09)) * cos(a), y, (r + (i % 4 ? 0.03 : 0.09)) * sin(a)],
      ],
      i % 4 ? shade : bright,
      0.008,
    );
  }
  for (const s of [-1, 1]) {
    for (const u of [-1, 1]) {
      const d = 0.35 + low;
      const terminal = [width * s, y, 0.55 * u];
      const points = [[0.9 * s, y, d * u], [s * 1.37, y, d * u], [s * 1.61, y, 0.55 * u], terminal];
      line(points, shade, 0.013);
      const t = (v.time * 0.2 + (s === 1 ? 0.5 : 0) + (u === 1 ? 0.22 : 0)) % 1;
      const i = Math.floor(t * 3),
        f = t * 3 - i;
      const point = points[i].map((q, j) => mix(q, points[i + 1][j], f));
      shine(point, 0.099, bright, 0.36);
      fill(rect(...point, 0.029, 0.029), bright);
      fill(rect(...terminal, 0.055, 0.055), bright);
      line(rect(...terminal, 0.079, 0.079), shade, 0.008, true);
    }
  }
}

function contacts(m, y, extent, count, metal) {
  const { plate } = m;
  const step = (extent * 2 - 0.48) / (count - 1);
  for (let n = 0; n < count; n++) {
    const t = -extent + 0.24 + n * step;
    plate(t, y, extent, 0.031, 0.087, 0.065, 0.008, metal);
    plate(extent, y, t, 0.087, 0.031, 0.065, 0.008, metal);
  }
}
function traces(m, y, tone, offset = 0.46) {
  const { line, fill, ring } = m;
  for (let s = 0; s < 4; s++) {
    const a = PI * s * 0.5;
    const p = (u, v) => [cos(a) * u - sin(a) * v, y, cos(a) * v + sin(a) * u];
    for (let i = -4; i <= 4; i++) {
      const v = i * 0.103;
      const end = p(0.82 + (i % 2 ? 0.04 : 0), v + i * 0.033);
      line([p(offset, v), p(0.62, v), p(0.74, v + i * 0.033), end], tone, 0.009);
      fill(ring(...end, 0.019), tone);
    }
  }
}
function corners(m, y, at = 0.85) {
  const { ring, fill, line } = m;
  for (const x of [-at, at])
    for (const z of [-at, at]) {
      fill(ring(x, y, z, 0.054), '#102434ad', '#9bd3d1', 0.009);
      fill(ring(x, y, z, 0.034), '#77a0a7');
      line(
        [
          [x - 0.02, y, z - 0.02],
          [x + 0.02, y, z + 0.02],
        ],
        '#203749',
        0.01,
      );
    }
}
function checkmark(m, point, ink, weight) {
  m.line([point(-0.254, 0), point(-0.062, -0.186), point(0.264, 0.177)], ink, weight);
}
function shieldShape(p) {
  return [
    [0, 0.53],
    [0.465, 0.33],
    [0.447, -0.07],
    [0.411, -0.206],
    [0.318, -0.348],
    [0.154, -0.474],
    [0, -0.55],
    [-0.154, -0.474],
    [-0.318, -0.348],
    [-0.411, -0.206],
    [-0.447, -0.07],
    [-0.465, 0.33],
  ].map(([x, y]) => p(x, y));
}
function chip(m, v) {
  const { softShadow, plate, rect, gradient, fill, line, shine, metal, bronze } = m;
  const ice = v.dark ? '#79fff1' : '#0ecdc1';
  const gap = 0.065 * sin(v.time * 0.94) + v.lift * 0.17;
  const bottom = -0.685 - gap * 0.72;
  const middle = -0.088;
  const lid = 0.565 + gap;
  softShadow([0, -1.03, 0], 1.87, 0.63, '#071936', v.dark ? 0.9 : 0.25);
  layout(m, v, 1.71, 'infra', -0.82);
  if (v.dark) shine([0, 0.12, 0], 2.15, '#35f7ed', 0.2);
  plate(0, bottom - 0.055, 0, 1.066, 1.066, 0.125, 0.144, metal);
  plate(0, bottom, 0, 1.075, 1.075, 0.068, 0.15, circuit);
  contacts(m, bottom - 0.027, 1.066, 14, bronze);
  traces(m, bottom + 0.005, '#a3eeebaf');
  corners(m, bottom);
  for (const d of [0.87, 0.76, 0.62]) line(rect(0, bottom + 0.016, 0, d, d, 0.064), '#30feaebb', 0.014, true);
  plate(0, bottom + 0.095, 0, 0.56, 0.56, 0.09, 0.053, glass);
  for (const x of [-0.81, 0.81])
    for (const z of [-0.81, 0.81]) {
      const end = [x, middle - 0.06, z];
      line([[x, bottom, z], end], '#6ba7b5bb', 0.027);
      line([[x, bottom, z], end], '#daffff', 0.008);
      const location = mix(bottom, middle, (v.time * 0.45 + (x + z + 3) * 0.25) % 1);
      shine([x, location, z], 0.095, ice, 0.82);
    }
  softShadow([0, bottom + 0.28, 0], 1.38, 0.44, '#0a2943', 0.7);
  plate(0, middle - 0.097, 0, 1, 1, 0.055, 0.125, glass);
  plate(0, middle, 0, 1.01, 1.01, 0.099, 0.128, metal);
  fill(
    rect(0, middle + 0.002, 0, 0.975, 0.975, 0.12),
    gradient(
      [-0.6, 0, -1.2],
      [1.4, 0, 1],
      v.dark ? ['#234654', '#2c5862', '#073448', '#132635'] : ['#d5f7ea', '#a7e0d9', '#70b6b4', '#75a3ae'],
    ),
  );
  traces(m, middle + 0.008, v.dark ? '#4ad4d1bc' : '#297e838a');
  corners(m, middle + 0.012, 0.884);
  contacts(m, middle + 0.048, 0.516, 8, { ...bronze, bevel: 0.006 });
  plate(0, middle + 0.1, 0, 0.49, 0.49, 0.09, 0.059, bronze);
  plate(0, middle + 0.123, 0, 0.428, 0.428, 0.03, 0.045, metal);
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) {
      fill(
        rect((i - 2) * 0.145, middle + 0.131, (j - 2) * 0.145, 0.059, 0.059, 0.012),
        (i + j) % 4 ? '#48ffdfbc' : '#ffc55a',
      );
    }
  for (let i = 0; i < 5; i++) {
    const z = 0.26 * (i - 2);
    line(
      [
        [z, middle + 0.14, 0.31],
        [z, lid - 0.08, 0.31],
      ],
      '#4bf0f774',
      0.009,
      false,
      [0.032, 0.026],
    );
  }
  shine([0.08, middle + 0.12, 0.35], 0.95, ice, v.dark ? 0.45 : 0.34);
  for (const s of [-1, 1]) {
    const x = s * 0.88;
    line(
      [
        [x, middle, 0.885],
        [x, lid, 0.885],
      ],
      '#a4fff7ad',
      0.011,
      false,
      [0.05, 0.036],
    );
  }
  const border = v.dark
    ? glass
    : { ...glass, top: ['#138479e3', '#2fcfbacf', '#a8f4e97d', '#1fcfb78c', '#058a89e6'], stroke: '#008f84' };
  plate(0, lid, 0, 0.955, 0.955, 0.102, 0.15, border);
  line(rect(0, lid + 0.01, 0, 0.848, 0.848, 0.084), '#dbfffb81', 0.011, true);
  for (let i = 0; i < 7; i++) {
    const t = -0.48 + i * 0.135;
    line(
      [
        [t, lid + 0.016, 0.63],
        [t, lid + 0.016, i % 3 ? 0.72 : 0.774],
      ],
      '#d6fff6a2',
      0.012,
    );
    line(
      [
        [0.63, lid + 0.016, t],
        [i % 3 ? 0.72 : 0.774, lid + 0.016, t],
      ],
      '#d6fff6a2',
      0.012,
    );
  }
  plate(0, lid + 0.052, 0, 0.456, 0.456, 0.051, 0.082, metal);
  const engraving = (x, y) => [x * 0.786 - y * 0.657, lid + 0.067, -x * 0.658 - y * 0.785];
  for (const n of [0, 1, 2]) {
    const z = 0.337 - n * 0.196;
    line(
      [engraving(-0.32, z - 0.176), engraving(0, z), engraving(0.32, z - 0.176)],
      n === 0 ? '#fffffb' : '#adfff4',
      0.064,
    );
  }
  line([engraving(-0.32, -0.232), engraving(0, -0.423), engraving(0.32, -0.232)], '#adfff4', 0.064);
  shine([0, lid + 0.077, 0], 0.42, '#6affe8', 0.19);
  const a = lid + 0.02;
  line(
    [
      [-0.8, a, 0.07],
      [-0.8, a, -0.67],
      [-0.68, a, -0.8],
      [0.18, a, -0.8],
    ],
    '#fffefaad',
    0.011,
  );
  for (const s of [-1, 1]) {
    const c = [s * 0.78, lid + 0.03, 0.91];
    shine(c, 0.22, ice, 0.7);
  }
}

function sentinel(m, v) {
  const { plate, metal, bronze, softShadow, gradient, fill, ball, ring, line, shine } = m;
  const y = -0.61 - v.lift * 0.05;
  layout(m, v, 1.7, 'agent', -0.84);
  softShadow([0, -1.06, 0], 1.85, 0.62, '#071323', v.dark ? 0.8 : 0.24);
  plate(0, y - 0.14, 0, 1.03, 1.03, 0.136, 0.182, metal);
  contacts(m, y - 0.15, 1.023, 11, bronze);
  plate(0, y, 0, 1, 1, 0.089, 0.16, orangeGlass);
  corners(m, y, 0.84);
  for (let i = 0; i < 4; i++)
    line(
      ring(0, y + 0.03, 0, 0.46 + i * 0.12),
      '#ffcf87',
      i === 1 ? 0.021 : 0.009,
      true,
      i === 3 ? [0.06, 0.041] : [],
    );
  softShadow([0, y + 0.14, 0], 0.81, 0.34, '#a93c19', 0.58);
  const center = 0.445 + 0.056 * sin(v.time * 1.09) + v.lift * 0.114;
  shine([0, center, 0], 1.67, '#ff731f', 0.25);
  const spin = v.time * 0.33 + v.yaw;
  const node = (i) => {
    const a = spin + (i * tau) / 6;
    return [cos(a) * 1.57, 0.31 + sin(a * 2) * 0.23 + 0.083 * cos(a + v.time), sin(a) * 1.57];
  };
  function network(front) {
    for (let i = 0; i < 6; i++) {
      const pos = node(i);
      const isFront = m.project(pos)[2] > center * 0.5;
      if (isFront !== front) continue;
      const linked = i % 3 === 1;
      const tint = linked ? '#41edcd' : '#ff9650';
      const resting = [pos[0] * 0.65, y, pos[2] * 0.65];
      line([resting, [pos[0] * 0.83, y + 0.21, pos[2] * 0.83], pos], tint + 'bf', 0.012);
      fill(ring(...resting, 0.052), tint);
      shine(pos, 0.26, tint, 0.56);
      ball(pos, 0.1 + (i % 2) * 0.024, linked ? mineral : amber, '#ffffff80');
    }
  }
  network(false);
  const heading = 0.48;
  const shield = (offset, scale) => (a, b) => {
    const u = a * scale;
    return [
      u * cos(heading) + offset * sin(heading),
      b * scale + center,
      -u * sin(heading) + offset * cos(heading),
    ];
  };
  const face = shield(0.13, 1.99),
    back = shield(-0.09, 1.99);
  const near = shieldShape(face),
    far = shieldShape(back);
  fill(far, '#9d3e20', '#ffd3a5', 0.013);
  for (let i = 0; i < near.length; i++) {
    const j = (i + 1) % near.length;
    fill([near[i], far[i], far[j], near[j]], gradient(far[i], near[i], ['#873017', '#ff7839', '#fc9a4b']));
  }
  fill(
    near,
    gradient(face(-0.3, 0.42), face(0.33, -0.4), ['#ffdeac', '#ffb175', '#ef7f46', '#ff9b65']),
    '#ffd09c',
    0.027,
  );
  fill(
    shieldShape(shield(0.134, 1.8)),
    gradient(face(-0.2, 0.42), face(0.28, -0.39), ['#b35130', '#fb9b66', '#ffb488']),
    '#fff1cb',
    0.015,
  );
  fill(
    shieldShape(shield(0.16, 1.64)),
    gradient(face(-0.48, 0.24), face(0.54, -0.15), ['#ffc179', '#fb9565', '#df6741']),
    '#ffd8ac',
    0.008,
  );
  fill(
    [face(-0.41, 0.27), face(0, 0.456), face(0, -0.46), face(-0.31, -0.244), face(-0.381, -0.096)],
    '#ffd2b128',
  );
  const tick = shield(0.2, 1.72);
  checkmark(m, shield(0.18, 1.72), '#922c22', 0.182);
  checkmark(m, tick, '#ffffee', 0.155);
  shine(near[0], 0.19, '#fff7b5', 0.85);
  shine(near[6], 0.21, '#ffa64b', 0.82);
  network(true);
}

function book(m, v) {
  const { fill, line, gradient, softShadow, shine, ring } = m;
  const orange = v.agent;
  const cover = orange ? '#da461f' : '#007a75';
  const binding = orange ? '#8e291c' : '#075559';
  const ink = orange ? '#a7582c' : '#126765';
  const ribbon = orange ? '#0ba993' : '#f46232';
  softShadow([0, -0.94, 0], 1.9, 0.64, '#061830', 0.23);
  line(ring(0, -0.75, 0, 1.69), cover + '44', 0.008, true, [0.04, 0.064]);
  line(ring(0, -0.75, 0, 1.78), cover + '30', 0.007, true);
  const bob = Math.sin(v.time * 1.5) * 0.059;
  function page(side, sheet, u, z, stretch = 1) {
    const x = side * 1.39 * u * stretch;
    const phase = bob + 0.075 * v.lift;
    const curvature = 0.195 + 0.095 * sheet;
    const y =
      -0.39 + 0.215 * sheet + phase + curvature * sin(u * 2.8 + 0.11) + u * (0.14 + 0.022 * sin(z + v.time));
    return [x, y, z * 1.06 * stretch];
  }
  function leaf(point, paper, edge, stroke = 0.008) {
    const side = (z) => range(23, (i) => point(i / 22, z));
    fill([...side(-1), ...side(1).reverse()], paper, edge, stroke);
  }
  function writing(point, faint = false) {
    for (let i = 0; i < 8; i++) {
      const t = -0.72 + 0.17 * i;
      if (i === 2) continue;
      const len = [0.82, 0.58, 0, 0.89, 0.87, 0.55, 0.86, 0.64][i];
      const hue = i < 2 ? ink : i === 5 ? ribbon : '#799199';
      line(
        range(13, (j) => point(0.135 + ((len - 0.135) * j) / 12, t)),
        hue + (faint ? '67' : i < 2 ? 'ef' : 'ac'),
        i < 2 ? 0.043 : 0.021,
      );
    }
  }
  for (const side of [-1, 1]) {
    for (const s of [-0.75, -0.52]) {
      const a = (u, z) => page(side, s, u, z, 1.067);
      leaf(a, s === -0.75 ? binding : cover, binding, 0.031);
    }
    for (let j = 0; j < 10; j++) {
      const s = -0.31 + 0.138 * j;
      const a = (u, z) => page(side, s, u, z);
      const paper = gradient(a(0, 0), a(1, 0), [
        binding,
        j === 9 ? '#f4faf9' : '#bed2d4',
        '#fffdf3',
        '#fdfbf0',
        '#dadfd6',
      ]);
      leaf(a, paper, j === 9 ? '#fefcf3' : j % 2 ? '#98b8b7' : '#ccd6d4');
    }
    const a = (u, z) => page(side, 0.98, u, z);
    writing(a);
    if (side === 1) {
      const path = (u, z) => page(1, 1.025, u, z);
      const ends = (u, z) => [...path(u, 1).slice(0, 1), path(u, 1)[1] - (z - 1) * 1.28, z * 1.07];
      fill(
        [
          path(0.7, -1),
          path(0.83, -1),
          path(0.83, 1),
          ends(0.83, 1.31),
          ends(0.765, 1.23),
          ends(0.7, 1.31),
          path(0.7, 1),
        ],
        ribbon,
        ribbon,
      );
    }
  }
  for (let pageIndex = 0; pageIndex < 2; pageIndex++) {
    const p = 0.5 + 0.35 * pageIndex + 0.24 * v.lift + 0.06 * sin(v.time * 1.09);
    const lift = (u, z) => {
      const angle = p + 0.24 * u + 0.14 * cos(u * 3.2 + z * 0.3 + v.time * 0.43);
      return [
        cos(angle) * u * 1.3,
        0.01 + bob + sin(angle) * u * 1.39 + 0.09 * sin(PI * u) + pageIndex * 0.012,
        z * 1.03,
      ];
    };
    leaf(lift, gradient(lift(0, 0), lift(1, 0), ['#b0c1bd', '#f5f9f6', '#fffdf5', '#fef9eb']), '#dee7e2');
    writing(lift, true);
  }
  for (let j = 0; j < 4; j++) {
    const t = v.time * 0.62 + j * 1.5;
    const pos = [(j % 2 ? 1 : -1) * (1.38 + 0.23 * sin(j)), 0.69 + 0.21 * sin(t), -0.61 + 0.21 * j];
    shine(pos, 0.21, ribbon, 0.18);
    const [x, y, z] = pos;
    line(
      [
        [x - 0.104, y, z],
        [x + 0.104, y, z],
      ],
      j % 2 ? cover : ribbon,
      0.023,
    );
    line(
      [
        [x, y - 0.115, z],
        [x, y + 0.115, z],
      ],
      j % 2 ? cover : ribbon,
      0.023,
    );
  }
}

const models = { chip, sentinel, book };
const selectModel = (type) => (type === 'agent' ? 'sentinel' : type === 'infra' ? 'chip' : type);

export function instrument(canvas) {
  const area = canvas.closest('[data-studio]') || canvas.parentElement;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  let name = selectModel(canvas.dataset.model),
    previous = null;
  let t = 0,
    w = 0,
    h = 0,
    scale = 1,
    aimX = 0,
    aimY = 0,
    x = 0,
    y = 0,
    lift = 0,
    over = 0,
    fade = 1;
  let loop;
  const abort = new AbortController();
  const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: abort.signal });
  const dark = () => document.documentElement.dataset.theme === 'dark';
  const home = canvas.hasAttribute('data-illustration-main');
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    scale = Math.min(rich() ? 2 : 1.5, Math.max(devicePixelRatio || 1, 1.35));
    canvas.width = Math.ceil(w * scale);
    canvas.height = Math.ceil(h * scale);
  }
  function renderModel(type, visibility, direction) {
    if (visibility <= 0) return;
    const book = type === 'book';
    const step = 1 - visibility;
    const frame = {
      w,
      h,
      yaw:
        (book ? 0.425 : type === 'sentinel' ? 0.91 : 0.735) +
        0.104 * sin(0.41 * t) +
        x * (home ? 0.34 : 0.27) +
        step * 0.28 * direction,
      pitch:
        (book ? 0.633 : type === 'sentinel' ? 0.424 : 0.545) +
        0.053 * cos(0.59 * t) +
        y * 0.21 +
        step * 0.073,
      size: (home ? 0.994 : 0.955) * (1 - 0.18 * step),
      dy: (book ? 0.16 : -0.066) + step * 0.27,
      focal: 10,
      time: t,
      lift,
      dark: dark(),
      agent: area.classList.contains('agent'),
    };
    ctx.save();
    ctx.globalAlpha = visibility;
    models[type](studio(ctx, frame), frame);
    ctx.restore();
  }
  function paint(dt) {
    if (!w || !h) return;
    const moving = rich();
    if (moving) t += dt * 0.001;
    const step = moving ? 1 - Math.exp(-dt * 0.007) : 1;
    x = mix(x, moving ? aimX : 0, step);
    y = mix(y, moving ? aimY : 0, step);
    lift = mix(lift, moving ? over : 0, step);
    fade = !moving ? 1 : clamp(fade + dt / 535);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (home) wind(ctx, w, h, t, dark(), 0.6, 0.42);
    if (name !== 'book') pool(ctx, w * 0.5, h * 0.84, Math.min(w, h) * 0.31, t, dark(), 0.61);
    if (previous && fade < 0.44) renderModel(previous, 1 - (fade / 0.44) ** 2, -1);
    else previous = null;
    const rise = clamp((fade - 0.31) / 0.69);
    renderModel(name, 1 - (1 - rise) ** 3, 1);
  }

  listen(area, 'pointermove', (e) => {
    if (!rich() || e.pointerType === 'touch') return;
    const bounds = area.getBoundingClientRect();
    aimX = clamp(((e.clientX - bounds.left) / bounds.width) * 2 - 1, -1, 1);
    aimY = clamp(((e.clientY - bounds.top) / bounds.height) * 2 - 1, -1, 1);
    over = 1;
    loop.wake();
  });
  listen(area, 'pointerleave', () => {
    aimX = aimY = over = 0;
    loop.wake();
  });
  listen(canvas, 'studio-model', (e) => {
    if (!Object.hasOwn(models, selectModel(e.detail))) return;
    previous = name;
    name = selectModel(e.detail);
    fade = rich() ? 0 : 1;
    canvas.dataset.model = e.detail;
    loop.paint();
  });
  loop = viewport(canvas, paint, {
    resize,
    fps: () => (fade < 1 ? 50 : over ? 36 : 22),
    active: () => rich() || fade < 1,
  });
  return () => {
    abort.abort();
    loop.disconnect();
  };
}

export function illustrations(root) {
  const dispose = [...root.querySelectorAll('canvas[data-model]')].map(instrument);
  return () => dispose.forEach((fn) => fn());
}
