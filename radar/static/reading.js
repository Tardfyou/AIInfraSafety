import { icon } from './icons.js';
import {
  h,
  link,
  ext,
  dot,
  tracks,
  num,
  select,
  alternate,
  drawerHeader,
  button,
  compareButton,
  rowTitle,
  evidence,
  personalTags,
} from './render.js';

const total = (rows, key) => rows.reduce((n, r) => n + (r[key] || 0), 0);
const idx = (n) => String(n).padStart(2, '0');
const stages = ['全部阶段', '入门必读', '核心方法', '进阶对照'];
const slots = {
  saved: '全部收藏',
  queued: '稍后读',
  reading: '阅读中',
  done: '已读',
  archive: '已归档',
  notes: '我的笔记',
  recent: '最近打开',
  pinned: '已置顶',
  imported: '个人导入',
};
export const href = (view, p) => h(link(view, p));
const queryString = (p) => h(new URLSearchParams(Object.entries(p).filter(([, v]) => v)).toString());
export function bib(p, label = '导出 BibTeX') {
  return `<a class="border-btn bib" href="/api/citations.bib?${queryString(p)}" download>${icon('download', 15)}${label}</a>`;
}
export function tabs(view) {
  return `<nav class="reading-tabs" aria-label="阅读方式">${[
    ['library', '精选路线'],
    ['plans', '学习计划'],
    ['papers', '实时论文'],
    ['saved', '我的书架'],
  ]
    .map(([v, n]) => `<a href="#${v}" ${view === v ? 'aria-current="page"' : ''}>${n}</a>`)
    .join('')}</nav>`;
}
function glyph(n) {
  const slope = (n % 5) * 0.4;
  const paths = Array.from({ length: 7 }, (_, i) => {
    const rad = i * 3.3 + 5;
    return `<ellipse cx="36" cy="34" rx="${rad}" ry="${rad * (0.29 + 0.15 * (n % 4))}" transform="rotate(${(n % 6) * 15 - i * (2 + 4 * slope)}, 36,34)" opacity="${0.35 + 0.08 * i}"/>`;
  }).join('');
  return `<svg viewBox="0 0 72 68" aria-hidden="true" class="book-art">${paths}<circle cx="36" cy="34" r="2.5"/></svg>`;
}

function progress(done, count) {
  return `<div class="study-meter"><progress max="${count || 1}" value="${done || 0}" aria-label="阅读进度"></progress><span>${done || 0} / ${count} 已读</span></div>`;
}
function strip(view, p, choices, key) {
  return `<div class="pills reading-pills">${choices.map(([s, n]) => `<a href="${href(view, { ...p, [key]: s })}" ${(p[key] || '') === s ? 'aria-current="page"' : ''}>${n}</a>`).join('')}</div>`;
}
export function linkedSearch(p, placeholder) {
  return `<form id="library-query" role="search"><label>${icon('search', 16)}<input type="search" name="q" value="${h(p.q || '')}" placeholder="${h(placeholder)}" aria-label="${h(placeholder)}" maxlength="160"></label><button class="primary" type="submit">查找</button></form>`;
}

