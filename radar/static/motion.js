// Motion shared by WebGL, Canvas and the reading UI. A stopped scene uses no timers.
export const mode = () => document.documentElement.dataset.motion || 'full';
export const reduced = () => mode() === 'still';
export const rich = () => mode() === 'full';
export const ease = 'cubic-bezier(.18,.8,.18,1)';
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const mix = (a, b, t) => a + (b - a) * t;
export function tween(node, frames, duration = 300, delay = 0) {
  if (!node?.animate || reduced() || document.hidden) return null;
  return node.animate(frames, {
    duration: rich() ? duration : Math.min(duration, 180),
    delay: rich() ? delay : 0,
    easing: ease,
    fill: 'backwards',
  });
}

// A single lifecycle for each illustration. Frames can be requested for input even
// when autoplay is off, e.g. to rotate, zoom or redraw after a theme change.
export function viewport(host, render, { fps = 30, active = () => true, resize, margin = '0px' } = {}) {
  let frame = 0,
    last = 0,
    onscreen = false,
    disposed = false,
    elapsed = 0;
  const drawer = document.querySelector('#drawer'),
    sky = document.querySelector('#skybox');
  const allowed = () =>
    !disposed &&
    onscreen &&
    !document.hidden &&
    (!drawer?.open || drawer.contains(host)) &&
    (!sky?.open || sky.contains(host));
  const running = () => allowed() && active();
  function tick(now) {
    frame = 0;
    if (!running()) {
      last = 0;
      return;
    }
    const dt = last ? now - last : 0;
    const cap = typeof fps === 'function' ? fps() : fps;
    if (!last || dt >= 1000 / cap - 1) {
      last = now;
      const delta = Math.min(80, dt);
      elapsed += delta;
      render(delta, elapsed);
    }
    if (running()) frame = requestAnimationFrame(tick);
    else last = 0;
  }
  function wake() {
    if (disposed) return;
    if (running()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      if (frame) cancelAnimationFrame(frame);
      last = frame = 0;
    }
  }
  function refresh() {
    if (disposed) return;
    if (host.isConnected && host.clientWidth > 0 && host.clientHeight > 0) {
      resize?.();
      render(0, elapsed);
    }
    wake();
  }
  const io = new IntersectionObserver(
    (entries) => {
      onscreen = entries[entries.length - 1].isIntersecting;
      wake();
    },
    { rootMargin: margin },
  );
  io.observe(host);
  const ro = new ResizeObserver(refresh);
  ro.observe(host);
  const themes = new MutationObserver(refresh);
  themes.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-motion'],
  });
  const dialogs = new MutationObserver(wake);
  document
    .querySelectorAll('dialog')
    .forEach((node) => dialogs.observe(node, { attributes: true, attributeFilter: ['open'] }));
  document.addEventListener('visibilitychange', wake);
  refresh();
  return {
    refresh,
    wake,
    paint: () => {
      if (!disposed) render(0, elapsed);
      wake();
    },
    disconnect() {
      disposed = true;
      cancelAnimationFrame(frame);
      io.disconnect();
      ro.disconnect();
      themes.disconnect();
      dialogs.disconnect();
      document.removeEventListener('visibilitychange', wake);
    },
  };
}
