// Motion shared by WebGL, Canvas and the reading UI. A stopped scene uses no timers.
export const mode = () => document.documentElement.dataset.motion || 'full';
export const reduced = () => mode() === 'still';
export const rich = () => mode() === 'full';
export const ease = 'cubic-bezier(.22,.72,.22,1)';
export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const mix = (a, b, t) => a + (b - a) * t;
let pageWebGL;
// On some engines an offscreen worker still exposes WebGL when the document
// cannot use it. Probe once on this page before choosing a rendering path.
export function hasPageWebGL2() {
  if (pageWebGL !== undefined) return pageWebGL;
  const test = document.createElement('canvas');
  test.width = test.height = 1;
  try {
    const gl = test.getContext('webgl2', { powerPreference: 'low-power' });
    pageWebGL = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    pageWebGL = false;
  }
  return pageWebGL;
}
// Some WebKit builds expose canvas transfer but only support 2D offscreen.
// Probe a disposable surface before giving up control of the visible canvas.
let offscreenGL;
export function canRenderOffscreen() {
  if (offscreenGL !== undefined) return offscreenGL;
  offscreenGL = false;
  if (!window.Worker || !window.OffscreenCanvas || !hasPageWebGL2()) return false;
  try {
    const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { powerPreference: 'low-power' });
    offscreenGL = !!gl;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    return false;
  }
  return offscreenGL;
}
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
    sky = document.querySelector('#skybox'),
    rest = document.querySelector('#rest'),
    landscape = document.querySelector('#landscape'),
    picker = document.querySelector('#scene-picker');
  const allowed = () =>
    !disposed &&
    onscreen &&
    !document.hidden &&
    !rest?.open &&
    !picker?.open &&
    (!landscape?.open || landscape.contains(host)) &&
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

// A soft-edged daylight transition. The new theme is applied in a single step;
// unsupported browsers, lightweight mode and reduced motion need no animation.
let curtain;
export function switchTheme(change, button) {
  if (!document.startViewTransition || !rich() || document.hidden || !button) {
    change();
    return;
  }
  const rect = button.getBoundingClientRect(),
    root = document.documentElement;
  const x = rect.x + rect.width * 0.5,
    y = rect.y + rect.height * 0.5;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  curtain?.skipTransition();
  const vt = document.startViewTransition(change);
  curtain = vt;
  vt.ready
    .then(() => {
      if (!rich() || curtain !== vt) return;
      root.style.setProperty('--wash-source', x + 'px ' + y + 'px');
      const canMask =
        CSS.registerProperty && CSS.supports('mask-image', 'radial-gradient(white,transparent)');
      const frames = canMask
        ? { '--wash-radius': ['0px', Math.ceil(r + 150) + 'px'] }
        : { opacity: [0.1, 1] };
      root.animate(frames, {
        duration: canMask ? 560 : 270,
        easing: ease,
        pseudoElement: '::view-transition-new(root)',
      });
    })
    .catch(() => {});
  vt.finished
    .finally(() => {
      if (curtain === vt) {
        root.style.removeProperty('--wash-source');
        curtain = null;
      }
    })
    .catch(() => {});
}
