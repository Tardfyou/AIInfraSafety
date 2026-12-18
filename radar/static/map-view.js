// Only the editorial reading links are connections. A group is a spatial index,
// not a prerequisite. The exact same routes are accessible from HTML controls.
import { h, link, dot, tracks, button, empty } from './render.js';
import { icon } from './icons.js';
import { tabs } from './reading.js';
import { diagrams } from './diagrams.js';
import { clamp, mix, reduced, rich, viewport, tween } from './motion.js';
import { buildBoard } from './map-board.js';

function groupsOf(paths) {
  const groups = [];
  for (const row of paths) {
    let g = groups.find((g) => g.name === row.cluster && g.track === row.track);
    if (!g) {
      g = { name: row.cluster, id: groups.length, track: row.track, rows: [] };
      groups.push(g);
    }
    g.rows.push(row);
  }
  return groups;
}
function mapBody(groups, paths) {
  return `${tabs('atlas')}
  <div class="atlas-layout">
   <section class="board">
    <div class="board-controls">
      <div class="group-selector"><select aria-label="选择地图分组" id="map-group"><option value="">全景 · ${paths.length} 条路线</option>${groups.map((g) => `<option value="${g.id}">${h(g.name)} · ${g.rows.length}</option>`).join('')}</select></div>
      <span class="push"></span>
      ${button('reset', '返回全景并复位视角', 'data-map="fit"')}
      ${button('pause', '暂停地图动效', 'data-map="pause"')}
      ${button('expand', '放大路线地图', 'data-map="large"')}
    </div>
    <div id="board-view">
     <canvas id="map-canvas" role="img" tabindex="0" aria-label="研究路线分组。拖动旋转，点击节点选中路线。左右方向键选择，回车进入路线。"></canvas>
     <div class="map-labels"></div>
     <div id="map-tip" hidden></div>
    </div>
    <div class="board-caption"><div>${dot('infra')} AI Infra　${dot('agent')} Agent <i class="read-halo"></i> 已读进度</div>
      <span>拖动旋转 · 点分组展开</span><a class="quick-map-link"></a></div>
   </section>
   <aside class="panel atlas-info" aria-label="路线详情">
     <div class="map-search">
      <label>${icon('search', 16)}<input id="map-search" type="search" placeholder="找路线、方法或代表作" autocomplete="off" aria-label="查找地图路线"></label>
      <div class="map-results" hidden></div>
     </div>
     <div id="map-details"></div>
   </aside>
  </div>
  <p class="atlas-help">每个亮点代表一条研究路线。连线表示精选目录中的延伸阅读，光点沿推荐方向移动。点击分组查看逐条名称，或用搜索框定位。</p>`;
}

function details(selected, paths, group, focus) {
  const next = selected.next_topics.map((s) => paths.find((r) => r.slug === s)).filter(Boolean);
  const incoming = paths.filter((g) => !next.includes(g) && g.next_topics.includes(selected.slug));
  const connections = (rows, caption) =>
    rows.length
      ? `<section><h3>${caption}</h3>${rows.map((g) => `<button data-map-pick="${g.slug}">${dot(g.track)}<span>${h(g.title)}</span>${icon('right', 14)}</button>`).join('')}</section>`
      : '';
  return `<div class="chosen-route ${selected.track}">
    <div class="map-subtitle">${dot(selected.track)}${tracks[selected.track]} <span> / </span> ${h(group.name)}</div>
    <a href="#library?topic=${selected.slug}" class="map-topic">
      <canvas data-diagram="${selected.slug}" aria-hidden="true"></canvas>
      <h2>${h(selected.title)}</h2></a>
    <p>${h(selected.question)}</p>
    <div class="map-progress"><progress value="${selected.done}" max="${selected.n}" aria-label="路线已读进度"></progress>
     <b>已读 ${selected.done} / ${selected.n}</b></div>
    <div class="map-actions"><a class="primary" href="#library?topic=${selected.slug}">进入路线 ${icon('next', 15)}</a>
      ${selected.next ? `<button class="border-btn" data-open="${selected.next.id}">${icon('book', 15)}${selected.done ? '接着读' : '读第一篇'}</button>` : '<span>已完成</span>'}</div>
    <button class="link-btn group-jump" data-map-group="${focus === group.id ? '' : group.id}">${icon('globe', 15)}${focus === group.id ? '回到全景' : '展开这个分组'}</button>
   </div>
   <div class="related-routes">${connections(next, '接下来读什么')}${connections(incoming, '从这些路线延伸而来')}</div>`;
}

