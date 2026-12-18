// Animated tracers reuse the exact SVG curves. Their number and speed are decorative.
// The underlying ribbons and chart points remain stationary and keep their own links.
import { clamp, reduced, rich, viewport } from './motion.js';
import { icon } from './icons.js';

const samples = 72;

function sample(path, index) {
  const length = path.getTotalLength();
  const values = Array.from({ length: samples + 1 }, (_, k) => path.getPointAtLength((length * k) / samples));
  return { path, index, values, link: path.closest('.stream-path'), phase: (index * 0.618 + 0.14) % 1 };
}

export function currents(view) {
  const spec = {
    home: ['.streams', '.density .trace'],
    hot: ['.streams-graph', '.stream-path .thread'],
    about: ['.sources-wave', '.source-art path:nth-child(3n+1)'],
    daily: ['.masthead', '.edition-art path:nth-child(6n+2)'],
  }[view];
  if (!spec) return () => {};
  const container = document.querySelector(spec[0]);
  if (!container) return () => {};
  const lines = Array.from(container.querySelectorAll(spec[1]), sample);
  if (!lines.length) return () => {};
  const canvas = document.createElement('canvas');
  canvas.className = 'ribbon-lights';
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const toggle = container.closest('.stream-panel')?.querySelector('[data-current]');
  let paused = !!toggle && localStorage.getItem('infra-current') === 'paused';
  const enabled = () => !reduced() && !paused && (view === 'hot' || rich());
  let width = 0,
    height = 0;
  container.append(canvas);
  function layout() {
    const bounds = container.getBoundingClientRect();
    width = container.clientWidth;
    height = container.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const w = Math.round(width * ratio),
      h = Math.round(height * ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    for (const line of lines) {
      const svg = line.path.ownerSVGElement;
      const vb = svg.viewBox.baseVal;
      const rect = svg.getBoundingClientRect();
      const dx = rect.left - bounds.left - container.clientLeft,
        dy = rect.top - bounds.top - container.clientTop;
      line.points = line.values.map((p) => [
        dx + (rect.width * p.x) / vb.width,
        dy + (rect.height * p.y) / vb.height,
      ]);
      line.span = rect.width;
      line.color =
        view === 'daily'
          ? getComputedStyle(container)
              .getPropertyValue(line.index % 2 ? '--blue' : '--accent')
              .trim()
          : getComputedStyle(line.path).stroke;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }
  function point(line, t) {
    const x = clamp(t) * samples;
    const i = Math.min(Math.floor(x), samples - 1);
    const a = line.points[i],
      b = line.points[i + 1];
    const k = x - i;
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  }
  function draw(line, t, opacity, highlight) {
    const trail = clamp((highlight ? 94 : 54) / line.span, 0.04, 0.19);
    const level = opacity * clamp(12 * t) * clamp(13 * (1 - t));
    if (!level) return;
    const p = point(line, t),
      start = point(line, t - trail);
    ctx.strokeStyle = line.color;
    ctx.fillStyle = line.color;
    let prev = start;
    for (let k = 1; k <= 9; k++) {
      const f = k / 9,
        pt = point(line, t - trail * (1 - f));
      ctx.globalAlpha = level * f * 0.91;
      ctx.lineWidth = (highlight ? 2.75 : 1.65) * (0.36 + f * 0.64);
      ctx.beginPath();
      ctx.moveTo(...prev);
      ctx.lineTo(...pt);
      ctx.stroke();
      prev = pt;
    }
    if (!line.link) return;
    const r = highlight ? 3.5 : 2.35;
    ctx.globalAlpha = level * 0.18;
    ctx.beginPath();
    ctx.arc(...p, r * 2.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = level;
    ctx.beginPath();
    ctx.arc(...p, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(...p, r * 0.43, 0, Math.PI * 2);
    ctx.fill();
  }
  function render(dt, clock) {
    ctx.clearRect(0, 0, width, height);
    if (!enabled()) return;
    const tracking = container.classList.contains('is-hovered');
    for (const line of lines) {
      if (!line.span) continue;
      const match = line.link?.classList.contains('matched');
      const emphasis = tracking && !match ? 0.1 : line.link ? 1 : 0.62;
      const n = line.link ? clamp(Math.round(line.span / 294), 1, 4) : view === 'home' ? 2 : 1;
      const speed = (rich() ? 1 : 0.6) * (view === 'home' ? 0.72 : 1) * (0.93 + (line.index % 5) * 0.066);
      const travel = clamp(line.span / 153, 2.55, 8.1);
      const cursor = ((clock * 0.001 * speed) / travel + line.phase) % 1;
      for (let j = 0; j < n; j++) draw(line, (cursor + j / n) % 1, emphasis, match);
    }
    ctx.globalAlpha = 1;
  }
  function controls() {
    container.classList.toggle('lit', enabled());
    if (!toggle) return;
    toggle.disabled = reduced();
    toggle.setAttribute('aria-pressed', String(!enabled()));
    toggle.title = reduced() ? '已按系统或阅读偏好停用动效' : paused ? '播放流线动效' : '暂停流线动效';
    toggle.setAttribute('aria-label', toggle.title);
    toggle.innerHTML = icon(enabled() ? 'pause' : 'play', 15);
  }
  controls();
  const loop = viewport(container, render, {
    active: enabled,
    resize: layout,
    fps: () => (view === 'hot' && rich() ? 30 : 18),
  });
  const update = () => {
    controls();
    loop.refresh();
  };
  window.addEventListener('reader-motion', update);
  if (toggle)
    toggle.onclick = () => {
      paused = !paused;
      localStorage.setItem('infra-current', paused ? 'paused' : 'live');
      update();
    };
  return () => {
    window.removeEventListener('reader-motion', update);
    loop.disconnect();
    canvas.remove();
  };
}
