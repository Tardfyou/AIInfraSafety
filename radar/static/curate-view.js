import { icon } from './icons.js';
import { h, button, dot, tracks, drawerHeader, time, empty } from './render.js';
import { tabs, href } from './reading.js';

export const stages = ['', '入门必读', '核心方法', '进阶对照'];
const digits = (n) => String(n).padStart(2, '0');
const selected = (a, b) => (a === b ? 'selected' : '');
const command = (action, symbol, label, cls = 'border-btn', extra = '') =>
  `<button type="button" class="${cls}" data-editor="${action}" ${extra}>${icon(symbol, 16)}${label}</button>`;
const dialog = (head, title, body) =>
  `${drawerHeader(head)}<div class="drawer-body editorial"><h2 id="drawer-title">${h(title)}</h2>${body}</div>`;
const stateLabel = (p) =>
  p.hidden ? '个人已隐藏' : p.imported ? '个人导入' : p.live ? '实时收录' : p.edited ? '本机编辑' : '';
const grip = `<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true">${[5, 10, 15].map((y) => [8, 13].map((x) => `<circle cx="${x}" cy="${y}" r="1.35" fill="currentColor"/>`).join('')).join('')}</svg>`;

function paperRow(p, i, rows) {
  const info = stateLabel(p);
  const id = `data-pid="${p.id}"`;
  return `<li class="editor-row" ${id} data-stage="${p.stage}">
   <span class="drag" aria-hidden="true" draggable="true" title="拖动调整阅读顺序">${grip}</span>
   <input type="checkbox" data-paper-check value="${p.id}" aria-label="选择 ${h(p.name)}">
   <span class="editor-pos">${digits(i + 1)}</span>
   <div class="editor-row-main">
    <div><span class="stage-label">${stages[p.stage]}</span><span>${h(p.method)}</span>${p.done ? ' <span class="editor-read">' + icon('check', 13) + '已读</span>' : ''}${info ? `<span class="editor-info">${info}</span>` : ''}</div>
    <button data-open="${p.id}" title="查看论文详情">${h(p.name)}${p.zh ? ' · ' + h(p.zh) : ''}</button>
    <small>${h(p.venue)} · ${p.year}　${h(p.title)}</small>
   </div>
   <div class="editor-row-tools">
    ${button('up', '上移 ' + p.name, `data-editor="up" ${i === 0 ? 'disabled' : ''}`)}
    ${button('down', '下移 ' + p.name, `data-editor="down" ${i === rows.length - 1 ? 'disabled' : ''}`)}
    ${command('edit', 'note', '编辑', 'link-btn', `aria-label="编辑 ${h(p.name)}"`)}
    ${command('remove', 'minus', '移出', 'link-btn remove-paper', `aria-label="移出 ${h(p.name)}"`)}
   </div>
 </li>`;
}

export function page(data) {
  const { current: g, routes, version, removed } = data;
  const items = g.papers;
  const count = routes.reduce((n, r) => n + r.n, 0);
  const active = routes.filter((r) => r.n).length;
  const graph = items
    .map(
      (p, i) =>
        `<button data-editor="jump" data-pid="${p.id}" data-stage="${p.stage}" title="${h(p.name)} · ${stages[p.stage]}" aria-label="定位第 ${i + 1} 篇 ${h(p.name)}"></button>`,
    )
    .join('');
  return `${tabs('curate')}
 <section id="curator" aria-label="精选编辑" data-version="${version}">
 <div class="editor-top">
  <div><span class="owner-marker">${icon('shield', 15)}站点所有者</span><span class="curated-stats">${active} 条路线　${count} 篇精选</span></div>
  <div>
  ${command('new-route', 'plus', '新建路线', 'link-btn')}
  ${command('trash', 'inbox', '回收站' + (removed.length ? ' ' + removed.length : ''), 'link-btn')}
  ${command('history', 'clock', '版本记录', 'link-btn')}
  </div>
 </div>
 <div id="curate-drafts" hidden></div>
 <section class="panel editor-overview ${g.track}">
  <div class="editor-route">
   <div><div class="editor-location">${dot(g.track)}${tracks[g.track]}<span>/</span>${h(g.group)}${command('switch', 'loops', '切换路线', 'link-btn')}</div>
   <h2>${h(g.title)}</h2><p>${h(g.question)}</p>
   <div class="editor-shortcuts">
    ${command('route', 'note', '编辑路线', 'border-btn')}
    ${items.length ? `<a class="link-btn" href="${href('library', { topic: g.slug })}">读者视图 ${icon('next', 15)}</a>` : '<span class="fine">添加首篇论文后在目录中显示</span>'}
   </div></div>
   ${items.length ? `<a class="editor-art" href="#atlas?topic=${g.slug}" title="在地图中定位" aria-label="在地图中定位"><canvas data-diagram="${g.slug}" aria-hidden="true"></canvas></a>` : ''}
  </div>
  <div class="editor-summary">
   <div class="editor-total"><strong>${items.length}</strong> 篇论文 <span class="push"></span>${items.length ? `已读 ${items.filter((p) => p.done).length} 篇` : '尚无论文'}</div>
   <div class="stage-bar">${graph}</div>
   <div class="stage-counts">${stages
     .slice(1)
     .map(
       (s, i) =>
         `<span data-stage="${i + 1}">${s.slice(0, 2)} <b>${items.filter((p) => p.stage === i + 1).length}</b></span>`,
     )
     .join('')}</div>
  </div>
 </section>
 <section class="panel editor-list">
  <div class="editor-bar">
    <div><h2>阅读顺序</h2><small>${version ? `已保存 · 第 ${version} 版` : '内置目录'}</small></div>
    <div>${command('lookup', 'search', '从资料库选取')}${command('add', 'plus', '添加论文', 'primary')}</div>
  </div>
  ${
    items.length
      ? `<div class="editor-batch"><label><input type="checkbox" id="all-papers">全选</label>
    <span id="reorder-tip">拖动左侧手柄或使用箭头排序</span><span class="push"></span>
    <button id="remove-selected" class="link-btn remove-paper" data-editor="remove-selected" hidden></button>
    ${command('undo', 'reset', '撤销上次修改', 'link-btn', version ? '' : 'hidden')}
  </div>
  <ol class="editor-rows">${items.map(paperRow).join('')}</ol>`
      : empty('开始编排这条路线', '从资料库选择论文，或录入一篇新论文。', false)
  }
 </section>
 <p class="editor-help">改动保存在本站，会同步到路线地图和学习计划。移出精选会保留个人阅读记录和笔记。</p>
 </section>`;
}

