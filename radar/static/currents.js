// Animated tracers reuse the exact SVG curves. Their number and speed are decorative.
// The underlying ribbons and chart points remain stationary and keep their own links.
import { clamp, reduced, rich, viewport } from './motion.js';
import { icon } from './icons.js';

const samples = 72;

function sample(path, index) {
  const length = path.getTotalLength();
  const values = Array.from({ length: samples + 1 }, (_, k) => path.getPointAtLength((length * k) / samples));
  return {
    path,
    index,
    values,
    link: path.closest('.stream-path'),
    cursor: (index * 0.619 + 0.14) % 1,
    opacity: 0.8,
    level: 0,
  };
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
      line.band = line.link
        ? ((line.link.querySelector('.braid').getBBox().height -
            Math.abs(line.values[0].y - line.values.at(-1).y)) *
            rect.height) /
          vb.height
        : 0;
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
  function draw(line, t, opacity, intensity) {
    const reach = clamp((96 + 42 * intensity) / line.span, 0.04, 0.26);
    const light = opacity * clamp(14 * t) * clamp(12 * (1 - t));
    if (!light) return;
    const head = point(line, t),
      tail = point(line, t - reach);
    const ink = ctx.createLinearGradient(...tail, ...head);
    ink.addColorStop(0, 'transparent');
    ink.addColorStop(0.72, line.color);
    ink.addColorStop(1, line.color);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.2 + 0.8 * intensity;
    ctx.globalAlpha = light * 0.74;
    ctx.beginPath();
    ctx.moveTo(...tail);
    for (let k = 1; k <= 12; k++) ctx.lineTo(...point(line, t - reach * (1 - k / 12)));
    ctx.stroke();
    if (!line.link) return;
    // A narrow highlight inside the existing flow band preserves its width.
    if (line.band > 3) {
      ctx.globalAlpha = light * (0.2 + 0.12 * intensity);
      ctx.lineWidth = Math.min(line.band * 0.68, 9);
      ctx.stroke();
    }
    const r = 1.92 + intensity * 1.27;
    ctx.fillStyle = line.color;
    ctx.globalAlpha = light * 0.18;
    ctx.beginPath();
    ctx.arc(...head, r * 2.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = light;
    ctx.beginPath();
    ctx.arc(...head, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(head[0] - 0.13 * r, head[1] - 0.14 * r, r * 0.47, 0, Math.PI * 2);
    ctx.fill();
  }
  function render(dt) {
    ctx.clearRect(0, 0, width, height);
    if (!enabled()) return;
    const tracking = container.classList.contains('is-hovered');
    const k = 1 - Math.exp(-dt / 145);
    for (const line of lines) {
      if (!line.span) continue;
      const match = line.link?.classList.contains('matched');
      const focus = match ? 1 : 0;
      line.level += (focus - line.level) * k;
      const power = tracking && !match ? 0.08 : line.link ? 0.97 : 0.49;
      line.opacity += (power - line.opacity) * k;
      const count = line.link ? clamp(Math.round(line.span / 370), 1, 3) : view === 'home' ? 2 : 1;
      const speed = (rich() ? 1 : 0.66) * (view === 'home' ? 0.76 : 1) * (0.84 + (line.index % 5) * 0.073);
      const seconds = clamp(line.span / 116, 3.2, 10.3);
      line.cursor = (line.cursor + (dt * 0.001 * speed * (1 + 0.46 * line.level)) / seconds) % 1;
      for (let j = 0; j < count; j++) draw(line, (line.cursor + j / count) % 1, line.opacity, line.level);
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