function mapLabels(groups, focus, current) {
  if (focus < 0)
    return groups
      .map(
        (g) =>
          `<button data-map-group="${g.id}" class="cluster-label ${g.track}" title="展开${h(g.name)}分组，共 ${g.rows.length} 条路线" ${g.rows.some((r) => r.slug === current.slug) ? 'aria-current="true"' : ''}><span>${h(g.name)}</span><b>${g.rows.length}</b></button>`,
      )
      .join('');
  return groups[focus].rows
    .map(
      (row) =>
        `<button class="route-label ${row.track}" data-map-pick="${row.slug}" ${current === row ? 'aria-current="true"' : ''} title="${h(row.title)}">${h(row.title)}</button>`,
    )
    .join('');
}

export function createMap(root, paths, params, selectRoute, prior = null) {
  if (!paths.length) {
    root.innerHTML =
      tabs('atlas') + empty('暂时没有可见路线', '恢复隐藏的论文后，相关路线会重新显示。', false);
    return { dispose() {}, choose() {} };
  }
  const groups = groupsOf(paths);
  const groupOf = (row) => groups.find((g) => g.rows.includes(row));
  const bySlug = (s) => paths.find((p) => p.slug === s);
  let chosen =
    bySlug(params.topic) ||
    paths.filter((g) => g.last_change).sort((a, b) => b.last_change - a.last_change)[0] ||
    bySlug('serving') ||
    paths[0];
  root.innerHTML = mapBody(groups, paths);
  const $ = (s) => root.querySelector(s);
  const canvas = $('#map-canvas');
  const wrap = $('#board-view');
  const cluster = $('#map-group'),
    labels = $('.map-labels');
  const search = $('#map-search'),
    suggest = $('.map-results');
  const tooltip = $('#map-tip');
  const pause = $('[data-map=pause]');
  const widen = $('[data-map=large]');
  const abort = new AbortController();
  const on = (el, event, cb) => el.addEventListener(event, cb, { signal: abort.signal });
  const board = buildBoard(canvas, groups);
  let focus = -1;
  const state = {
    yaw: prior?.yaw || 0,
    pitch: prior?.pitch || 0.58,
    time: prior?.time || 0,
    selected: chosen.slug,
    group: -1,
    depth: 0,
    highlight: '',
  };
  let paused = localStorage.getItem('infra-map-paused') === '1';
  let drag = null,
    drift = 0,
    animateTo = 0,
    loop,
    previewCleanup = () => {};
  let enlarged = false;
  const playing = () => !paused && !reduced();
  const caption = (el, message) => {
    el.title = message;
    el.setAttribute('aria-label', message);
  };
  function controls() {
    pause.innerHTML = icon(playing() ? 'pause' : 'play', 16);
    pause.disabled = reduced();
    caption(pause, reduced() ? '已按偏好停用动效' : playing() ? '暂停地图动效' : '播放地图动效');
    pause.setAttribute('aria-pressed', String(!playing()));
    widen.innerHTML = icon(enlarged ? 'shrink' : 'expand', 17);
    caption(widen, enlarged ? '收起路线地图' : '放大路线地图');
    cluster.value = focus < 0 ? '' : String(focus);
  }
  function updateLabels() {
    labels.innerHTML = mapLabels(groups, focus, chosen);
    board.labels(labels, focus);
    tween(labels, [{ opacity: 0.12 }, { opacity: 1 }], 230);
    controls();
  }
  function updateInfo() {
    previewCleanup();
    const panel = $('#map-details');
    panel.innerHTML = details(chosen, paths, groupOf(chosen), focus);
    const quick = $('.quick-map-link');
    quick.href = link('library', { topic: chosen.slug });
    quick.innerHTML = `<span>${h(chosen.title)}</span>${icon('next', 15)}`;
    previewCleanup = diagrams(panel);
    tween(
      panel,
      [
        { opacity: 0.4, transform: 'translateY(6px)' },
        { opacity: 1, transform: 'none' },
      ],
      290,
    );
  }
  function changeGroup(next) {
    if (next >= 0 && !groups[next]) return;
    focus = next;
    if (next >= 0) state.group = next;
    animateTo = Number(next >= 0);
    state.highlight = '';
    tooltip.hidden = true;
    updateLabels();
    updateInfo();
    if (reduced()) state.depth = animateTo;
    loop?.paint();
  }
  function choose(slug) {
    const selected = bySlug(slug);
    if (!selected) return;
    chosen = selected;
    state.selected = chosen.slug;
    const group = groupOf(chosen);
    if (focus >= 0 && group.id !== focus) changeGroup(group.id);
    else {
      for (const el of labels.children) {
        const ok = el.dataset.mapPick === slug || el.dataset.mapGroup === String(group.id);
        if (ok) el.setAttribute('aria-current', 'true');
        else el.removeAttribute('aria-current');
      }
      updateInfo();
      loop?.paint();
    }
  }
  function select(slug) {
    if (!bySlug(slug)) return;
    choose(slug);
    selectRoute(slug);
    search.value = '';
    suggest.hidden = true;
    $('.atlas-info').scrollTop = 0;
    tooltip.hidden = true;
  }
  function groupPick(index) {
    const id = index === '' ? -1 : Number(index);
    changeGroup(id);
    if (id >= 0 && !groups[id].rows.includes(chosen)) select(groups[id].rows[0].slug);
  }
  function toggleEnlarged() {
    enlarged = !enlarged;
    $('.atlas-layout').classList.toggle('enlarged', enlarged);
    document.body.classList.toggle('big-map', enlarged);
    background(enlarged);
    controls();
    widen.focus({ preventScroll: true });
    loop.refresh();
  }
  function background(value) {
    for (const el of document.querySelectorAll(
      '#side,#topbar,#dock,#mobile-heading,#main footer,#content>.reading-tabs,#float-tools',
    ))
      el.inert = value;
  }
  function render(dt) {
    if (playing() && !drag) {
      state.time += dt * 0.001;
      if (!state.highlight && document.activeElement !== canvas) {
        state.yaw += dt * ((rich() ? 0.000045 : 0.000018) + drift);
        drift *= Math.pow(0.992, dt);
      }
    }
    state.depth =
      !playing() || Math.abs(state.depth - animateTo) < 0.003
        ? animateTo
        : mix(state.depth, animateTo, 1 - Math.exp(-dt / 128));
    if (state.depth === 0 && focus < 0) state.group = -1;
    board.draw(state);
  }
  function results() {
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    const matched = paths.filter((p) => {
      const text = [p.title, p.slug, p.cluster, p.question, ...p.keywords].join(' ').toLowerCase();
      return terms.every((t) => text.includes(t));
    });
    suggest.innerHTML =
      matched
        .map(
          (p) =>
            `<button data-map-pick="${p.slug}">${dot(p.track)}<span>${h(p.title)}</span><small>${p.done}/${p.n}</small></button>`,
        )
        .join('') || '<p>试试其他路线或论文简称。</p>';
    suggest.hidden = false;
    suggest.scrollTop = 0;
  }
  function inspect(event) {
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    const pin = board.hit(x, y, event.pointerType === 'touch');
    state.highlight = pin?.slug || '';
    canvas.classList.toggle('pointing', !!pin);
    tooltip.hidden = !pin;
    if (pin) {
      tooltip.textContent = pin.title + '　' + pin.done + ' / ' + pin.n;
      tooltip.style.left = clamp(x - 89, 6, rect.width - Math.min(202, rect.width - 12)) + 'px';
      tooltip.style.top = (y < 83 ? y + 22 : y - 70) + 'px';
    }
    loop.paint();
    return pin;
  }
  on(root, 'click', (e) => {
    const el = e.target.closest('button');
    if (!el) return;
    const d = el.dataset;
    if (d.mapPick) {
      select(d.mapPick);
      return;
    }
    if (Object.hasOwn(d, 'mapGroup')) {
      groupPick(d.mapGroup);
      return;
    }
    if (d.map === 'pause') {
      paused = !paused;
      drift = 0;
      localStorage.setItem('infra-map-paused', paused ? '1' : '0');
      controls();
      loop.paint();
    }
    if (d.map === 'fit') {
      state.yaw = 0;
      state.pitch = 0.58;
      drift = 0;
      groupPick('');
    }
    if (d.map === 'large') toggleEnlarged();
  });
  on(cluster, 'change', () => groupPick(cluster.value));
  on(search, 'focus', results);
  on(search, 'input', results);
  on(search, 'keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      const key = suggest.querySelector('button')?.dataset.mapPick;
      if (key) select(key);
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      suggest.querySelector('button')?.focus();
    }
  });
  on(suggest, 'keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (e.key === 'ArrowDown') e.target.nextElementSibling?.focus();
      else (e.target.previousElementSibling || search).focus();
    }
  });
  on(document, 'pointerdown', (e) => {
    if (!e.target.closest('.map-search')) suggest.hidden = true;
  });
  on(document, 'focusin', (e) => {
    if (!e.target.closest('.map-search')) suggest.hidden = true;
  });
  on(document, 'keydown', (e) => {
    if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
      if (!suggest.hidden) {
        suggest.hidden = true;
        search.blur();
      } else if (enlarged) toggleEnlarged();
    }
  });
  on(canvas, 'pointerdown', (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    drag = {
      x: e.clientX,
      y: e.clientY,
      prev: e.clientX,
      ts: e.timeStamp,
      yaw: state.yaw,
      pitch: state.pitch,
    };
    state.highlight = '';
    drift = 0;
    tooltip.hidden = true;
    canvas.setPointerCapture(e.pointerId);
    canvas.classList.add('dragging');
  });
  on(canvas, 'pointermove', (e) => {
    if (!e.isPrimary) return;
    if (!drag) {
      if (e.pointerType !== 'touch') inspect(e);
      return;
    }
    const gain = 4.5 / Math.max(canvas.clientWidth, 320);
    state.yaw = drag.yaw + (e.clientX - drag.x) * gain;
    state.pitch = clamp(drag.pitch - (e.clientY - drag.y) * gain * 0.28, 0.33, 0.87);
    drift = clamp(((e.clientX - drag.prev) * gain) / Math.max(9, e.timeStamp - drag.ts), -0.006, 0.006);
    drag.prev = e.clientX;
    drag.ts = e.timeStamp;
    loop.paint();
  });
  on(canvas, 'pointerup', (e) => {
    if (!drag) return;
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) {
      const pin = inspect(e);
      if (pin) select(pin.slug);
      drift = 0;
    }
  });
  on(canvas, 'lostpointercapture', () => {
    drag = null;
    canvas.blur();
    canvas.classList.remove('dragging');
    if (!playing()) drift = 0;
    loop.wake();
  });
  on(canvas, 'pointerleave', () => {
    if (!drag) {
      tooltip.hidden = true;
      state.highlight = '';
      loop.paint();
    }
  });
  on(canvas, 'keydown', (e) => {
    if (e.key === 'Enter') {
      location.hash = link('library', { topic: chosen.slug });
      return;
    }
    if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    const range = focus < 0 ? paths : groups[focus].rows;
    select(
      range[(range.indexOf(chosen) + (e.key === 'ArrowLeft' ? -1 : 1) + range.length) % range.length].slug,
    );
  });
  on(window, 'reader-motion', () => {
    controls();
    loop.paint();
  });
  if (prior?.focus) {
    focus = groupOf(chosen).id;
    state.group = focus;
    state.depth = animateTo = 1;
  }
  updateInfo();
  updateLabels();
  loop = viewport(wrap, render, {
    resize: board.resize,
    active: () => !drag && (playing() || state.depth !== animateTo),
    fps: () => (rich() ? (state.depth !== animateTo ? 46 : 26) : 14),
  });
  if (prior?.enlarged) toggleEnlarged();
  return {
    snapshot: () => ({ yaw: state.yaw, pitch: state.pitch, time: state.time, focus: focus >= 0, enlarged }),
    dispose() {
      abort.abort();
      loop.disconnect();
      previewCleanup();
      if (enlarged) background(false);
      document.body.classList.remove('big-map');
    },
  };
}
