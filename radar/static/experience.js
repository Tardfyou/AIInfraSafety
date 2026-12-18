// Motion is triggered by changes in meaning (navigation, disclosure, saved state).
// Background refreshes leave the visible page in place.
import { clamp, ease, tween, reduced, rich } from './motion.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));
let curtain;

export function enterPage(view) {
  if (reduced()) return;
  const root = $('#content');
  const height = innerHeight;
  const heading = innerWidth < 981 ? $('#mobile-heading') : $('#heading');
  tween(
    heading,
    [
      { opacity: 0.3, transform: 'translateY(-4px)' },
      { opacity: 1, transform: 'none' },
    ],
    270,
  );
  if (!rich()) {
    tween(root, [{ opacity: 0.7 }, { opacity: 1 }], 140);
    return;
  }
  if (view === 'home') {
    tween(
      $('.orbit-panel'),
      [
        { opacity: 0.2, transform: 'scale(.987)' },
        { opacity: 1, transform: 'none' },
      ],
      490,
    );
    tween(
      $('.hot-panel'),
      [
        { opacity: 0.55, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      380,
    );
    $$('.hot-panel li').forEach((row, i) => {
      tween(
        row,
        [
          { opacity: 0.3, transform: 'translateX(-8px)' },
          { opacity: 1, transform: 'none' },
        ],
        360,
        36 * i,
      );
      tween(
        row.querySelector('.spark-stroke'),
        [
          { strokeDasharray: '1 1', strokeDashoffset: 1 },
          { strokeDasharray: '1 1', strokeDashoffset: 0 },
        ],
        650,
        60 * i,
      );
    });
    tween(
      $('.flow .streams'),
      [
        { opacity: 0.2, clipPath: 'inset(0 90% 0 0)' },
        { opacity: 1, clipPath: 'inset(0 0% 0 0)' },
      ],
      650,
      80,
    );
    return;
  }
  const entries = root.querySelectorAll(
    '.work-lead,.activity,.deck-call,.work-box,.desk-plan,.study-lead,.path-intro,.plan-intro,.chapter,.plan-tile,.path-card,.pick,.report,.review-one,.compare-box,.paper-chart,.library-side,.item,.source-overview,.source-table,.shelf-heading,.blank-state,.watch-body',
  );
  let n = 0;
  const shown = [];
  for (const el of entries) {
    if (n === 13) break;
    const r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > height + 60 || shown.some((node) => node.contains(el))) continue;
    shown.push(el);
    n++;
  }
  if (shown.length === 0) tween(root, [{ opacity: 0.55 }, { opacity: 1 }], 190);
  for (const [i, el] of shown.entries()) {
    tween(
      el,
      [
        { opacity: 0.4, transform: 'translateY(9px)' },
        { opacity: 1, transform: 'none' },
      ],
      370,
      Math.min(i * 36, 190),
    );
  }
  if (view === 'papers')
    $$('.paper-bars svg').forEach((bar, i) =>
      tween(bar, [{ transform: 'scaleY(.05)' }, { transform: 'none' }], 410, 24 * i),
    );
  if (view === 'hot')
    tween(
      $('.stream-ribbons'),
      [
        { opacity: 0.14, clipPath: 'inset(0 96% 0 0)' },
        { opacity: 1, clipPath: 'inset(0 0 0 0)' },
      ],
      550,
    );
  if (view === 'daily') {
    tween(
      $('.edition-art'),
      [
        { clipPath: 'inset(0 94% 0 0)', opacity: 0.44 },
        { clipPath: 'inset(0 0 0 0)', opacity: 1 },
      ],
      650,
      80,
    );
    tween(
      $('.dateline'),
      [
        { opacity: 0.1, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ],
      460,
    );
  }
  if (view === 'desk') {
    const ring = $('.goal-ring circle:nth-child(2)');
    if (ring)
      tween(
        ring,
        [{ strokeDasharray: '0 100' }, { strokeDasharray: ring.getAttribute('stroke-dasharray') }],
        640,
      );
    $$('.activity-grid>*').forEach((cell, i) =>
      tween(
        cell,
        [
          { opacity: 0.28, transform: 'scale(.72)' },
          { opacity: 1, transform: 'none' },
        ],
        300,
        Math.floor(i / 7) * 22,
      ),
    );
  }
}

export function appear(start = 0) {
  if (!rich()) return;
  Array.from($('#list')?.children || [])
    .slice(start, start + 6)
    .forEach((row, i) => {
      tween(
        row,
        [
          { opacity: 0.25, transform: 'translateY(10px)' },
          { opacity: 1, transform: 'none' },
        ],
        350,
        i * 34,
      );
    });
}

export function navigation(previous) {
  if (reduced() || !previous) return;
  const current = $('#nav a[aria-current]');
  if (current?.getAttribute('href') === previous.href) return;
  if (current && rich()) {
    const movement = clamp((previous.top - current.getBoundingClientRect().top) * 0.16, -22, 22);
    tween(
      current,
      [
        { transform: 'translateY(' + movement + 'px)', opacity: 0.22 },
        { transform: 'none', opacity: 1 },
      ],
      300,
    );
  }
  const mobile = $('#dock [aria-current] svg');
  tween(
    mobile,
    [
      { transform: 'translateY(1px) scale(.88)' },
      { transform: 'translateY(-2px) scale(1.12)', offset: 0.56 },
      { transform: 'none' },
    ],
    300,
  );
}
export function rememberNavigation() {
  const n = $('#nav a[aria-current]');
  return n ? { top: n.getBoundingClientRect().top, href: n.getAttribute('href') } : null;
}
export function feedback(el) {
  if (!el || reduced()) return;
  tween(
    el.querySelector('svg') || el,
    [
      { transform: 'scale(.78)' },
      { transform: 'scale(1.22) rotate(-8deg)', offset: 0.44 },
      { transform: 'scale(1)' },
    ],
    375,
  );
  if (!rich()) return;
  const glyph = el.querySelector('svg') || el;
  const b = glyph.getBoundingClientRect();
  if (!b.width || !b.height) return;
  const parent = el.closest('dialog') || document.body;
  const ripple = document.createElement('i');
  ripple.className = 'touch-ripple';
  ripple.ariaHidden = 'true';
  ripple.style.left = b.left + b.width * 0.5 - 15 + 'px';
  ripple.style.top = b.top + b.height * 0.5 - 15 + 'px';
  parent.append(ripple);
  const animation = tween(
    ripple,
    [
      { opacity: 0.7, transform: 'scale(.42)' },
      { opacity: 0, transform: 'scale(1.58)' },
    ],
    470,
  );
  if (animation)
    animation.finished.then(
      () => ripple.remove(),
      () => ripple.remove(),
    );
  else ripple.remove();
}
export function readingProgress(dialog) {
  const bar = dialog.querySelector('.reading-position');
  if (!bar) return;
  const scrollable = dialog.scrollHeight - dialog.clientHeight;
  bar.style.transform = 'scaleX(' + (scrollable < 8 ? 0 : clamp(dialog.scrollTop / scrollable)) + ')';
}
export function showPanel(dialog, replaced) {
  if (reduced()) return;
  if (replaced)
    tween(
      dialog.querySelector('.drawer-body'),
      [
        { opacity: 0.35, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ],
      240,
    );
  else if (rich()) {
    const phone = innerWidth <= 680;
    tween(
      dialog,
      [
        { opacity: 0.3, transform: phone ? 'translateY(40px)' : 'translateX(78px)' },
        { opacity: 1, transform: 'none' },
      ],
      345,
    );
    tween(
      dialog.querySelector('.drawer-body'),
      [
        { opacity: 0.55, transform: 'translateY(7px)' },
        { opacity: 1, transform: 'none' },
      ],
      320,
      50,
    );
  } else tween(dialog, [{ opacity: 0.6 }, { opacity: 1 }], 150);
}
export async function hidePanel(dialog) {
  if (reduced() || !dialog.open || document.hidden) return;
  const phone = innerWidth <= 680;
  dialog.classList.add('departing');
  const animation = tween(
    dialog,
    [
      { opacity: 1, transform: 'none' },
      { opacity: 0.05, transform: phone ? 'translateY(22px)' : 'translateX(40px)' },
    ],
    140,
  );
  if (animation) await animation.finished.catch(() => {});
  dialog.classList.remove('departing');
}
export function revealAnswer() {
  const panel = $('.answer-face');
  if (!panel) return;
  tween(
    panel,
    [
      { opacity: 0.18, transform: 'perspective(980px) rotateX(-34deg) translateY(-5px)' },
      { opacity: 1, transform: 'perspective(980px) rotateX(0deg)' },
    ],
    440,
  );
  $$('.ratings button').forEach((b, i) =>
    tween(
      b,
      [
        { opacity: 0.35, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      260,
      110 + i * 42,
    ),
  );
}
export async function turnCard(dir) {
  const el = $('#review-one');
  if (!el || !rich()) return;
  const revert = dir === 'undo';
  const sign = dir === 'again' || dir === 'hard' ? -1 : 1;
  const target = `perspective(990px) translateX(${sign * 24}px) rotateY(${sign * 5}deg) rotateZ(${sign * 1.05}deg)`;
  const frames = [
    { opacity: 1, transform: 'none' },
    { opacity: 0.12, transform: target },
  ];
  const anim = tween(el, revert ? frames.reverse() : frames, revert ? 260 : 162);
  if (anim) await anim.finished.catch(() => {});
}
export function switchTheme(change, button) {
  if (!document.startViewTransition || !rich() || document.hidden) {
    change();
    return;
  }
  const b = button.getBoundingClientRect();
  const x = b.x + b.width * 0.5,
    y = b.y + b.height * 0.5;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  curtain?.skipTransition();
  const vt = document.startViewTransition(change);
  curtain = vt;
  vt.ready
    .then(() => {
      if (!rich()) return;
      document.documentElement.animate(
        {
          clipPath: [`circle(16px at ${x}px ${y}px)`, `circle(${Math.ceil(r)}px at ${x}px ${y}px)`],
        },
        { duration: 470, easing: ease, pseudoElement: '::view-transition-new(root)' },
      );
    })
    .catch(() => {});
  vt.finished
    .finally(() => {
      if (curtain === vt) curtain = null;
    })
    .catch(() => {});
}