function segments(g) {
  const names = { unread: '未读', later: '稍后读', reading: '阅读中', done: '已读' };
  return `<span class="path-segments" aria-label="逐篇进度">${g.states.map((s, i) => `<i data-status="${s}" title="${h(g.keywords[i])} · ${names[s]}"></i>`).join('')}</span>`;
}
export function overview(book, p, subscriptions = []) {
  const watching = new Set(subscriptions.map((f) => f.filters.topic));
  const short = localStorage.getItem('infra-path-layout') === 'rows';
  const track = p.track === 'agent' ? 'agent' : 'infra';
  const paths = book.paths.filter((a) => a.track === track);
  const groups = [...new Set(paths.map((a) => a.cluster))];
  const readings = total(paths, 'n'),
    seen = total(paths, 'done');
  const current =
    paths.filter((x) => x.next && x.last_change).sort((a, b) => b.last_change - a.last_change)[0] ||
    paths.find((x) => x.next) ||
    paths[0];
  return `${tabs('library')}
    <div class="library-top">
      <div class="track-picker" role="group" aria-label="研究方向">${['infra', 'agent']
        .map((k) => {
          const list = book.paths.filter((a) => a.track === k);
          return `<a href="#library?track=${k}" class="${k}" ${track === k ? 'aria-current="page"' : ''}>${dot(k)}<span>${tracks[k]}</span><small>${list.length} 条路线 · ${total(list, 'n')} 篇</small></a>`;
        })
        .join('')}</div>
      ${linkedSearch(p, '在全部精选中搜索论文、作者或方法')}
    </div>
    ${
      paths.length
        ? `<section class="study-lead panel ${track}">
        <div><div class="study-kicker">${current.done && current.next ? '继续上次的路线' : '从这里开始'} <i></i> ${h(current.cluster)}</div>
          <h2><a href="#library?topic=${current.slug}">${h(current.question)} ${icon('external', 20)}</a></h2>
          <p>${h(current.sequence)}</p></div>
        <div class="progress-card"><small>${tracks[track]} · 阅读进度</small><b>${seen} <em>/ ${readings}</em></b><progress value="${seen}" max="${readings}" aria-label="方向阅读进度"></progress></div>
      </section>
      <div class="path-toc">${groups.map((group, i) => `<button data-section="study-${i}">${idx(i + 1)}　${h(group)}</button>`).join('')}<span class="push"></span><a href="#library?catalog=curated&amp;track=${track}">按论文浏览 ${icon('next', 15)}</a></div>
      <div class="directory-tools"><label>${icon('search', 15)}<input id="path-filter" type="search" placeholder="快速定位路线、方法或代表作" aria-label="快速定位路线" autocomplete="off"></label>
        <select id="path-status" aria-label="筛选路线进度"><option value="">全部进度</option><option value="watch">已关注</option><option value="reading">进行中</option><option value="new">尚未开始</option><option value="later">有稍后读</option><option value="done">已完成</option></select>
        <div class="path-layout" role="group" aria-label="目录布局">${button('grid', '卡片视图', `data-layout="cards" aria-pressed="${!short}"`)}${button('list', '进度列表', `data-layout="rows" aria-pressed="${short}"`)}</div>
        <span id="path-matches" aria-live="polite">${paths.length} 条路线</span>
        <a href="${book.plan ? '#plans?plan=' + book.plan.id : '#plans'}" class="link-btn directory-plan">${icon('route', 15)}${book.plan ? '当前计划 · ' + book.plan.done + '/' + book.plan.n : book.examples + ' 个选读专题'}</a>
        <button class="link-btn" data-work="import">${icon('import', 15)}导入文献</button></div>
      <div id="no-paths" class="blank-state panel" hidden><h3>没有符合条件的路线</h3><p>可以尝试缩短关键词，或者切换方向。</p><button data-work="reset-paths" class="border-btn">清除筛选</button></div>
      <div id="path-directory" data-display="${short ? 'rows' : 'cards'}">
      <div class="path-legend">逐篇进度 <i data-status="done"></i> 已读 <i data-status="reading"></i> 阅读中 <i data-status="later"></i> 稍后读 <i data-status="unread"></i> 未读</div>
      ${groups
        .map(
          (group, i) =>
            `<section class="path-group" id="study-${i}"><h2><b>${idx(i + 1)}</b>${h(group)}</h2><div class="path-grid">${paths
              .filter((a) => a.cluster === group)
              .map(
                (
                  a,
                ) => `<a class="path-card panel ${track}" data-path="${a.slug}" data-watch="${watching.has(a.slug)}" href="#library?topic=${a.slug}">
        <div class="study-kicker">${a.first_year}–${a.last_year} <i></i> ${a.n} 篇 ${watching.has(a.slug) ? '<b>已关注</b>' : ''} ${icon('external', 17)}</div>
        <h3>${h(a.title)}</h3><p>${h(a.question)}</p>
        <div class="anchors">${glyph(paths.indexOf(a))}<span>${a.anchors.map(h).join('　·　')}</span></div>
        ${progress(a.done, a.n)}${segments(a)}</a>`,
              )
              .join('')}</div></section>`,
        )
        .join('')}
      </div><aside class="reading-help">按方法发展顺序编排，每条路线先读两篇入门。会议和期刊信息来自正式题录，只有开放版本时标出 arXiv。研究现状是基于所列论文的导读，点击题名可核对原题与出处。</aside>`
        : '<div class="empty">该方向暂无可见路线。</div>'
    }`;
}

