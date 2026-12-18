import { icon } from './icons.js';
import { hotList } from './render.js';
import { reduced, tween, clamp } from './motion.js';

const series = [
  ['news', '动态'],
  ['paper', '论文'],
  ['advisory', '公告'],
];
const mmdd = (d) => d.slice(5).replace('-', '/');
const dayLength = 3200;

function band(days, rows, key, name) {
  const cells = days.map((d) => rows.filter((n) => n.kind === key && n.day === d));
  const top = Math.max(1, ...cells.map((g) => g.length));
  const sum = cells.reduce((n, g) => n + g.length, 0);
  // Equal-width calendar bins. The envelope interpolates daily counts, independently
  // for each kind. Dot positions within a day separate records, not hours.
  const samples = Array.from({ length: 211 }, (_, n) => {
    const x = n / 30;
    const value = cells.reduce(
      (s, g, i) => s + Math.sqrt(g.length / top) * Math.exp(-((x - i - 0.5) ** 2) * 5.2),
      0,
    );
    return [n * 4, value * 15.7 + 1];
  });
  const edge = (k) => samples.map(([x, v]) => x + ',' + (20 + v * k).toFixed(1));
  const lines = [-0.83, -0.55, -0.28, 0.28, 0.55, 0.83]
    .map(
      (a) =>
        `<path class="${sum && Math.abs(a) === 0.83 ? 'trace' : ''}" d="M${edge(a).join('L')}" fill="none" stroke="currentColor" stroke-opacity=".18" stroke-width=".68"/>`,
    )
    .join('');
  const waveform = `<svg class="density" viewBox="0 0 840 40" preserveAspectRatio="none" aria-hidden="true"><path d="M${edge(-1).join('L')} L${edge(1).reverse().join(' L')}Z" fill="currentColor" fill-opacity=".082" stroke="currentColor" stroke-opacity=".4" stroke-width=".8"/>${lines}<path d="M0 20H840" stroke="currentColor" stroke-opacity=".25" stroke-dasharray="2 5" stroke-width=".7"/></svg>`;
  const cellsHTML = cells
    .map((group, i) => {
      const label = days[i] + ' · ' + group.length + ' 条' + name;
      const visible = group.slice(0, 120);
      const points = visible
        .map((node, j) => {
          const x = (j + 0.5) / visible.length;
          const ratio = Number.parseInt(node.id.slice(-4), 16) / 65536;
          const y =
            20 + (2 * ratio - 1) * Math.sqrt(group.length / top) * 13 * Math.exp(-((x - 0.5) ** 2) * 4);
          const radius = visible.length > 45 ? 1.4 : visible.length > 18 ? 1.92 : 2.9;
          return `<circle cx="${(x * 92 + 4).toFixed(1)}%" cy="${y.toFixed(1)}" r="${radius}" fill="currentColor" opacity="${(0.54 + ratio * 0.45).toFixed(2)}"/>`;
        })
        .join('');
      return `<a class="day-cell" data-day-index="${i}" href="#feed?kind=${key}&amp;day=${days[i]}" aria-label="${label}" title="${label}"><svg width="100%" height="40" aria-hidden="true">${points}</svg><b>${group.length}</b></a>`;
    })
    .join('');
  return `<div class="lane ${key}"><a class="lane-name" href="#feed?days=7&amp;kind=${key}"><i class="dot"></i>${name}<b>${sum}</b></a><div class="lane-band">${waveform}${cellsHTML}</div></div>`;
}

export function river(o) {
  const days = o.week.map((d) => d.day);
  return `<section class="flow panel" aria-label="近七天收录时间图">
   <div class="panel-head"><h2>${icon('scan', 20)}一周动态</h2><span class="week-total">近 7 天 · ${o.nodes.length} 条</span>
    <span class="push"></span>
    <button class="link-btn clear-day" data-week="clear" hidden>回到今天</button>
    <button class="replay" data-week="play" title="回放每天的收录与星图">${icon('play', 13)}七天回放</button>
    <a class="more" href="#feed?days=7">全部内容 ${icon('next', 15)}</a>
   </div>
   <div class="streams">${series.map(([key, n]) => band(days, o.nodes, key, n)).join('')}
    <div class="play-field" aria-hidden="true"><i></i></div>
   </div>
   <div class="axis"><span>按日期选读</span>${o.week.map((d, i) => `<button data-week="pick" data-day-index="${i}" aria-pressed="false" title="选看 ${d.day} · ${d.total} 条">${d.day === o.day ? '今天' : mmdd(d.day)}<small>${d.total}</small></button>`).join('')}</div>
   <div class="day-report" hidden><a></a><a></a><div class="day-preview"></div></div>
  </section>`;
}

