import { icon } from './icons.js';
import { h, link, dot, tracks, drawerHeader, empty, button } from './render.js';
import { href, bib, tabs } from './reading.js';

const depths = [
  [2, '入门'],
  [6, '核心'],
  [8, '完整'],
];
const label = (n) => depths.find(([d]) => d === n)?.[1] || '';
const depthText = (n) => (n === 8 ? '全部论文' : `前 ${n} 篇`);
const progress = (p) =>
  `<progress aria-label="计划阅读进度" max="${p.n || 1}" value="${p.done}"></progress>${p.done} / ${p.n} 篇`;
function goalText(p, goal) {
  if (!p.n) return '没有可见论文';
  if (p.done === p.n) return '全部读完';
  const weeks = goal ? Math.ceil((p.n - p.done) / goal) : 0;
  return weeks ? `按每周 ${goal} 篇，约需 ${weeks} 周` : `还有 ${p.n - p.done} 篇未读`;
}
function pathLine(p, guides) {
  return p.topics
    .map((s) => guides.get(s)?.title)
    .filter(Boolean)
    .map(h)
    .join(' → ');
}
function cover(p, index, guides, goal) {
  const track = p.track || guides.get(p.topics[0])?.track || 'infra';
  const url = p.id ? { plan: p.id } : { program: p.slug };
  const n = String(index + 1).padStart(2, '0');
  const code = p.id ? (p.active ? '当前学习' : '已保存') : tracks[track];
  return `<a class="plan-tile panel ${track}" href="${href('plans', url)}">
  <div class="plan-meta">${dot(track)}${code}<span class="push"></span>${p.id ? label(p.depth) : n} ${icon('external', 15)}</div>
  <h3>${h(p.title)}</h3><p>${p.question ? h(p.question) : pathLine(p, guides)}</p>
  ${p.id ? '' : `<div class="plan-strip" aria-hidden="true">${p.topics.map((topic, j) => `<span class="${guides.get(topic)?.track || track}" title="${h(guides.get(topic)?.title)}"><i></i>${j === p.topics.length - 1 ? '' : `<u></u>`}</span>`).join('')}</div>`}
  <div class="plan-foot">${p.id ? progress(p) : `<span>${p.topics.length} 条路线 · 入门 ${p.n} 篇</span><span class="push"></span>${goalText(p, goal)}`}</div>
 </a>`;
}
function listPage(data, p) {
  const guides = new Map(data.guides.map((g) => [g.slug, g]));
  const selected = guides.get(p.topic);
  const examples = data.examples.filter(
    (c) => (!p.track || c.track === p.track) && (!p.topic || c.topics.includes(p.topic)),
  );
  const mine = data.plans.filter((c) => !p.topic || c.topics.includes(p.topic));
  const grid = (rows) =>
    `<div class="plan-grid">${rows.map((item, i) => cover(item, i, guides, data.goal)).join('')}</div>`;
  return `<div class="plan-title">
   <div><h2>${selected ? `包含「${h(selected.title)}」的计划` : '从一个研究问题开始'}</h2>
     <p>${selected ? '查看涉及这条路线的专题，也可以自己组合其他方向。' : '挑一个专题，先读每条路线的两篇入门，再按需加深。已读进度自动计入。'}</p></div>
   <button class="primary" data-plan="new">${icon('plus', 16)}自定义计划</button>
  </div>
  ${selected ? '<a class="link-btn" href="#plans">← 返回全部计划</a>' : ''}
  ${mine.length ? `<div class="plan-section"><h3>我的计划 <span>${mine.length}</span></h3></div>${grid(mine)}` : ''}
  <div class="plan-section"><h3>精选专题 <span>${examples.length}</span></h3>
   <div class="watch-filters">${[
     ['', '全部'],
     ['infra', 'AI Infra'],
     ['agent', 'Agent'],
   ]
     .map(
       ([track, name]) =>
         `<a href="${href('plans', { track, topic: p.topic })}" ${(p.track || '') === track ? 'aria-current="page"' : ''}>${name}</a>`,
     )
     .join('')}</div>
  </div>
  ${examples.length ? grid(examples) : empty('没有符合条件的专题', '请选择其他方向或自定义学习计划。', false)}`;
}

