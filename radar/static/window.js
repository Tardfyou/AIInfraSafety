// Native-like window controls stay within this site. Closing the reading surface
// never signs the reader out or closes their browser tab.
import { rich, tween } from './motion.js';
const $ = (s) => document.querySelector(s);
const desktop = matchMedia('(min-width:981px)');
export const readingTop = () => (desktop.matches ? $('#stage').scrollTop : window.scrollY);
export function scrollReading(top) {
  (desktop.matches ? $('#stage') : window).scrollTo({ top, behavior: 'instant' });
}
export function setupWindow() {
  const frame = $('.shell');
  const stage = $('#stage');
  const lights = $('.traffic');
  const rest = $('#rest');
  const back = $('[data-window=back]');
  const forward = $('[data-window=forward]');
  const zoom = $('[data-window=zoom]');
  const historyApi = window.navigation;
  let compact = localStorage.getItem('infra-sidebar') === 'hidden';
  let maximized = localStorage.getItem('infra-window') === 'large';
  let trail = [location.hash],
    pos = 0;
  function update() {
    const hidden = compact && desktop.matches;
    document.body.classList.toggle('no-sidebar', hidden);
    document.body.classList.toggle('maximized', maximized && desktop.matches);
    const slot = $(hidden ? '#traffic-slot' : '.window-cap');
    if (lights.parentElement !== slot) slot.prepend(lights);
    zoom.title = maximized ? '还原窗口' : '放大窗口';
    zoom.setAttribute('aria-label', zoom.title);
    zoom.setAttribute('aria-pressed', String(maximized));
    stage.classList.toggle('scrolled', stage.scrollTop > 3);
  }
  function traversal(offset) {
    if (historyApi?.currentEntry) {
      const item = historyApi.entries()[historyApi.currentEntry.index + offset];
      return !!item?.sameDocument;
    }
    return pos + offset >= 0 && pos + offset < trail.length;
  }
  function syncHistory() {
    back.disabled = !traversal(-1);
    forward.disabled = !traversal(1);
  }
  function changed() {
    if (rest.open) rest.close();
    if (!historyApi?.currentEntry) {
      if (trail[pos - 1] === location.hash) pos--;
      else if (trail[pos + 1] === location.hash) pos++;
      else if (trail[pos] !== location.hash) {
        trail.splice(++pos, trail.length, location.hash);
      }
    }
    syncHistory();
  }
  historyApi?.addEventListener('currententrychange', syncHistory);
  window.addEventListener('hashchange', changed);
  stage.addEventListener('scroll', () => stage.classList.toggle('scrolled', stage.scrollTop > 3), {
    passive: true,
  });
  desktop.addEventListener('change', () => {
    const old = desktop.matches ? window.scrollY : stage.scrollTop;
    if (!desktop.matches && rest.open) rest.close();
    update();
    scrollReading(old);
  });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-window]');
    if (!el) return;
    const action = el.dataset.window;
    if (action === 'side') {
      compact = !compact;
      localStorage.setItem('infra-sidebar', compact ? 'hidden' : 'visible');
      update();
      const opening = !compact;
      const focus = $(opening ? '.side-toggle' : '.toolbar-nav [data-window=side]');
      focus.focus({ preventScroll: true });
      if (rich())
        tween(
          opening ? $('#side') : $('#topbar'),
          [
            { opacity: 0.38, transform: 'translateX(-12px)' },
            { opacity: 1, transform: 'none' },
          ],
          235,
        );
    }
    if (action === 'back' && !back.disabled) history.back();
    if (action === 'forward' && !forward.disabled) history.forward();
    if (action === 'zoom') {
      maximized = !maximized;
      localStorage.setItem('infra-window', maximized ? 'large' : 'standard');
      update();
      if (rich()) tween(frame, [{ scale: maximized ? '.988' : '1.009' }, { scale: 1 }], 240);
    }
    if (action === 'mini' || action === 'close') {
      rest.dataset.rest = action;
      rest.querySelector('small').textContent = action === 'mini' ? '还原窗口' : '重新打开阅读站';
      rest.showModal();
      document.body.classList.add('resting');
      tween(
        rest.querySelector('button'),
        [
          { opacity: 0, translate: '0 14px' },
          { opacity: 1, translate: '0 0' },
        ],
        245,
      );
    }
    if (action === 'open') rest.close();
  });
  rest.addEventListener('close', () => {
    document.body.classList.remove('resting');
    tween(
      frame,
      [
        { opacity: 0.24, scale: '.985' },
        { opacity: 1, scale: 1 },
      ],
      245,
    );
  });
  document.addEventListener(
    'keydown',
    (e) => {
      if (rest.open) {
        e.stopImmediatePropagation();
        return;
      }
      if (!desktop.matches || document.querySelector('dialog[open]') || e.isComposing) return;
      if ((e.ctrlKey || e.metaKey) && e.key === '\\') {
        e.preventDefault();
        $(compact ? '.toolbar-nav [data-window=side]' : '.side-toggle').click();
      }
    },
    true,
  );
  update();
  syncHistory();
}