export function replay(o) {
  const root = document.querySelector('.flow');
  const hero = document.querySelector('.hero');
  const control = root.querySelector('[data-week=play]');
  const clear = root.querySelector('[data-week=clear]');
  const display = root.querySelector('.week-total');
  const field = root.querySelector('.play-field i');
  const report = root.querySelector('.day-report');
  const entries = new Map(o.nodes.map((r) => [r.id, r]));
  const abort = new AbortController();
  const listen = (target, type, fn) => target.addEventListener(type, fn, { signal: abort.signal });
  const intervals = root.querySelectorAll('[data-day-index]');
  let day = -1,
    hot = null,
    playing = false,
    timeout = 0,
    start = 0,
    remaining = dayLength,
    onscreen = true;
  const focus = (i) => {
    field.style.transform = 'translate3d(' + Math.max(0, i) * 100 + '%,0,0)';
    root.classList.toggle('has-day', i >= 0);
    intervals.forEach((n) => {
      const on = Number(n.dataset.dayIndex) === i;
      n.classList.toggle('date-hit', on);
      if (n.matches('button')) n.setAttribute('aria-pressed', String(Number(n.dataset.dayIndex) === day));
    });
    const record = o.week[i];
    display.textContent = record
      ? mmdd(record.day) + ' · ' + record.total + ' 条'
      : '近 7 天 · ' + o.nodes.length + ' 条';
  };
  function watch() {
    clear.hidden = day < 0;
    control.innerHTML =
      icon(playing ? 'pause' : 'play', 13) +
      (playing ? '暂停回放' : day >= 0 && day !== 6 ? '继续回放' : '七天回放');
    control.setAttribute('aria-pressed', String(playing));
    control.disabled = reduced();
    control.title = control.disabled ? '已停用动效，可点日期单独查看' : '回放每天的收录与星图';
  }
  function select(i) {
    day = i;
    const record = o.week[day];
    const when = record?.day || '';
    const slot = hero.querySelector('.hot-panel');
    if (i >= 0) {
      if (!hot) {
        hot = slot;
        hero.style.setProperty('--height-on-play', Math.ceil(slot.getBoundingClientRect().height) + 'px');
      }
      hero.dataset.replay = when;
      const items = (o.editions[when] || []).map((r) => ({ ...entries.get(r.id), ...r }));
      slot.outerHTML = hotList(items, o, when);
      const [link, daily] = report.querySelectorAll('a');
      link.href = '#feed?day=' + when;
      link.textContent = mmdd(when) + ' 收录 ' + record.total + ' 条';
      daily.href = '#daily?day=' + when;
      daily.innerHTML = '查看日报 ' + icon('next', 14);
      const preview = report.querySelector('.day-preview');
      preview.replaceChildren();
      for (const row of items.slice(0, 3)) {
        const button = document.createElement('button');
        button.dataset.open = row.id;
        button.textContent = row.title;
        preview.append(button);
      }
      if (!reduced())
        hero.querySelectorAll('.hot-panel li').forEach((li, n) =>
          tween(
            li,
            [
              { opacity: 0.14, transform: 'translateX(-7px)' },
              { opacity: 1, transform: 'none' },
            ],
            270,
            n * 34,
          ),
        );
    } else {
      if (hot) {
        slot.replaceWith(hot);
        hot = null;
      }
      delete hero.dataset.replay;
      hero.style.removeProperty('--height-on-play');
    }
    report.hidden = i < 0;
    document.dispatchEvent(new CustomEvent('atlas-day', { detail: when }));
    focus(i);
    watch();
  }
  function freeze() {
    if (!timeout) return;
    clearTimeout(timeout);
    timeout = 0;
    remaining = clamp(remaining - (performance.now() - start), 50, dayLength);
  }
  function run() {
    if (!playing || document.hidden || !onscreen || timeout || document.querySelector('dialog[open]')) return;
    start = performance.now();
    timeout = setTimeout(() => {
      timeout = 0;
      remaining = dayLength;
      if (day === 6) {
        playing = false;
        select(-1);
        return;
      }
      select(day + 1);
      run();
    }, remaining);
  }
  listen(root, 'click', (e) => {
    const el = e.target.closest('[data-week]');
    if (!el) return;
    freeze();
    if (el === control) {
      if (reduced()) return;
      playing = !playing;
      if (playing && (day === -1 || day === 6)) {
        remaining = dayLength;
        select(0);
      }
      watch();
      run();
      return;
    }
    playing = false;
    remaining = dayLength;
    const i = Number(el.dataset.dayIndex);
    select(el === clear || i === day ? -1 : i);
  });
  const cursor = (e) => {
    const col = e.target.closest('.day-cell');
    if (!col || playing) return;
    focus(e.type === 'focusout' || e.type === 'pointerout' ? day : Number(col.dataset.dayIndex));
  };
  for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) listen(root, type, cursor);
  listen(window, 'reader-motion', () => {
    if (reduced()) {
      freeze();
      playing = false;
    }
    watch();
  });
  listen(document, 'visibilitychange', () => {
    if (document.hidden) freeze();
    else run();
  });
  const observe = new IntersectionObserver(([e]) => {
    onscreen = e.isIntersecting;
    if (onscreen) run();
    else freeze();
  });
  observe.observe(root);
  const dialogs = new MutationObserver(() => {
    freeze();
    run();
  });
  document
    .querySelectorAll('dialog')
    .forEach((d) => dialogs.observe(d, { attributes: true, attributeFilter: ['open'] }));
  watch();
  return () => {
    freeze();
    abort.abort();
    observe.disconnect();
    dialogs.disconnect();
  };
}