function chapter(block, index, next) {
  const current = next?.topic === block.slug;
  const done = block.papers.length > 0 && block.progress === block.papers.length;
  const num = String(index + 1).padStart(2, '0');
  return `<section class="panel chapter ${block.track} ${current ? 'current-block' : ''}">
   <div class="chapter-head"><span class="chapter-no">${done ? icon('check', 19) : num}</span>
    <div><span>${tracks[block.track]} · ${h(block.cluster)}</span>
     <h3><a href="#library?topic=${block.slug}">${h(block.title)} ${icon('external', 14)}</a></h3></div>
     <b>${block.progress} / ${block.papers.length}</b></div>
    <p>${h(block.question)}</p>
    ${
      block.papers
        .map(
          (
            row,
          ) => `<div class="chapter-item ${row.id === next?.id ? 'upnext' : ''} ${row.read_at ? 'complete' : ''}">
      <button data-read="${row.id}" data-value="${row.read_at ? '0' : '1'}" aria-pressed="${!!row.read_at}" aria-label="${row.read_at ? '标为未读' : '标为已读'} · ${h(row.name)}">${icon('check', 13)}</button>
      <button data-open="${row.id}"><strong>${h(row.name)}</strong><span>${h(row.method)}</span>${row.id === next?.id ? '<b>下一篇</b>' : ''}<small>${h(row.venue)} · ${row.year}</small>${icon('right', 14)}</button>
     </div>`,
        )
        .join('') || '<p class="fine">这部分暂时没有可读论文，可检查已隐藏列表或路线内容。</p>'
    }
     <details class="self-test"><summary>读后自测</summary><p>${h(block.exercise)}</p></details>
   </section>`;
}
function detailPage(data, p) {
  const sample = data.examples.find((x) => x.slug === (p.template || p.slug));
  const joined = sample && data.plans.find((x) => x.template === sample.slug);
  const track = p.blocks[0]?.track || 'infra';
  const available = p.n > 0;
  return `<div class="route-line"><a href="#plans">${icon('left', 15)}全部计划</a><span class="push"></span>
    ${p.id && available ? `<a href="/api/notebook.md?plan=${p.id}" class="border-btn" download>${icon('download', 15)}计划手记</a>${bib({ plan: p.id }, '引用')}` : ''}
    <button class="border-btn" data-plan="edit">${icon('note', 15)}${p.id ? '编辑计划' : '调整路线'}</button></div>
  <section class="plan-intro panel ${track}">
    <div class="intro-copy"><div class="study-kicker">${dot(track)}${p.id ? (p.active ? '当前计划' : '已保存') : '精选专题'}　/　${p.topics.length} 条路线　/　每条 ${depthText(p.depth)}</div>
     <h2>${h(p.title)}</h2>${sample ? `<p>${h(sample.question)}</p><p>${h(sample.outcome)}</p>` : '<p>从第一篇未读论文继续。隐藏条目不计入进度，归档会保留已读状态。</p>'}
     ${!p.id ? `<nav class="depths" aria-label="阅读深度">${depths.map(([v, name]) => `<a href="${href('plans', { program: p.slug, depth: v })}" ${v === p.depth ? 'aria-current="page"' : ''}>${name} <small>${depthText(v)}</small></a>`).join('')}</nav>` : ''}
    </div>
    <div class="intro-progress"><div>${progress(p)}</div>
    <p>${goalText(p, data.goal)}</p>
    ${
      p.id
        ? `${p.next ? `<button class="primary" data-open="${p.next.id}">${icon('book', 16)}${p.done ? '继续阅读' : '开始阅读'}</button>` : ''}
      <div class="plan-actions"><button class="link-btn" data-plan="activate">${p.active ? '暂停计划' : '设为当前'}</button><button class="link-btn" data-plan="delete">移除计划</button></div>`
        : joined
          ? `<a href="#plans?plan=${joined.id}" class="primary">打开我的计划 ${icon('next', 15)}</a><button data-plan="edit" class="link-btn">另存一份</button>`
          : `<button data-plan="start" class="primary" ${available ? '' : 'disabled'}>${icon('plus', 16)}加入我的计划</button>`
    }
    </div>
  </section>
  <div class="chapter-list">${p.blocks.map((b, i) => chapter(b, i, p.next)).join('')}</div>
  ${p.n && p.done === p.n ? `<div class="plan-finish panel"><b>计划已读完</b><a href="#review">复习卡片 →</a><a href="#plans">选择新专题 →</a></div>` : ''}`;
}

export function plans(data, p) {
  const notFound = !!(p.plan || p.program) && !data.detail;
  return `${tabs('plans')}${data.detail ? detailPage(data, data.detail) : notFound ? `<div class="blank-state panel"><h2>这个学习计划已不可用</h2><a href="#plans" class="border-btn">查看全部计划</a></div>` : listPage(data, p)}`;
}

function form(initial) {
  return `${drawerHeader('学习计划')}<div class="drawer-body">
  <h2 id="drawer-title">${initial.id ? '编辑计划' : '自定义计划'}</h2>
  <form id="plan-form" class="work-form">
   <label>计划名称<input name="title" maxlength="60" value="${h(initial.title)}" placeholder="例如，读懂多租户安全" required autocomplete="off" autofocus></label>
   <label>每条路线的阅读深度<select name="depth">${depths.map(([v, label]) => `<option value="${v}" ${initial.depth === v ? 'selected' : ''}>${label} · ${depthText(v)}</option>`).join('')}</select></label>
   <div class="plan-picks"><div class="plan-form-line"><h3>阅读顺序</h3><small id="plan-count"></small></div><div id="ordered"></div></div>
   <div class="plan-picker"><label>添加路线<input type="search" placeholder="搜索两个方向的路线" aria-label="搜索路线" autocomplete="off" id="plan-query"></label>
   <div id="select-topics"></div></div>
   <div class="form-actions"><button class="primary" type="submit">${initial.id ? '保存调整' : '保存并开始'}</button><span class="muted">原有进度自动保留</span></div>
  </form></div>`;
}

