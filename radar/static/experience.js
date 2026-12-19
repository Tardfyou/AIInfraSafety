// Motion is triggered by changes in meaning (navigation, disclosure, saved state).
// Background refreshes leave the visible page in place.
import { clamp, tween, reduced, rich } from './motion.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => Array.from(document.querySelectorAll(s));

export function enterPage(view) {
  if (reduced()) return;
  const root = $('#content');
  const height = innerHeight;
  const heading = innerWidth < 981 ? $('#mobile-heading') : $('#heading');
  tween(
    heading,
    [
      { opacity: 0.72, transform: 'translateY(2px)' },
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
        { opacity: 0.62, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      490,
    );
    tween(
      $('.hot-panel'),
      [
        { opacity: 0.72, transform: 'translateY(3px)' },
        { opacity: 1, transform: 'none' },
      ],
      380,
    );
    $$('.hot-panel li').forEach((row, i) => {
      tween(
        row,
        [
          { opacity: 0.66, transform: 'translateY(5px)' },
          { opacity: 1, transform: 'none' },
        ],
        360,
        24 * i,
      );
      tween(
        row.querySelector('.spark-stroke'),
        [
          { strokeDasharray: '1 1', strokeDashoffset: 1 },
          { strokeDasharray: '1 1', strokeDashoffset: 0 },
        ],
        650,
        39 * i,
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
    '.work-lead,.activity,.deck-call,.work-box,.desk-plan,.study-lead,.path-intro,.plan-intro,.chapter,.plan-tile,.path-card,.pick,.report,.review-one,.compare-box,.paper-chart,.library-side,.item,.source-overview,.editor-overview,.editor-list,.source-table,.shelf-heading,.blank-state,.watch-body',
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
        { opacity: 0.64, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'none' },
      ],
      370,
      Math.min(i * 25, 110),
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
          { opacity: 0.42, transform: 'scale(.91)' },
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
          { opacity: 0.58, transform: 'translateY(6px)' },
          { opacity: 1, transform: 'none' },
        ],
        350,
        i * 34,
      );
    });
}

// Only move the tinted surface. The label and hit target stay fixed.
export function navigation(previous) {
  if (!rich() || !previous) return;
  const mobile = innerWidth < 981;
  const current = $(mobile ? '#dock [aria-current]' : '#nav .navset:not(.secondary) a[aria-current]');
  if (!current || previous.mobile !== mobile || current.getAttribute('href') === previous.href) return;
  const rect = current.getBoundingClientRect();
  const offset = mobile ? previous.x - rect.left : previous.y - rect.top;
  if (!rect.width || !offset) return;
  const shift = mobile ? offset : clamp(offset, -rect.height * 2.4, rect.height * 2.4);
  current.style.setProperty('--glide', shift + 'px');
  current.classList.add('nav-glide');
}
export function rememberNavigation() {
  const mobile = innerWidth < 981;
  const n = $(mobile ? '#dock [aria-current]' : '#nav .navset:not(.secondary) a[aria-current]');
  if (!n) return null;
  const rect = n.getBoundingClientRect();
  return { mobile, x: rect.left, y: rect.top, href: n.getAttribute('href') };
}

export function feedback(el) {
  if (!el || reduced()) return;
  tween(
    el.querySelector('svg') || el,
    [
      { transform: 'scale(.90) translateY(2px)' },
      { transform: 'scale(1.08) translateY(-1px)', offset: 0.46 },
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
      { opacity: 0.8, transform: 'scale(.5)' },
      { opacity: 0, transform: 'scale(1.56)' },
    ],
    610,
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
        { opacity: 0.65, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ],
      240,
    );
  else if (rich()) {
    const phone = innerWidth <= 680;
    tween(
      dialog,
      [
        { opacity: 0.45, transform: phone ? 'translateY(26px)' : 'translateX(36px)' },
        { opacity: 1, transform: 'none' },
      ],
      345,
    );
    tween(
      dialog.querySelector('.drawer-body'),
      [
        { opacity: 0.76, transform: 'translateY(4px)' },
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
      { opacity: 0.04, transform: phone ? 'translateY(13px)' : 'translateX(18px)' },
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
      { opacity: 0.18, transform: 'perspective(980px) rotateX(-10deg) translateY(4px)' },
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
  const target = `perspective(990px) translateX(${sign * 16}px) rotateY(${sign * 3}deg) rotateZ(${sign * 0.51}deg)`;
  const frames = [
    { opacity: 1, transform: 'none' },
    { opacity: 0.12, transform: target },
  ];
  const anim = tween(el, revert ? frames.reverse() : frames, revert ? 260 : 162);
  if (anim) await anim.finished.catch(() => {});
}