export function picker(data) {
  return dialog(
    '精选管理',
    '切换路线',
    `
 <label class="editor-search">${icon('search', 16)}<input type="search" aria-label="搜索路线" id="editor-filter" placeholder="搜索路线、简称或分组" autofocus></label>
 <div class="choice-list" id="route-options">${data.routes
   .map(
     (
       r,
     ) => `<a href="#curate?topic=${r.slug}" data-term="${h([r.slug, r.title, r.group, tracks[r.track]].join(' '))}" ${r.slug === data.current.slug ? 'aria-current="true" data-do="close"' : ''}>
  ${dot(r.track)}<span><b>${h(r.title)}</b><small>${tracks[r.track]} · ${h(r.group)}${r.edited ? ' · 已编辑' : ''}</small></span><small>${r.n ? r.n + ' 篇' : '空路线'}</small>${icon('right', 14)}</a>`,
   )
   .join('')}</div>
 <p class="fine" id="editor-empty" hidden>没有匹配的路线。</p>`,
  );
}

export function lookup() {
  return dialog(
    '添加论文',
    '从资料库选取',
    `<p class="fine">可选择已有题录进入精选，也可在已有路线中定位。</p>
 <label class="editor-search">${icon('search', 16)}<input type="search" aria-label="搜索资料库" placeholder="论文、作者、DOI 或 arXiv 编号" id="candidate-query" autofocus></label>
 <div class="lookup-options">${[
   ['any', '全部'],
   ['live', '实时论文'],
   ['saved', '收藏'],
   ['imported', '个人导入'],
   ['curated', '已精选'],
 ]
   .map(
     ([k, n]) => `<button data-editor="scope" data-scope="${k}" aria-pressed="${k === 'any'}">${n}</button>`,
   )
   .join('')}</div>
 <div class="choice-list" id="candidates" aria-live="polite">查询中…</div>`,
  );
}

export function searchResults(rows) {
  return (
    rows
      .map(
        (p, i) => `<button type="button" data-editor="candidate" data-index="${i}">${dot(p.track)}<span>
 <b>${h(p.zh || p.title)}</b><small>${h(p.venue)} ${p.year || ''}${p.topic ? ' · 已精选 · ' + h(p.route_title) : p.private ? ' · 个人导入' : p.saved ? ' · 已收藏' : ''}</small>
 </span>${icon(p.topic ? 'right' : 'plus', 17)}</button>`,
      )
      .join('') || '<p class="fine">本机尚未收录匹配的题录。</p>' + command('add', 'plus', '手动添加')
  );
}