export function controller({ getData, state, request, close, open, toast, reload }) {
  let draft;
  function draw() {
    const all = getData().guides;
    const selected = draft.topics.map((slug) => all.find((r) => r.slug === slug)).filter(Boolean);
    document.querySelector('#plan-count').textContent = selected.length + ' 条路线';
    document.querySelector('#ordered').innerHTML =
      selected
        .map(
          (g, i) => `<div>${dot(g.track)}
      <span>${h(g.title)}</span>
      ${button('up', '上移 ' + g.title, `type="button" data-order="${i}" data-shift="-1" ${!i ? 'disabled' : ''}`)}
      ${button('down', '下移 ' + g.title, `type="button" data-order="${i}" data-shift="1" ${i === selected.length - 1 ? 'disabled' : ''}`)}
      ${button('x', '移出 ' + g.title, `type="button" data-order="${i}" data-shift="0"`)}</div>`,
        )
        .join('') || '<p>从下方选择路线，可以混合两个方向。</p>';
    const q = document.querySelector('#plan-query').value.trim().toLowerCase();
    document.querySelector('#select-topics').innerHTML =
      all
        .filter(
          (g) =>
            !draft.topics.includes(g.slug) &&
            [g.slug, g.title, g.question, g.cluster, tracks[g.track]].join(' ').toLowerCase().includes(q),
        )
        .map(
          (g) =>
            `<button type="button" data-pick-path="${g.slug}">${dot(g.track)}<span>${h(g.title)}</span>${icon('plus', 16)}</button>`,
        )
        .join('') || '<p>没有其他符合条件的路线。</p>';
  }
  function preview(base) {
    draft = {
      id: base?.id,
      version: base?.version,
      template: base?.template || base?.slug || '',
      title: base?.title || '',
      topics: base ? [...base.topics] : state().params.topic ? [state().params.topic] : [],
      depth: base?.depth || 2,
    };
    open(form(draft));
    draw();
  }
  async function apply(values) {
    const key = values.id;
    const path = '/api/plans' + (key ? '/' + key : '');
    const { title, topics, depth, version, template } = values;
    if (!title.trim() || !topics.length) throw new Error('请填写计划名称并选择至少一条路线');
    const created = await request(path, key ? 'PATCH' : 'POST', { title, topics, depth, version, template });
    if (document.querySelector('#plan-form')) await close();
    const dest = link('plans', { plan: created.id });
    if (location.hash === dest) await reload();
    else location.hash = dest;
    toast(key ? '学习计划已更新' : '已添加到研究台');
  }
  async function act(d) {
    const p = getData().detail;
    if (d.plan === 'new') return preview(null);
    if (d.plan === 'edit') return preview(p);
    if (d.plan === 'start') return apply({ ...p, template: p.slug });
    if (d.plan === 'delete') {
      if (confirm('移除这个学习计划？论文、笔记和已读进度都会保留。')) {
        await request('/api/plans/' + p.id, 'DELETE', { version: p.version });
        location.hash = '#plans';
        toast('计划已移除，进度已保留');
      }
      return;
    }
    if (d.plan === 'activate') {
      await request('/api/plans/' + p.id, 'PATCH', { version: p.version, active: !p.active });
      await reload();
      toast(p.active ? '已暂停，保留所有进度' : '已设为当前学习计划');
      return;
    }
    if (d.pickPath) {
      if (!draft.topics.includes(d.pickPath)) draft.topics.push(d.pickPath);
      document.querySelector('#plan-query').value = '';
    }
    if (d.order) {
      const i = Number(d.order),
        step = Number(d.shift);
      const [slug] = draft.topics.splice(i, 1);
      if (step) draft.topics.splice(i + step, 0, slug);
    }
    draw();
  }
  document.addEventListener('input', (e) => {
    if (e.target.id === 'plan-query') draw();
  });
  document.addEventListener('keydown', (e) => {
    if (e.target.id !== 'plan-query' || e.isComposing || e.key !== 'Enter') return;
    e.preventDefault();
    const first = document.querySelector('#select-topics button');
    if (first && !first.nextElementSibling) first.click();
    else first?.focus();
  });
  async function submit(el) {
    return apply({ ...draft, title: el.elements.title.value.trim(), depth: Number(el.elements.depth.value) });
  }
  return { act, submit };
}