export function guideTop(g, p, follow = '') {
  const filter = { topic: g.slug, stage: p.stage || '', shelf: p.shelf || '', q: p.q || '' };
  return `<div class="route-line"><a href="#library?track=${g.track}">${icon('left', 15)}${tracks[g.track]}</a> / ${h(g.cluster)}<span class="push"></span>${follow}${bib(filter, '本路线引用')}</div>
    <section class="panel path-intro ${g.track}">
      <div class="intro-head"><div><span class="study-kicker">${g.first_year}–${g.last_year}　/　${g.n} 篇精选</span>
      <h2>${h(g.title)}</h2></div>
      <div class="intro-action">${progress(g.done, g.n)}
        ${g.next ? `<button data-open="${g.next.id}" class="primary">${g.done ? '继续阅读' : '开始阅读'} ${icon('next', 15)}</button>` : '<span>本路线已完成</span>'}</div></div>
      <h3>${h(g.question)}</h3><p>${h(g.sequence)}</p>
      <div class="insight"><div><b>研究进展</b><p>${h(g.current)}</p></div><div><b>读后检验</b><p>${h(g.exercise)}</p></div></div>
    </section>
    <div class="route-filters">${strip(
      'library',
      filter,
      stages.map((txt, i) => [i ? String(i) : '', txt]),
      'stage',
    )}
    <span class="push"></span><a class="link-btn" href="#plans?topic=${g.slug}">${icon('route', 15)}相关计划</a><a class="link-btn" href="${href('library', { ...filter, shelf: p.shelf ? '' : 'unread' })}">${p.shelf ? '显示全部' : '只看未读'}</a>
    <button class="border-btn" data-do="queue-route">未读加入稍后读</button>
    <button class="border-btn" data-do="select">批量整理</button></div>`;
}

export function adjacent(g, paths) {
  const options = (g.next_topics || []).map((s) => paths.find((t) => t.slug === s)).filter(Boolean);
  return `<section class="path-group"><h2>接下来读什么</h2><div class="adjacent">${options.map((t) => `<a class="panel path-card ${t.track}" href="#library?topic=${t.slug}"><div class="study-kicker">${dot(t.track)}${tracks[t.track]} / ${h(t.cluster)} ${icon('external', 16)}</div><h3>${h(t.title)}</h3><p>${h(t.question)}</p>${progress(t.done, t.n)}</a>`).join('')}</div></section>`;
}
export function finder(p, result, venues = []) {
  return `<div class="route-line"><a href="${href('library', { track: p.track })}">${icon('left', 15)}方向目录</a><span>${num(result.total)} 篇精选</span><span class="push"></span>
    ${result.total ? bib(p, '导出筛选结果') + '<button class="border-btn" data-do="select">批量整理</button>' : ''}</div><div class="finder panel">${linkedSearch(p, '搜索全部精选')}
      ${select('track', '所有方向', Object.entries(tracks).slice(0, 2), p)}
      ${select(
        'stage',
        '全部阶段',
        stages.slice(1).map((s, i) => [String(i + 1), s]),
        p,
      )}
      ${select(
        'venue',
        '全部来源',
        [
          ['reviewed', '已核对出版信息'],
          ['arXiv', 'arXiv 题录'],
          ...venues.map((v) => [v.venue, v.venue + ' · ' + v.n]),
        ],
        p,
      )}
      ${select(
        'sort',
        p.q ? '按相关性' : '最近发表',
        [...(p.q ? [['new', '最近发表']] : []), ['old', '从早到晚'], ['path', '按阅读顺序']],
        p,
      )}
      <a class="link-btn" href="#library?catalog=curated">重置</a>
    </div>`;
}

export function actions(r) {
  const queue = r.queued_at ? '取消稍后读' : '稍后读';
  const archive = r.archived_at ? '取消归档' : r.read_at ? '归档' : '读完并归档';
  return `<span class="read-actions">
   ${!r.read_at ? `<button class="link-btn" data-state="queued" data-id="${r.id}" aria-pressed="${!!r.queued_at}">${icon(r.queued_at ? 'check' : 'clock', 14)}${queue}</button>` : ''}
   <button data-state="archived" data-id="${r.id}" aria-pressed="${!!r.archived_at}" class="link-btn">${icon(r.archived_at ? 'refresh' : 'inbox', 14)}${archive}</button></span>`;
}

