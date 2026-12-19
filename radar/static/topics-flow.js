import { h, link, kinds } from './render.js';
import { icon } from './icons.js';

// A single scale for both ends: each event–tag association adds one unit
// of width. Only non-empty combinations have a path or a click target.
export function topicFlow(rows, params) {
  const counts = new Map();
  for (const row of rows)
    for (const tag of new Set(row.tags)) {
      if (!counts.has(tag)) counts.set(tag, { label: tag, n: 0, types: {} });
      const entry = counts.get(tag);
      entry.types[row.kind] = (entry.types[row.kind] || 0) + 1;
      entry.n++;
    }
  const top = [...counts.values()].sort((a, b) => b.n - a.n).slice(0, 5);
  if (!top.length) return '';
  const outlets = Object.keys(kinds)
    .map((key) => ({
      key,
      n: top.reduce((sum, tag) => sum + (tag.types[key] || 0), 0),
    }))
    .filter((d) => d.n);
  const height = Math.max(top.length, outlets.length) * 40;
  const max = Math.max(
    ...top.map((d) => d.n),
    ...outlets.map((d) => (d.n * outlets.length) / Math.max(top.length, outlets.length)),
  );
  const unit = Math.min(7, 27 / max);
  const steps = [];
  const gap = height / outlets.length;
  outlets.forEach((d, i) => {
    d.at = (i + 0.5) * gap - d.n * unit * 0.5;
  });
  function to(filters) {
    const args = { ...params, ...filters };
    delete args.item;
    return h(link('hot', args));
  }
  const label = (d) => h(d.label);
  const left = top
    .map((d, i) => {
      let y = (height * (i + 0.5)) / top.length - d.n * unit * 0.5;
      for (const [j, category] of outlets.entries()) {
        const key = category.key,
          n = d.types[key] || 0;
        if (!n) continue;
        const size = n * unit;
        const b = category.at;
        const u = y + size;
        const v = b + size;
        const bend = (p, q) => `M0 ${p} C241 ${p} 230 ${q} 470 ${q}`;
        const path = `${bend(y, b)} L470 ${v} C230 ${v} 241 ${u} 0 ${u} Z`;
        const info = `${label(d)} · ${kinds[key]}　${n} 个关联`;
        steps.push(`<a href="${to({ kind: key, tag: d.label })}" aria-label="${info}" class="stream-path ${key}" data-stream-from="${i}" data-stream-to="${j}" data-tip="${info}">
       <title>${info}</title><path class="braid" d="${path}" fill="url(#ribbon-${key})"/>
       <path class="thread" d="${bend(y + size * 0.5, b + size * 0.5)}" pathLength="1"/>
       <path class="target" d="${bend(y + size * 0.5, b + size * 0.5)}" stroke-width="${Math.max(size, 5)}"/>
       </a>`);
        y = u;
        category.at = v;
      }
      return `<a href="${to({ tag: d.label, kind: '' })}" data-stream-from="${i}" data-tip="${label(d)} · ${d.n} 个关联"><span>${label(d)}</span><b>${d.n}</b></a>`;
    })
    .join('');
  const right = outlets
    .map(
      ({ key, n }, i) =>
        `<a href="${to({ kind: key, tag: '' })}" class="${key}" data-stream-to="${i}" data-tip="${kinds[key]} · ${n} 个关联"><span>${kinds[key]}</span><b>${n}</b></a>`,
    )
    .join('');
  const description = '按当前热点的主题关联次数统计，一条可有多个主题';
  const action =
    params.kind || params.tag || params.track || params.unread || params.q
      ? '<a class="link-btn" href="#hot">清除筛选</a>'
      : '';
  return `<section class="panel stream-panel">
    <div class="panel-head"><h2>${icon('route', 19)}热点主题分布</h2><span>近 72 小时 · ${rows.length} 个热点</span>
    <span class="push"></span>${action}<button data-current class="plain" aria-label="暂停流线动效">${icon('pause', 15)}</button></div>
    <div class="streams-graph" data-bands="${Math.max(top.length, outlets.length)}">
      <div class="stream-inputs">${left}</div>
      <svg viewBox="0 0 470 ${height}" preserveAspectRatio="none" aria-label="当前列表内主题与类型的关联" class="stream-ribbons">
        <defs>${outlets
          .map(
            ({ key }) => `<linearGradient class="${key}" id="ribbon-${key}">
          <stop offset="0" stop-opacity=".84"/><stop offset=".4" stop-opacity=".42"/>
          <stop offset=".65" stop-opacity=".58"/><stop offset="1" stop-opacity="1"/>
        </linearGradient>`,
          )
          .join('')}</defs>
        ${steps.join('')}
      </svg>
      <div class="stream-outputs">${right}</div>
    </div>
    <div class="stream-footer"><span>${description}</span><output>选择流线查看对应热点</output></div>
  </section>`;
}

export function activateFlow() {
  const parent = document.querySelector('.streams-graph');
  if (!parent) return;
  const nodes = parent.querySelectorAll('a');
  const msg = document.querySelector('.stream-footer output');
  const caption = msg.textContent;
  function show(e) {
    const selected = e.target.closest('a');
    if (!selected || selected.contains(e.relatedTarget)) return;
    const { streamFrom: i, streamTo: j, tip } = selected.dataset;
    const off = e.type === 'pointerout' || e.type === 'focusout';
    parent.classList.toggle('is-hovered', !off);
    msg.textContent = off ? caption : tip;
    for (const n of nodes) {
      const a = n.dataset.streamFrom,
        b = n.dataset.streamTo;
      const match =
        (i === undefined || a === undefined || a === i) && (j === undefined || b === undefined || b === j);
      n.classList.toggle('matched', !off && match);
    }
  }
  for (const event of ['pointerover', 'pointerout', 'focusin', 'focusout'])
    parent.addEventListener(event, show);
}