function field(key, label, value, limit, options = {}) {
  const { optional = false, lines = 0, placeholder = '', type = 'text', extra = '' } = options;
  const attr = `name="${key}" maxlength="${limit}" placeholder="${h(placeholder)}" ${optional ? '' : 'required'} ${extra}`;
  return `<label>${label}${optional ? '（选填）' : ''}${lines ? `<textarea rows="${lines}" ${attr}>${h(value)}</textarea>` : `<input type="${type}" value="${h(value)}" ${attr}>`}</label>`;
}
function actions(label) {
  return `<div role="alert" class="editor-error" hidden></div>
   <div class="editor-actions">
   <button class="primary" type="submit">${icon('check', 16)}${label}</button>
   <button type="button" data-do="close" class="border-btn">关闭</button>
   <span class="push"></span><output class="draft-note">保存后立即生效</output></div>`;
}
const joinNames = (v) =>
  Array.isArray(v)
    ? v.join('\n')
    : String(v || '')
        .split(' · ')
        .join('\n');
export function positions(n, place) {
  return Array.from(
    { length: n },
    (_, i) =>
      `<option value="${i + 1}" ${selected(i + 1, place)}>第 ${i + 1} 篇${i === n ? ' · 末尾' : ''}</option>`,
  ).join('');
}
export function paperForm(data, p = {}, id = '') {
  const topic = p.topic || p.target || data.current.slug;
  const target = data.routes.find((r) => r.slug === topic) || data.current;
  const edit = data.current.papers.find((r) => r.id === id);
  const n = target.n + Number(edit?.topic !== topic);
  const fields = `
 <form class="work-form editorial-form" id="paper-editor" autocomplete="off" data-edit-id="${id}" data-editor-version="${data.version}">
   ${
     !id
       ? `<details class="citation-helper"><summary>${icon('import', 15)}粘贴 BibTeX 或 RIS 自动填入题录</summary>
   <textarea id="editor-citation" aria-label="粘贴单条题录" rows="4" placeholder="粘贴一条 BibTeX 或 RIS 记录"></textarea>
   ${command('parse', 'check', '填入题录')}<output id="citation-status"></output></details>`
       : ''
   }
   ${p.private ? '<p class="fine">个人导入文献仅本人可见。加入精选后原有笔记与收藏会保留。</p>' : ''}
   <label>所属路线<select name="topic" required>${data.routes.map((r) => `<option value="${r.slug}" ${selected(topic, r.slug)}>${tracks[r.track]}　/　${h(r.title)}</option>`).join('')}</select></label>
   <div class="form-pair"><label>学习阶段<select name="stage">${stages
     .slice(1)
     .map((t, i) => `<option value="${i + 1}" ${selected(i + 1, Number(p.stage) || 2)}>${t}</option>`)
     .join('')}</select></label>
   <label>阅读顺序<select name="position">${positions(n, Math.min(n, Number(p.position) || n))}</select></label></div>
   <h3>论文题录</h3>
   ${field('url', '原文网址、DOI 或 arXiv 编号', p.url, 3000, { placeholder: 'https://…', extra: id ? 'readonly' : '' })}
   ${id ? '<p class="fine">原文用于关联阅读记录。另一篇论文请作为新条目收录。</p>' : ''}
   ${field('title', '原始题名', p.title, 700, { lines: 2 })}
   <div class="form-pair">${field('name', '论文简称', p.name, 100, { placeholder: '如 PagedAttention' })}${field('zh', '中文短标题', p.zh, 260, { optional: true })}</div>
   <div class="form-pair">${field('venue', '发表来源', p.venue, 140, { placeholder: '如 SOSP 或 arXiv' })}${field('year', '发表年份', p.year, 4, { type: 'number', extra: `min="1900" max="${data.today.slice(0, 4)}"` })}</div>
   ${field('authors', '作者，按原文顺序', joinNames(p.authors), 6600, { lines: 3, placeholder: '每行一位，或用分号分隔' })}
   <details class="publication-extra" ${p.publication_title || p.publication_authors?.length ? 'open' : ''}>
    <summary>正式发表版本与引用信息 ${p.publication ? '· 已填写' : ''}</summary>
    <p class="fine">预印本与正式题录有差异时填写。导出引用时会优先采用这里的记录。</p>
    ${field('publication', '正式链接或 DOI', p.publication, 3000, { optional: true })}
    ${field('publication_title', '正式题名', p.publication_title, 700, { optional: true, lines: 2 })}
    ${field('publication_authors', '正式作者列表', joinNames(p.publication_authors), 6600, { optional: true, lines: 2 })}
   </details>
   <h3>学习导读</h3>
   ${field('method', '研究方法', p.method, 120, { placeholder: '用一个短语概括论文的核心方法' })}
   ${field('guide', '推荐理由', p.guide, 2400, { lines: 4, placeholder: '论文解决了什么问题？重点读哪些方法、实验或局限？' })}
   ${field('question', '带着问题读', p.question, 600, { lines: 2, placeholder: '读完后应当能回答什么？' })}
   ${actions(id ? '保存论文' : '加入精选')}
 </form>`;
  return dialog('精选管理', id ? '编辑论文' : '添加论文', fields);
}