export function pick(r, route = false) {
  return `<article class="pick panel ${r.track} ${r.read_at ? 'finished' : ''}" data-row="${r.id}">
    <div class="pick-kicker">
      <input type="checkbox" aria-label="选择 ${h(r.name)}" class="batch-box" value="${r.id}">
      <span>${route ? idx(r.position) + '　' : ''}${stages[r.stage]}</span>
      <a class="method" href="#library?topic=${r.topic}">${h(route ? r.method : r.route_title)}</a>
      <span class="push"></span><span class="paper-venue">${h(r.venue)} · ${r.year}</span>
      ${button('save', r.saved_at ? '取消收藏' : '收藏', `data-save="${r.id}" aria-pressed="${!!r.saved_at}"`, 'plain bookmark')}
    </div><h3><button data-open="${r.id}">${rowTitle(r)}</button></h3>${evidence(r)}
    <p class="paper-original">${alternate(r)}</p>
    <p class="paper-authors">${h(r.authors)}</p>
    <p class="reason">${h(r.guide)}</p>
    <p class="reader-question"><b>带着问题读</b>${h(r.question)}</p>
    ${r.pinned_at || r.labels?.length ? `<div class="chip-row">${personalTags(r)}</div>` : ''}
    <div class="pick-tools">
      <button class="link-btn" data-read="${r.id}" data-value="${r.read_at ? '0' : '1'}" aria-pressed="${!!r.read_at}">${icon('check', 14)}${r.read_at ? '已读' : '标为已读'}</button>${actions(r)}
      <span class="push"></span>${compareButton(r)}<button data-annotate="${r.id}" class="link-btn">${r.note ? '查看笔记' : '写笔记'}</button>
      ${ext(r.url, '原文', 'out')}</div>
    </article>`;
}

export function pathDetail(r) {
  if (!r.topic) return '';
  const path = r.path || [];
  const pos = path.findIndex((n) => n.id === r.id);
  const links = pos < 0 ? [] : [path[pos - 1], path[pos + 1]].filter(Boolean);
  return `<section class="guide-inline"><a href="#library?topic=${r.topic}">${h(r.route_title)}　/　第 ${r.position} 篇 ${icon('external', 14)}</a>
   <h3>带着问题读</h3><p>${h(r.question)}</p>
   <div>${links.map((l) => `<button class="link-btn" data-open="${l.id}">${l.position < r.position ? '← 上篇' : '下篇 →'}　${h(l.name)}</button>`).join('')}</div>
   ${
     r.publication_title || r.publication_authors
       ? `<details class="edition-note"><summary>预印本与出版版本有差异</summary>
    ${r.publication_title ? `<p>出版题名　${h(r.publication_title)}</p>` : ''}
    ${r.publication_authors ? `<p>出版署名　${h(r.publication_authors)}</p>` : ''}
    <p>上方保留原文版本，复制引用和导出 BibTeX 时使用出版题录。</p></details>`
       : ''
   }
   <div>${r.publication ? ext(r.publication, '出版题录') : ''}${bib({ id: r.id }, '引用')}</div>
  </section>`;
}

