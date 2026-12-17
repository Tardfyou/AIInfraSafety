// Perspective projection of two topic spirals. Fine particles trace the axes;
// each raised marker is one real entry, and its angle is stable across redraws.
export function orbit(wrap, topics, records) {
  const panel = wrap.closest('.orbit-panel');
  const canvas = wrap.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const nodes = [...wrap.querySelectorAll('[data-node]')];
  const pause = panel.querySelector('[data-do=pause]');
  const ticker = panel.querySelector('#scan-title');
  const meta = panel.querySelector('#scan-meta');
  const names = { paper: '论文', news: '动态', advisory: '公告' };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduce.matches || localStorage.getItem('orbit') === 'paused';
  let width, height, radius, cx, cy, colors, anchors, ink, bg;
  let rot = 0,
    tilt = 0.62,
    visible = false,
    disposed = false,
    frameID = 0,
    last = 0,
    drag = null;
  let pick = 0,
    hover = -1,
    elapsed = 0,
    points = [],
    frozen = false;
  const TAU = 2 * Math.PI;
  const cos = Math.cos,
    sin = Math.sin;
  const spread = (v) => Math.min(1, Math.max(0, v));
  const key = (n) => parseInt(n.id.slice(0, 8), 16);
  const category = (n) => (n.track === 'infra' ? 1 : n.track === 'agent' ? 0 : key(n) % 2);
  // Stratify the preview queue to avoid a batch of advisories crowding out papers.
  const queues = new Map();
  for (const [idx, n] of records.entries()) {
    const k = n.kind + n.track;
    if (!queues.has(k)) queues.set(k, []);
    queues.get(k).push(idx);
  }
  const sequence = [];
  while (sequence.length < records.length) {
    for (const queue of queues.values()) if (queue.length) sequence.push(queue.shift());
  }
  const selected = () => (hover < 0 ? sequence[pick] : hover);
  function preview() {
    const row = records[selected()];
    if (!row || ticker.dataset.open === row.id) return;
    ticker.dataset.open = row.id;
    ticker.title = row.title;
    ticker.textContent = row.title;
    meta.textContent = names[row.kind] + ' · ' + row.source;
  }
  // Link the five editorial picks with their position in the same time window.
  function focusStory(e) {
    const headline = e.target.closest('.hot-link');
    if (!headline || paused) return;
    hover = records.findIndex((n) => n.id === headline.dataset.open);
    preview();
    draw();
  }
  function unfocusStory(e) {
    if (!e.target.closest('.hot-link') || paused) return;
    hover = -1;
    preview();
    draw();
  }
  const hero = panel.closest('.hero');
  hero.addEventListener('pointerover', focusStory);
  hero.addEventListener('pointerout', unfocusStory);
  hero.addEventListener('focusin', focusStory);
  hero.addEventListener('focusout', unfocusStory);
  function step(dir) {
    if (!sequence.length) return;
    pick = (pick + dir + sequence.length) % sequence.length;
    elapsed = 0;
    hover = -1;
    preview();
    draw();
  }
  panel
    .querySelectorAll('[data-scan]')
    .forEach((btn) => (btn.onclick = () => step(Number(btn.dataset.scan))));
  panel.querySelector('.scan').onmouseenter = () => {
    frozen = true;
  };
  panel.querySelector('.scan').onmouseleave = () => {
    frozen = false;
  };

  let seed = 123456;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const noise = () => rand() + rand() + rand() - 1.5;
  function spiral(arm, r) {
    return arm * Math.PI - 0.34 + (1 - r) * 4.27;
  }
  function world(arm, r, da = 0, dr = 0) {
    const a = spiral(arm, r) + da;
    return [(r + dr) * cos(a), (r + dr) * sin(a)];
  }
  const arms = [0, 1].map((arm) => {
    const items = records
      .map((r, i) => i)
      .filter((i) => category(records[i]) === arm)
      .sort((a, b) => key(records[a]) - key(records[b]));
    const pins = items.map((i, j) => {
      const r = 0.155 + (0.832 * (0.5 + j)) / items.length;
      const [x, z] = world(arm, r, noise() * 0.18, noise() * 0.095);
      const h = 0.036 + (key(records[i]) % 31) / 215;
      return { i, x, z, h };
    });
    // Decoration has no quantitative meaning; only the pins can be selected.
    const dust = Array.from({ length: 1350 }, () => {
      const r = 0.06 + 0.95 * rand();
      const [x, z] = world(arm, r, noise() * 0.105, noise() * 0.068);
      return [x, z, rand() * 0.019, rand() * 0.72 + 0.28, rand() * 0.46 + 0.12];
    });
    return { items, pins, dust };
  });
  function resize() {
    const scale = Math.min(devicePixelRatio || 1, 2);
    width = wrap.clientWidth;
    height = wrap.clientHeight;
    canvas.width = width * scale;
    canvas.height = height * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    cx = width * 0.5;
    cy = height * 0.54;
    radius = Math.min(width * 0.39, height * 0.629);
    const dark = document.documentElement.dataset.theme === 'dark';
    ink = dark ? '#cbcbc7' : '#857e70';
    bg = dark ? '#20211f' : '#fbfaf7';
    colors = dark ? ['#ff886a', '#54d0be'] : ['#c94421', '#078578'];
    const bounds = canvas.getBoundingClientRect();
    anchors = nodes.map((node, i) => {
      const rect = node.getBoundingClientRect();
      return [
        i < 3 ? rect.right - bounds.left : rect.left - bounds.left,
        rect.top + rect.height / 2 - bounds.top,
        getComputedStyle(node).color,
      ];
    });
    draw();
  }
  const path = (arr, color, alpha, lineWidth = 1) => {
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    for (const p of arr) ctx.lineTo(p[0], p[1]);
    ctx.stroke();
  };
  const dot = (p, r, color, alpha = 1) => {
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(p[0], p[1], r, 0, TAU);
    ctx.fill();
  };
  const ring = (p, r, color, alpha = 1, w = 1) => {
    ctx.strokeStyle = color;
    ctx.globalAlpha = alpha;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(p[0], p[1], r, 0, TAU);
    ctx.stroke();
  };
  function draw() {
    if (!width || !height || disposed) return;
    ctx.clearRect(0, 0, width, height);
    const c = cos(rot),
      s = sin(rot),
      rise = sin(tilt),
      fall = cos(tilt);
    const project = (x, z, h = 0) => {
      const side = x * c - z * s,
        depth = x * s + z * c;
      const k = 1 / (1 - depth * 0.064);
      const a = side * k,
        b = (depth * rise - h * fall) * k;
      return [cx + radius * (0.986 * a + 0.165 * b), cy + radius * (0.986 * b - 0.165 * a), depth];
    };
    const pole = (a, r) => project(r * cos(a), r * sin(a));
    const ellipse = (r, color, alpha, weight) =>
      path(
        Array.from({ length: 129 }, (_, j) => pole((TAU * j) / 128, r)),
        color,
        alpha,
        weight,
      );
    for (let i = 1; i < 7; i++) {
      if (i % 2) ctx.setLineDash([2, 3]);
      ellipse(i * 0.179, ink, i === 6 ? 0.4 : 0.2, 0.75);
      ctx.setLineDash([]);
    }
    for (let j = 0; j < 144; j++) {
      const a = (j / 144) * TAU;
      if (!(j % 12)) path([pole(a, 0.15), pole(a, 1.075)], ink, 0.15, 0.6);
      path([pole(a, 1.1), pole(a, j % 6 ? 1.119 : 1.146)], ink, j % 6 ? 0.26 : 0.45, 0.79);
    }

    points = [];
    arms.forEach(({ pins, dust, items }, arm) => {
      if (!items.length) return;
      const color = colors[arm];
      for (const shift of [-0.036, 0, 0.036]) {
        const band = Array.from({ length: 150 }, (_, i) =>
          project(...world(arm, 0.062 + i * 0.00628, 0, shift)),
        );
        path(band, color, shift === 0 ? 0.46 : 0.2, shift === 0 ? 0.92 : 0.56);
      }
      ctx.fillStyle = color;
      for (const [x, z, y, r, a] of dust) {
        const p = project(x, z, y);
        ctx.globalAlpha = a;
        ctx.fillRect(p[0] - r, p[1] - r, r * 1.65, r * 1.65);
      }
      for (const p of pins) {
        const base = project(p.x, p.z);
        const peak = project(p.x, p.z, p.h);
        points.push({ base, peak, i: p.i, color });
      }
    });
    points.sort((a, b) => a.peak[2] - b.peak[2]);
    const current = selected();
    for (const { i, base, peak, color } of points) {
      const front = spread(0.51 + peak[2] * 0.54);
      const a = 0.38 + 0.49 * front;
      const r = (1.5 + front * 1.1) * Math.min(1, width / 460);
      path([base, peak], color, a * 0.66, 0.9);
      dot(base, 1.24, color, 0.85);
      if (records[i].kind === 'paper') {
        dot(peak, r, bg, 0.96);
        ring(peak, r, color, a, 1.05);
      } else dot(peak, r, color, a);
      if (records[i].kind === 'advisory') ring(peak, r + 1.9, color, a * 0.67, 0.75);
    }
    anchors.forEach(([x, y, color], j) => {
      const side = j < 3 ? -1 : 1;
      const tx = cx + side * radius * (j % 3 === 1 ? 0.71 : 0.54);
      const ty = cy + [-0.53, -0.08, 0.38][j % 3] * radius;
      const score = (p) => Math.hypot(tx - p.peak[0], ty - p.peak[1]);
      const matches = points.filter((p) => records[p.i].tags.includes(topics[j].label));
      const node = matches.sort((a, b) => score(a) - score(b))[0];
      if (!node) return;
      const [px, py] = node.peak;
      const bent = Math.max(8, Math.min(Math.abs(px - x) * 0.45, width * 0.12));
      path(
        [
          [x - side * 3, y],
          [x - side * bent, y],
          [px, py],
        ],
        color,
        0.44,
        0.85,
      );
      dot(node.peak, 6.5, color, 0.13);
      ring(node.peak, 4, color, 0.7, 0.9);
      dot(node.peak, 2.3, color, 0.85);
    });
    const active = points.find((p) => p.i === current);
    if (active) {
      const { peak, color, base } = active;
      path([base, peak], color, 1, 1.6);
      dot(peak, 11, color, 0.14);
      ring(peak, 8, color, 0.85, 1);
      dot(peak, 5.5, bg);
      dot(peak, 3.8, color);
    }
    ctx.globalAlpha = 1;
  }
  function nearest(e) {
    const rect = canvas.getBoundingClientRect();
    let distance = 12,
      found = -1;
    for (const p of points) {
      const d = Math.hypot(e.clientX - rect.left - p.peak[0], e.clientY - rect.top - p.peak[1]);
      if (d < distance) {
        distance = d;
        found = p.i;
      }
    }
    return found;
  }
  function frame(t) {
    frameID = 0;
    if (disposed || !visible || document.hidden || paused || drag) return;
    if (t - last >= 55) {
      const dt = Math.min(85, t - last);
      last = t;
      if (hover < 0 && !frozen && !panel.contains(document.activeElement)) {
        rot += dt * 0.000035;
        elapsed += dt;
        if (elapsed > 8200) step(1);
        else draw();
      }
    }
    frameID = requestAnimationFrame(frame);
  }
  function refresh() {
    if (!frameID && !disposed) frameID = requestAnimationFrame(frame);
    pause.classList.toggle('paused', paused);
    pause.setAttribute('aria-label', paused ? '播放星图动效' : '暂停星图动效');
    pause.title = pause.getAttribute('aria-label');
    draw();
  }
  pause.onclick = () => {
    paused = !paused;
    pause.blur();
    localStorage.setItem('orbit', paused ? 'paused' : 'play');
    refresh();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, rot, tilt };
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      rot = drag.rot + (e.clientX - drag.x) * 0.011;
      tilt = Math.min(0.88, Math.max(0.25, drag.tilt + (e.clientY - drag.y) * 0.005));
      draw();
    } else {
      const index = nearest(e);
      if (index === hover) return;
      hover = index;
      canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab';
      preview();
      draw();
    }
  };
  canvas.onpointerup = (e) => {
    if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) {
      const n = nearest(e);
      if (n >= 0) {
        hover = n;
        preview();
        ticker.click();
      }
    }
    drag = null;
    refresh();
  };
  canvas.onlostpointercapture = () => {
    drag = null;
    refresh();
  };
  canvas.onpointerleave = () => {
    hover = -1;
    preview();
    draw();
  };
  const io = new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
    refresh();
  });
  const ro = new ResizeObserver(resize),
    mo = new MutationObserver(resize);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  const visibility = () => {
    if (document.hidden) elapsed = 0;
    refresh();
  };
  document.addEventListener('visibilitychange', visibility);
  ro.observe(wrap);
  io.observe(wrap);
  preview();
  resize();
  refresh();
  return () => {
    disposed = true;
    cancelAnimationFrame(frameID);
    ro.disconnect();
    io.disconnect();
    mo.disconnect();
    hero.removeEventListener('pointerover', focusStory);
    hero.removeEventListener('pointerout', unfocusStory);
    hero.removeEventListener('focusin', focusStory);
    hero.removeEventListener('focusout', unfocusStory);
    document.removeEventListener('visibilitychange', visibility);
  };
}