export function routeForm(data, g = {}, id = '') {
  const groups = Array.from(new Map(data.routes.map((r) => [r.group, r])).values());
  return dialog(
    '精选管理',
    id ? '编辑路线' : '新建路线',
    `
 <form class="work-form editorial-form" id="route-editor" autocomplete="off" data-edit-id="${id}" data-editor-version="${data.version}">
  <label>研究方向与分组<select name="group">${groups.map((r) => `<option value="${h(r.group)}" ${selected(r.group, g.group || data.current.group)}>${tracks[r.track]}　/　${h(r.group)}</option>`).join('')}</select></label>
  ${field('title', '路线名称', g.title, 60)}
  ${field('question', '研究问题', g.question, 500, { lines: 2, placeholder: '用一个问题概括这条路线' })}
  ${field('sequence', '学习顺序', g.sequence, 2000, { lines: 3, placeholder: '先掌握哪些基础？如何过渡到前沿方法？' })}
  ${field('current', '研究进展', g.current, 2000, { lines: 4 })}
  ${field('exercise', '读后检验', g.exercise, 1000, { lines: 3 })}
  ${field('terms', '关注匹配词', Array.isArray(g.terms) ? g.terms.join('，') : g.terms, 1600, { optional: true, lines: 2, placeholder: '如 KV cache，key-value caching，缓存隔离' })}
  <p class="fine">用逗号或换行分开，最多 20 个词。标题命中任意一个词即可进入近期论文和关注结果。内置路线会保留原有匹配规则，新路线留空时使用路线名称。</p>
  <fieldset class="editor-links">
    <legend>延伸阅读 · 最多 6 条</legend>
    <div id="picked-neighbors"></div>
    <select aria-label="添加延伸阅读路线" id="choose-neighbor"><option value="">选择相关路线…</option>
    ${data.routes
      .filter((r) => r.slug !== id)
      .map((r) => `<option value="${r.slug}">${tracks[r.track]}　/　${h(r.title)}</option>`)
      .join('')}</select>
    <p class="fine">这些推荐也会显示在路线地图上。可以先移出、再按希望的顺序添加。</p>
  </fieldset>
  ${actions(id ? '保存路线' : '新建路线')}
 </form>`,
  );
}

export function neighbors(routes, choices) {
  return choices
    .map((slug) => {
      const r = routes.find((g) => g.slug === slug);
      return r
        ? `<button type="button" data-neighbor="${slug}" data-editor="detach" aria-label="移出延伸阅读 ${h(r.title)}">${dot(r.track)}${h(r.title)}${icon('x', 15)}</button>`
        : '';
    })
    .join('');
}

export function bin(data) {
  return dialog(
    '精选管理',
    '回收站',
    `<p class="fine">移出精选不会清除原有书架和阅读记录。恢复后，论文会按原来的阶段和顺序放回路线。</p>
 <div class="choice-list restore-list">${
   data.removed
     .map((p) => {
       const r = data.routes.find((r) => r.slug === p.topic);
       return `<div><span><b>${h(p.name)} · ${p.year}</b><small>${h(r?.title)}　/　第 ${p.last_position} 篇　/　${stages[p.stage]}</small><small>${time(p.removed, true)} 移出</small></span>
    ${command('restore', 'reset', '恢复', 'border-btn', `data-pid="${p.id}"`)}</div>`;
     })
     .join('') || empty('回收站为空', '移出路线的论文会显示在这里。', false)
 }</div>
 <div class="editor-error" role="alert" hidden></div>`,
  );
}

export function historyPanel(data) {
  return dialog(
    '精选管理',
    '版本记录',
    `<p class="fine">保留最近 80 次发布。恢复会同时撤销所选版本及其后的目录修改，并生成一条可再次撤销的新记录。个人进度与笔记不受影响。</p>
 <div class="choice-list restore-list">${
   data.history
     .map(
       (row) => `<div>
 <span><small>第 ${row.version} 版 · ${time(row.moment, true)}</small><b>${h(row.label)}</b></span>
 ${command('rollback', 'reset', row.version === data.version ? '撤销' : '恢复到此前', 'link-btn', `data-before="${row.version}"`)}</div>`,
     )
     .join('') || empty('还没有修改', '首次保存后可以在这里恢复旧版。', false)
 }</div>`,
  );
}

export function confirmation(title, blurb, changes, action, buttonLabel) {
  return dialog(
    '精选管理',
    title,
    `<p class="editor-copy">${h(blurb)}</p><ul class="confirm-items">${changes.map((p) => `<li>${h(p)}</li>`).join('')}</ul>
 <div class="editor-error" role="alert" hidden></div>
 <div class="item-actions">${command(action, 'check', buttonLabel, 'primary')}<button class="border-btn" data-do="close">取消</button></div>`,
  );
}