export function folderSelect(r, folders) {
  return `<section class="personal" data-owner-item="${r.id}">
    <div>${actions(r)}<span class="push"></span><a href="#saved">我的书架 ${icon('external', 14)}</a></div>
    <h3>加入收藏夹 <small>可多选</small></h3>
    <div class="folder-tags">${folders.map((f) => `<button data-place="${f.id}" aria-pressed="${r.folders.includes(f.id)}">${r.folders.includes(f.id) ? icon('check', 14) : icon('save', 13)}${h(f.name)}</button>`).join('')}
    <button data-do="new-folder">＋ 新建收藏夹</button></div>
    <form class="folder-form" hidden><input name="name" maxlength="40" placeholder="输入收藏夹名称" aria-label="新收藏夹名称" required><button class="border-btn">创建并加入</button></form>
  </section>`;
}
export function folderForm(folder) {
  return `${drawerHeader('书架管理')}<div class="drawer-body">
    <h2 id="drawer-title">${folder ? '重命名收藏夹' : '新建收藏夹'}</h2>
    <form class="folder-form" data-fid="${folder?.id || ''}">
    <input name="name" required maxlength="40" value="${h(folder?.name || '')}" aria-label="收藏夹名称" placeholder="例如，组会精读" autofocus>
    <button type="submit" class="primary">${folder ? '保存' : '创建'}</button></form></div>`;
}
export function shelfPanel(p, data, result) {
  const folder = data.folders.find((f) => f.id === p.folder);
  const selected = folder || p.label || p.finished ? null : p.shelf || 'saved';
  const sectionName =
    folder?.name ||
    (p.label ? '标签 · ' + p.label : p.finished ? p.finished + ' 读完' : slots[selected]) ||
    '全部收藏';
  const pageFilter = folder ? { folder: folder.id } : selected ? { shelf: selected } : {};
  const menu = `<aside class="panel library-side"><h3>阅读状态</h3>
    ${Object.entries(slots)
      .map(
        ([k, label]) =>
          `<a href="#saved?shelf=${k}" ${selected === k ? 'aria-current="page"' : ''}><span>${label}</span><b>${num(data.counts[k])}</b></a>`,
      )
      .join('')}
    <h3>收藏夹 <button data-do="new-folder" title="新建收藏夹" aria-label="新建收藏夹">＋</button></h3>
    ${data.folders.map((f) => `<a href="#saved?folder=${f.id}" ${folder?.id === f.id ? 'aria-current="page"' : ''}>${icon('save', 14)}<span>${h(f.name)}</span><b>${f.n}</b></a>`).join('')}
    ${data.folders.length ? '' : '<button class="link-btn create-first" data-do="new-folder">＋ 新建第一个收藏夹</button>'}
    ${data.labels.length ? `<h3>我的标签</h3>${data.labels.map((t) => `<a href="${href('saved', { label: t.name })}" ${p.label === t.name ? 'aria-current="page"' : ''}><span># ${h(t.name)}</span><b>${t.n}</b></a>`).join('')}` : ''}
    <button class="link-btn create-first" data-work="import">${icon('import', 15)}导入文献</button>
    <button class="link-btn create-first personal-export" data-work="backup">${icon('download', 15)}备份与合并</button>
  </aside>`;
  return `<div class="shelf-frame">${menu}<div class="shelf-main panel">
    <div class="shelf-heading"><h2>${h(sectionName)} <span>${result.total} 条</span></h2>
    ${folder ? '<button data-do="rename-folder" class="link-btn">改名</button><button data-do="delete-folder" class="link-btn">删除收藏夹</button>' : ''}
    <span class="push"></span>${result.items.some((r) => r.kind === 'paper') ? bib({ ...pageFilter, ...p, scope: 'papers' }, '引用') : ''}
    ${result.total ? `<a class="border-btn" href="/api/notebook.md?${queryString({ ...pageFilter, ...p })}" download>${icon('download', 14)}手记</a>` : ''}
    ${result.total ? '<button data-do="select" class="border-btn">批量整理</button>' : ''}</div>
    <div class="finder">${linkedSearch(p, '在当前书架中查找')}
    ${select(
      'kind',
      '全部类型',
      [
        ['paper', '论文'],
        ['news', '动态'],
        ['advisory', '公告'],
      ],
      p,
    )}
    ${select('track', '所有方向', Object.entries(tracks).slice(0, 2), p)}
    ${select(
      'sort',
      '默认顺序',
      [
        ['new', '最新发表'],
        ['old', '从早到晚'],
        ['opened', '最近打开'],
        ['changed', '最近编辑'],
        ['finished', '最近读完'],
      ],
      p,
    )}</div>
    ${bulkTools(data, folder)}
    <div id="list"></div>${pager}</div></div>`;
}
export function bulkTools(data, folder, papers = false) {
  return `<div class="bulk-tools" hidden><label><input type="checkbox" id="choose-all"> 全选已加载</label>
    <span id="selection-size">0 项</span>
    <select aria-label="整理方式" id="bulk-action">
       <option value="read">标为已读</option><option value="saved">加入收藏</option>
       <option value="queued">稍后读</option><option value="archived">读完并归档</option><option value="restore">取消归档</option>
       ${data.folders.map((f) => `<option value="folder:${f.id}">加入 · ${h(f.name)}</option>`).join('')}
       ${folder ? `<option value="remove-folder:${folder.id}">移出当前收藏夹</option>` : ''}
       <option value="label">添加标签</option><option value="pinned">置顶</option>
       <option value="unread">标为未读</option><option value="unqueue">移出稍后读</option>
       <option value="new-folder">加入新收藏夹</option>
       <option value="citations">导出选中论文 BibTeX</option>
    </select>
    <input type="text" id="bulk-label" aria-label="要添加的标签" maxlength="28" placeholder="输入标签" hidden>
    <button class="primary" data-do="apply-bulk">应用</button>
    ${papers ? '<span class="bulk-tip">点击论文标题即可勾选</span>' : ''}
    ${button('x', '退出批量整理', 'data-do="select-close"')}</div>`;
}
export const pager = '<div class="paging"><span id="hits"></span><div id="pager"></div></div>';
export function recent(g) {
  if (!g.recent?.length) return '';
  return `<section class="panel continuation"><div class="panel-head"><h2>近期相关论文</h2><span>近 90 天 · 按标题自动匹配</span></div>
    ${g.recent.map((r) => `<button data-open="${r.id}"><span>${h(r.day)}</span><strong>${h(r.title)}</strong>${icon('right', 15)}</button>`).join('')}
  </section>`;
}
