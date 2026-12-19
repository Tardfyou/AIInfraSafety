import { scene } from './sky-scene.js';
import { clamp, mix, reduced, rich, tween, viewport } from './motion.js';
import { icon } from './icons.js';
import { h, kinds, dot, link } from './render.js';

const cycle = 11800;
const HOME = { yaw: 0.22, pitch: 0.15, zoom: 1 };

function queue(records) {
  const groups = new Map();
  for (const [idx, row] of records.entries()) {
    const key = row.kind + row.track;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(idx);
  }
  const result = [];
  while (result.length < records.length)
    for (const group of groups.values()) if (group.length) result.push(group.shift());
  return result;
}

export function orbit(wrap, topics, rows, prior) {
  let records = rows.slice(0, 500);
  const panel = wrap.closest('.orbit-panel');
  const hero = panel.closest('.hero');
  const canvas = wrap.querySelector('.sky-front');
  const box = document.getElementById('skybox');
  const index = document.getElementById('sky-index');
  const stage = document.getElementById('sky-stage');
  const ctrl = panel.querySelector('[data-do=pause]');
  const expand = panel.querySelector('[data-sky=expand]');
  const toggle = panel.querySelector('[data-sky=shape]');
  const readout = panel.querySelector('.sky-readout');
  const ticker = panel.querySelector('#scan-title');
  const meta = panel.querySelector('#scan-meta');
  const number = panel.querySelector('.scan-number');
  const progress = panel.querySelector('.scan-progress i');
  const anchors = Array.from(wrap.querySelectorAll('[data-node]'), (node, i) => ({
    node,
    label: topics[i].label,
  }));
  const abort = new AbortController();
  const on = (target, type, fn) => target.addEventListener(type, fn, { signal: abort.signal });
  let ordered = queue(records);
  const ring = localStorage.getItem('infra-geometry') === 'ring';
  const restored = prior ? ordered.findIndex((i) => records[i].id === prior.id) : -1;
  const state = {
    ...HOME,
    ...prior?.camera,
    bend: prior?.bend ?? Number(ring),
    intro: rich() && !prior ? 0 : 1,
    clock: prior?.clock ?? 0,
    selected: ordered[Math.max(0, restored)] ?? -1,
    highlight: null,
    track: '',
    kind: '',
    day: '',
    focusTag: '',
  };
  let filterDay = '',
    wanted = Number(ring),
    targetZoom = prior?.camera.zoom ?? 1,
    sequence = ordered,
    pick = Math.max(0, restored);
  let paused = localStorage.getItem('orbit') === 'paused',
    hover = false,
    drag = null,
    glide = 0,
    tipX = 0,
    tipY = 0;
  let elapsed = restored >= 0 ? prior.elapsed : 0,
    anchor = null,
    loop,
    limit = 50;
  const stopped = () => paused || reduced();
  const screen = scene(canvas, records, anchors, () => loop?.refresh());
  const obj = () => records[state.highlight ?? state.selected];
  const setLabel = (el, label) => {
    el.setAttribute('aria-label', label);
    el.title = label;
  };
  function preview(animate = true) {
    const row = obj();
    panel.querySelector('.scan').hidden = !records.length;
    if (!row) {
      if (records.length) {
        ticker.textContent = '当前筛选没有匹配条目';
        ticker.disabled = true;
        delete ticker.dataset.open;
        meta.textContent = '';
        number.textContent = '';
      }
      return;
    }
    ticker.disabled = false;
    if (ticker.dataset.open === row.id) return;
    ticker.dataset.open = row.id;
    ticker.title = row.title;
    ticker.textContent = row.title;
    const idx = sequence.indexOf(state.highlight ?? state.selected);
    meta.textContent = kinds[row.kind] + ' · ' + row.source + ' · ' + row.day.slice(5).replace('-', '/');
    number.textContent = idx < 0 ? '' : String(idx + 1).padStart(2, '0') + ' / ' + sequence.length;
    panel.dataset.scan = row.track;
    if (!hover && animate)
      tween(
        ticker,
        [
          { transform: 'translateY(4px)', opacity: 0.52 },
          { transform: 'none', opacity: 1 },
        ],
        290,
      );
    if (box.open) {
      index.querySelector('[aria-current]')?.removeAttribute('aria-current');
      index
        .querySelector(`[data-orbit-row="${state.highlight ?? state.selected}"]`)
        ?.setAttribute('aria-current', 'true');
    }
  }
  function step(dir) {
    if (!sequence.length) return;
    pick = (pick + dir + sequence.length) % sequence.length;
    state.selected = sequence[pick];
    state.highlight = null;
    elapsed = 0;
    preview();
    loop?.paint();
  }
  function highlight(i) {
    const next = i >= 0 ? i : null;
    if (state.highlight === next) return;
    state.highlight = next;
    preview();
    loop.paint();
  }
  function selectStory(e, out = false) {
    const el = e.target.closest('.hot-link,[data-orbit-row]');
    if (!el || el.contains(e.relatedTarget)) return;
    if (out) {
      highlight(-1);
      return;
    }
    highlight(
      el.hasAttribute('data-orbit-row')
        ? Number(el.dataset.orbitRow)
        : records.findIndex((r) => r.id === el.dataset.open),
    );
  }
  function matches(row) {
    return (
      (!state.kind || state.kind === row.kind) &&
      (!state.track || row.track === state.track || row.track === 'both') &&
      (!state.day || state.day === row.day)
    );
  }
  function updateSlice() {
    const badge = panel.querySelector('.panel-head>span:not(.push)');
    badge.textContent = state.day ? state.day.slice(5).replace('-', '/') : '近 7 天';
    const all = rows.filter(matches);
    if (rows.length > 500) {
      records = [...all, ...rows.filter((r) => !matches(r))].slice(0, 500);
      ordered = queue(records);
      screen.setRecords(records);
    }
    sequence = ordered.filter((i) => matches(records[i]));
    const range = state.day ? { day: state.day } : { days: 7 };
    for (const a of panel.querySelectorAll('.legend a')) {
      const key = a.querySelector('.agent') ? 'agent' : 'infra';
      const n = rows.filter(
        (row) =>
          (!state.kind || state.kind === row.kind) &&
          (!state.day || state.day === row.day) &&
          (row.track === key || row.track === 'both'),
      ).length;
      a.querySelector('strong').textContent = n;
      a.href = link('feed', { track: key, kind: state.kind, ...range });
    }
    for (const { node, label } of anchors) {
      const n = all.filter((row) => row.tags.includes(label)).length;
      node.querySelector('b').textContent = n;
      node.href = link('feed', { tag: label, track: state.track, kind: state.kind, ...range });
      node.title = '查看' + (state.day || '近 7 天') + '的' + label + '内容';
      node.hidden = !n;
    }
    screen.resize();
    pick = 0;
    state.highlight = null;
    state.selected = sequence[0] ?? -1;
    elapsed = 0;
    if (box.open) fillIndex();
    delete ticker.dataset.open;
    preview();
    loop?.paint();
  }
  function onDay(e) {
    if (box.open) return;
    state.day = filterDay = e.detail || '';
    updateSlice();
  }
  on(document, 'atlas-day', onDay);

  function fillIndex() {
    const slot = index.querySelector('.sky-list');
    if (!slot) return;
    const rows = sequence.slice(0, limit);
    slot.innerHTML =
      rows
        .map((i) => {
          const r = records[i];
          return `<button data-orbit-row="${i}" data-open="${r.id}" ${state.selected === i ? 'aria-current="true"' : ''}><small>${dot(r.track)}${kinds[r.kind]} · ${h(r.source)} · ${r.day.slice(5)}</small><span>${h(r.title)}</span></button>`;
        })
        .join('') || (records.length ? '<p>换一个筛选条件试试。</p>' : '<p>尚无近期收录。</p>');
    if (rows.length < sequence.length)
      slot.insertAdjacentHTML('beforeend', '<button class="sky-more" data-sky-more>加载更多</button>');
    index.querySelector('output').textContent = sequence.length + ' 条';
  }
  function enter() {
    if (box.open) return;
    anchor = document.createComment('atlas');
    panel.replaceWith(anchor);
    stage.append(panel);
    const days = [...new Set(records.map((r) => r.day))].sort().reverse();
    index.innerHTML = `<div class="sky-index-head"><h3>星图选读</h3><output></output></div>
     <div class="sky-options">
     <select aria-label="筛选星图方向" data-sky-field="track"><option value="">全部方向</option><option value="agent">Agent</option><option value="infra">AI Infra</option></select>
     <select aria-label="筛选星图类型" data-sky-field="kind"><option value="">全部类型</option>${Object.entries(
       kinds,
     )
       .map(([k, v]) => `<option value="${k}">${v}</option>`)
       .join('')}</select>
     <select aria-label="筛选星图日期" data-sky-field="day"><option value="">近 7 天</option>${days.map((day) => `<option value="${day}">${day.slice(5)}</option>`).join('')}</select>
     </div><div class="sky-list"></div>
     <div class="sky-help">拖动旋转 · 点击标记阅读 · 方向键切换<br>亮点为动态，圆环为论文，菱形为公告。<br>连线表示共享主题，背景网格和轨迹仅作示意。最多展示最近 500 条。</div>`;
    expand.innerHTML = icon('shrink', 17);
    setLabel(expand, '收起星图');
    box.showModal();
    expand.focus({ preventScroll: true });
    index.querySelector('[data-sky-field=day]').value = filterDay;
    hover = false;
    state.highlight = null;
    fillIndex();
    preview();
    loop.refresh();
    tween(
      box,
      [
        { opacity: 0.45, transform: 'translateY(12px) scale(.972)' },
        { opacity: 1, transform: 'none' },
      ],
      360,
    );
  }
  function exit(restore = true) {
    if (!anchor) return;
    box.close();
    anchor.replaceWith(panel);
    anchor = null;
    index.replaceChildren();
    expand.innerHTML = icon('expand', 17);
    setLabel(expand, '展开星图');
    if (restore) {
      state.kind = state.track = '';
      state.day = filterDay;
      state.focusTag = '';
      hover = false;
      limit = 50;
      targetZoom = 1;
      updateSlice();
      loop.refresh();
      expand.focus({ preventScroll: true });
    }
  }
  on(box, 'cancel', (e) => {
    e.preventDefault();
    exit();
  });
  on(box, 'click', (e) => {
    if (e.target === box) {
      const r = box.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) exit();
    }
    if (e.target.closest('[data-sky-more]')) {
      const scroll = index.querySelector('.sky-list').scrollTop;
      limit += 50;
      fillIndex();
      index.querySelector('.sky-list').scrollTop = scroll;
    }
  });
  on(index, 'change', (e) => {
    const field = e.target.dataset.skyField;
    if (!['day', 'kind', 'track'].includes(field)) return;
    state[field] = e.target.value;
    limit = 50;
    updateSlice();
    index.querySelector('.sky-list').scrollTop = 0;
  });
  for (const section of [hero, index]) {
    on(section, 'pointerover', (e) => selectStory(e));
    on(section, 'pointerout', (e) => selectStory(e, true));
    on(section, 'focusin', (e) => selectStory(e));
    on(section, 'focusout', (e) => selectStory(e, true));
  }
  function buttons() {
    ctrl.classList.toggle('paused', stopped());
    ctrl.setAttribute('aria-pressed', String(stopped()));
    ctrl.disabled = reduced();
    setLabel(ctrl, reduced() ? '已按偏好停用动效' : paused ? '播放星图动效' : '暂停星图动效');
    toggle.innerHTML = icon(wanted ? 'globe' : 'loops', 17);
    setLabel(toggle, wanted ? '切换到球面' : '切换到环面');
    toggle.setAttribute('aria-pressed', String(!!wanted));
    panel.dataset.geometry = wanted ? 'ring' : 'sphere';
  }

  function zoom(d) {
    targetZoom = clamp(targetZoom + d, 0.68, 1.72);
    loop.paint();
  }
  on(panel, 'click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn === ctrl) {
      paused = !paused;
      glide = 0;
      localStorage.setItem('orbit', paused ? 'paused' : 'play');
      ctrl.blur();
      buttons();
      loop.paint();
    } else if (btn.dataset.scan) step(Number(btn.dataset.scan));
    else if (btn === expand) {
      if (box.open) exit();
      else enter();
    } else if (btn === toggle) {
      wanted = 1 - wanted;
      localStorage.setItem('infra-geometry', wanted ? 'ring' : 'sphere');
      buttons();
      toggle.blur();
      loop.paint();
    } else if (btn.dataset.sky === 'out') zoom(-0.16);
    else if (btn.dataset.sky === 'in') zoom(0.16);
    else if (btn.dataset.sky === 'reset') {
      Object.assign(state, HOME);
      glide = 0;
      targetZoom = 1;
      loop.paint();
    }
  });
  on(panel.querySelector('.scan'), 'pointerenter', () => {
    hover = true;
    loop.wake();
  });
  on(panel.querySelector('.scan'), 'pointerleave', () => {
    hover = false;
    loop.wake();
  });
  for (const { node, label } of anchors) {
    const accent = (value) => {
      state.focusTag = value;
      const i = value ? sequence.find((n) => records[n].tags.includes(label)) : -1;
      state.highlight = i >= 0 ? i : null;
      preview();
      loop.paint();
    };
    for (const evt of ['pointerenter', 'focus']) on(node, evt, () => accent(label));
    for (const evt of ['pointerleave', 'blur']) on(node, evt, () => accent(''));
  }
  on(canvas, 'keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    } else if (e.key === 'Enter' && obj()) ticker.click();
    else if (e.key === ' ') {
      e.preventDefault();
      ctrl.click();
    } else if (box.open && ['+', '=', '-'].includes(e.key)) {
      e.preventDefault();
      zoom(e.key === '-' ? -0.14 : 0.14);
    }
  });
  const nearest = (e) => {
    const bounds = canvas.getBoundingClientRect();
    return screen.nearest(e.clientX - bounds.left, e.clientY - bounds.top, e.pointerType === 'touch');
  };
  on(canvas, 'pointerdown', (e) => {
    if (!e.isPrimary || e.button > 0) return;
    canvas.setPointerCapture(e.pointerId);
    canvas.blur();
    drag = {
      x: e.clientX,
      y: e.clientY,
      prev: e.clientX,
      yaw: state.yaw,
      pitch: state.pitch,
      ts: e.timeStamp,
    };
    glide = 0;
    canvas.classList.add('dragging');
    readout.hidden = true;
    loop.wake();
  });
  on(canvas, 'pointermove', (e) => {
    if (!e.isPrimary) return;
    if (drag) {
      const gain = 3.8 / Math.max(310, canvas.clientWidth);
      state.yaw = drag.yaw + (e.clientX - drag.x) * gain;
      state.pitch = clamp(drag.pitch + (e.clientY - drag.y) * gain, -1.13, 1.13);
      const velocity = ((e.clientX - drag.prev) * gain) / Math.max(9, e.timeStamp - drag.ts);
      glide = clamp(mix(glide, velocity, 0.58), -0.006, 0.006);
      drag.prev = e.clientX;
      drag.ts = e.timeStamp;
      state.highlight = null;
      preview();
      loop.paint();
      return;
    }
    if (e.pointerType === 'touch') return;
    const row = nearest(e);
    tipX = e.offsetX;
    tipY = e.offsetY;
    canvas.classList.toggle('pointing', row >= 0);
    highlight(row);
    readout.hidden = row < 0;
    if (row >= 0) {
      const r = records[row];
      readout.textContent = kinds[r.kind] + '　' + r.title;
      readout.style.left = clamp(tipX - 105, 4, wrap.clientWidth - 224) + 'px';
      readout.style.top = (tipY > 85 ? tipY - 76 : tipY + 18) + 'px';
    }
  });
  on(canvas, 'pointerup', (e) => {
    if (drag && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) {
      const n = nearest(e);
      if (n >= 0) {
        highlight(n);
        ticker.click();
      } else if (rich() && !stopped()) screen.touch?.(e.offsetX, e.offsetY);
      glide = 0;
    }
  });
  on(canvas, 'lostpointercapture', () => {
    canvas.blur();
    canvas.classList.remove('dragging');
    drag = null;
    if (stopped()) glide = 0;
    loop.paint();
  });
  on(canvas, 'pointerleave', () => {
    readout.hidden = true;
    if (!drag) highlight(-1);
  });
  on(window, 'reader-motion', () => {
    buttons();
    loop?.paint();
  });
  function frame(dt) {
    const ease = reduced() ? 1 : 1 - Math.exp(-dt * 0.0076);
    if (!stopped() && !drag) {
      state.clock += dt * 0.001;
      if (!hover && state.highlight === null && !panel.contains(document.activeElement)) {
        state.yaw += dt * (0.000049 + glide);
        elapsed += dt;
        if (elapsed > cycle) {
          if (sequence.length) pick = (pick + 1) % sequence.length;
          state.selected = sequence[pick] ?? -1;
          elapsed = 0;
          preview();
        }
      }
      glide *= Math.pow(0.99, dt);
    }
    for (const [k, to] of [
      ['bend', wanted],
      ['zoom', targetZoom],
      ['intro', 1],
    ]) {
      state[k] = Math.abs(state[k] - to) < 0.001 || stopped() ? to : mix(state[k], to, ease);
    }
    progress.style.transform = 'scaleX(' + clamp(elapsed / cycle) + ')';
    screen.draw(state, rich() && !stopped());
  }
  preview(!prior);
  buttons();
  loop = viewport(wrap, frame, {
    resize: screen.resize,
    active: () => !drag && !stopped(),
    fps: () =>
      rich()
        ? canvas.dataset.renderer === 'canvas'
          ? 24
          : Math.abs(glide) > 0.00025 || wanted !== state.bend
            ? 50
            : 30
        : 16,
  });
  return {
    snapshot: () => ({
      camera: { yaw: state.yaw, pitch: state.pitch, zoom: targetZoom },
      id: records[state.selected]?.id,
      clock: state.clock,
      bend: state.bend,
      elapsed,
    }),
    dispose() {
      abort.abort();
      exit(false);
      loop.disconnect();
      screen.dispose();
    },
  };
}
