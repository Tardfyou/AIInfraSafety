import { icon } from './icons.js';
import {
  h,
  num,
  today,
  time,
  dateText,
  dot,
  ext,
  tracks,
  views,
  button,
  empty,
  title,
  brief,
  drawerHeader,
  itemRow,
  compareButton,
} from './render.js';
import { href, bib, pager } from './reading.js';

export const endpoints = {
  desk: 'desk',
  following: 'following',
  compare: 'comparison',
  review: 'review',
  plans: 'plans',
};
export const pages = Object.keys(endpoints);
const sub = (name, desc = '', url = '', action = '') =>
  `<div class="work-head"><h2>${name}</h2>${desc ? `<span>${desc}</span>` : ''}<span class="push"></span>${url ? `<a class="more" href="${url}">${action} ${icon('next', 15)}</a>` : action}</div>`;
const stamp = (ts) => new Date((ts + 28800) * 1000).toISOString().slice(0, 10);
export const dueDate = (ts) => (stamp(ts) === today() ? time(ts) : stamp(ts));
const silent = (msg) => `<p class="muted">${msg}</p>`;
export const download = (params, text = '导出手记') =>
  `<a class="border-btn export-notes" href="/api/notebook.md?${h(new URLSearchParams(params))}" download>${icon('download', 15)}${text}</a>`;
export function tabs(view, w) {
  return `<nav class="work-tabs" aria-label="研究工具">${[...pages.slice(0, 2), 'plans', 'saved', 'review', 'compare'].map((k) => `<a href="#${k}" ${view === k ? 'aria-current="page"' : ''}>${{ following: '关注', plans: '计划', compare: '对比', saved: '书架', review: '复习' }[k] || views[k][1]}${(k === 'following' && w.new) || (k === 'review' && w.due) ? '<i></i>' : ''}</a>`).join('')}</nav>`;
}
function folio() {
  const leaves = Array.from({ length: 19 }, (_, i) => {
    const x = 24 + i * 3.2,
      y = 74 - i * 2.9;
    return `<path d="M155 153 Q${86 - i} ${119 - i * 4} ${x} ${y} L${x + 20} ${y + 56} Q${111 - i} ${132 - i * 2.6} 155 162 M155 153 Q${224 + i} ${119 - i * 4} ${310 - x} ${y} L${290 - x} ${y + 56} Q${199 + i} ${132 - i * 2.6} 155 162" opacity="${(0.3 + i * 0.029).toFixed(2)}"/>`;
  }).join('');
  return `<svg class="folio-art" aria-hidden="true" viewBox="0 0 310 180" fill="none" stroke="currentColor" stroke-width=".92">
    <circle cx="155" cy="98" r="76" opacity=".15" stroke-dasharray="2 5"/><circle cx="155" cy="48" r="24" opacity=".2"/>
    <path d="M155 12v72M119 48h72" stroke-dasharray="2 4" opacity=".55"/>
    <circle cx="155" cy="48" r="5" fill="currentColor"/>${leaves}</svg>`;
}

function lead(data) {
  const path = data.paths[0] || data.suggestions[0];
  const top = data.queue[0];
  const plan = data.active_plan;
  if (plan?.next && !top?.pinned_at) {
    const next = plan.next;
    const track = next.track || 'infra';
    return `<section class="work-lead plan-lead panel ${track}">${folio()}
    <div class="lead-inner"><div class="study-kicker">${icon('route', 15)} 当前计划　/　已读 ${plan.done} / ${plan.n} 篇</div>
    <h2><a href="#plans?plan=${plan.id}">${h(plan.title)}</a></h2><p>下一篇　${h(next.name)} · ${h(next.method)}</p>
    <div><button data-open="${next.id}" class="primary">${icon('book', 17)}${plan.done ? '继续阅读' : '开始阅读'}</button>
    <a href="#plans?plan=${plan.id}" class="link-btn">查看计划 ${icon('next', 15)}</a></div></div></section>`;
  }
  const useItem = top && (top.pinned_at || top.opened_at || !path || !data.paths.length);
  const track = useItem ? top.track : path?.track || 'infra';
  const key = useItem ? top.id : path?.next?.id;
  const label = useItem
    ? top.pinned_at
      ? '优先阅读'
      : top.opened_at
        ? '继续上次阅读'
        : '稍后读'
    : path
      ? data.paths.length
        ? '继续路线'
        : '推荐起点'
      : '开始阅读';
  const name = useItem ? title(top) : path ? h(path.title) : '选一条感兴趣的路线';
  const detail = useItem
    ? h(top.question) || brief(top) || h(top.source)
    : path
      ? `第 ${path.next.position} / ${path.n} 篇　${h(path.next.name)}`
      : '从一篇论文开始，记录自己的思考。';
  const topic = useItem ? top.topic : path?.slug;
  return `<section class="work-lead panel ${track}">${folio()}
   <div class="lead-inner"><div class="study-kicker">${dot(track)}${label}　/　${tracks[track]}</div>
   <h2>${key ? `<button data-open="${key}">${name}</button>` : name}</h2>
   <p>${detail}</p>
   <div>${key ? `<button data-open="${key}" class="primary">${icon('book', 17)}${label.includes('继续') ? '继续阅读' : '开始阅读'}</button>` : ''}
     <a class="link-btn" href="${topic ? '#library?topic=' + topic : '#library'}">${topic ? '查看路线' : '浏览精选'} ${icon('next', 15)}</a></div></div></section>`;
}

function activity(d) {
  const s = d.progress;
  const p = s.goal ? Math.min(1, s.week / s.goal) : 0;
  const cells = d.days
    .map((c) => {
      const tone = Math.min(4, c.papers + c.reviews);
      const label = `${c.day} · 读完 ${c.papers} 篇，复习 ${c.reviews} 次`;
      const attrs = `data-tone="${tone}" aria-label="${label}" title="${label}" ${c.day === today() ? 'aria-current="date"' : ''}`;
      return c.papers
        ? `<a href="#saved?shelf=finished&amp;kind=paper&amp;finished=${c.day}" ${attrs}></a>`
        : `<i ${attrs}></i>`;
    })
    .join('');
  return `<section class="panel activity">${sub('本周阅读', '', '', button('filter', '调整每周目标', 'data-work="goal"'))}
   <div class="goal-display">
    <div class="goal-ring"><svg viewBox="0 0 54 54" aria-hidden="true" fill="none" stroke-width="4"><circle cx="27" cy="27" r="23" stroke="var(--subtle)"/><circle cx="27" cy="27" r="23" pathLength="100" stroke="currentColor" stroke-linecap="round" stroke-dasharray="${100 * p} 100" transform="rotate(-90 27 27)"/></svg>${icon(s.goal && s.week >= s.goal ? 'check' : 'book', 21)}</div>
    <div><strong>${s.week}</strong> ${s.goal ? `<span>/ ${s.goal}</span>` : ''} 篇<p>${!s.goal ? '本周已读' : s.week >= s.goal ? '已达成本周目标' : `距目标还差 ${s.goal - s.week} 篇`}</p></div>
    <span class="push"></span><a href="/api/notebook.md?week=${s.first}" class="link-btn" download>${icon('download', 14)}周报</a>
   </div>
   <div class="activity-lower"><div class="activity-grid">${cells}</div>
    <div class="activity-total"><b>${num(s.papers)}</b> 篇已读<span>累计精选 ${s.curated} 篇</span><span>本周复习 ${s.reviews} 次</span></div></div>
   <p class="activity-hint">近 13 周 · 读完论文与卡片复习次数</p>
 </section>`;
}

function readingLine(row, extra = '', detail = '') {
  return `<div class="desk-line"><button data-open="${row.id}">
   <span>${dot(row.track)}${extra || h(row.route_title || row.source)} ${row.pinned_at ? icon('pin', 12) : ''}</span>
   <strong>${title(row)}</strong>${detail ? `<small>${detail}</small>` : ''}</button>${icon('right', 16)}</div>`;
}
function recommend(route) {
  return `<a class="study-option ${route.track}" href="#library?topic=${route.slug}">
  <div>${dot(route.track)}<strong>${h(route.title)}</strong><b>${route.done}/${route.n}</b></div>
  <p>${h(route.question)}</p><progress max="${route.n}" value="${route.done}" aria-label="阅读进度"></progress>
 </a>`;
}
function matching(row, follows) {
  const labels = follows.filter((f) => row.matches.includes(f.id)).map((f) => h(f.label));
  return `${row.fresh ? '<b>新</b>' : ''}${labels.slice(0, 2).join('　·　')}${labels.length > 2 ? ` 等 ${labels.length} 个关注` : ''}`;
}

export function desk(data) {
  const { queue, inbox, paths, notes, review, progress: s, active_plan: plan } = data;
  const suggested = !paths.length;
  return `<div class="desk-grid">
  ${lead(data)}${activity(data)}
  <div class="work-stack">
    <section class="panel work-box">${sub('我的关注', inbox.new ? `${inbox.new} 条新收录` : inbox.follows.length + ' 个关注', '#following', '全部')}
     ${
       inbox.items.map((r) => readingLine(r, matching(r, inbox.follows) + '　·　' + dateText(r))).join('') ||
       (inbox.follows.length
         ? silent('近期还没有匹配的内容。新收录会出现在这里。')
         : `<div class="first-follow"><p>关注一条研究路线，或用作者和关键词追踪新论文。</p>
      <div class="chip-row">${data.suggestions
        .slice(0, 3)
        .map((g) => followButton({ topic: g.slug }, [], g.title))
        .join(
          '',
        )}<button class="link-btn" data-work="add-follow">${icon('plus', 14)}自定义</button></div></div>`)
     }
    </section>
    <section class="panel work-box">${sub('接着读', `${s.queued} 条稍后读`, '#saved?shelf=queued', '打开队列')}
      ${queue.map((r) => readingLine(r, `${r.opened_at ? '阅读中' : '等待阅读'} · ${h(r.route_title || r.source)}`)).join('') || silent('打开论文、置顶资料或加入稍后读，下次就能从这里继续。')}</section>
    <section class="panel work-box">${sub('最近笔记', num(s.notes) + ' 条', '#saved?shelf=notes', '我的笔记')}
      ${notes.map((r) => readingLine(r, h(r.route_title || r.source), h(r.note))).join('') || silent('在详情里记录问题、方法和证据。可以随时回看历史版本。')}</section>
  </div>
  <div class="work-stack">
    <a href="#review" class="panel deck-call"><span>${icon('cards', 20)}</span><div><strong>${review.due ? '今天待复习 ' + review.due + ' 张' : '复习卡'}</strong>
      <p>${review.due ? '已复习 ' + review.today + ' 次' : review.next ? '下次复习 · ' + dueDate(review.next) : review.total ? '管理已暂停的卡片' : '在论文详情里创建第一张卡片'}</p></div>${icon('next', 17)}</a>
    <a class="panel desk-plan" href="${plan ? '#plans?plan=' + plan.id : '#plans'}">${icon('route', 20)}
      <div><strong>${plan ? h(plan.title) : '按研究目标选读'}</strong>
       <p>${plan ? `${plan.done === plan.n && plan.n ? '计划已完成' : '当前计划'} · ${plan.done} / ${plan.n} 篇已读` : '预览专题或组合自己的学习计划'}</p></div>${icon('next', 16)}</a>
    <section class="panel work-box routes">${sub(suggested ? '推荐起点' : '阅读路线', data.completed ? `已完成 ${data.completed} 条` : '', '#library', '目录')}
      ${(suggested ? data.suggestions : paths).slice(0, 4).map(recommend).join('')}
      ${paths.length > 4 ? `<details><summary>还有 ${paths.length - 4} 条</summary>${paths.slice(4).map(recommend).join('')}</details>` : ''}</section>
    <div class="panel desk-tools"><button data-work="import">${icon('import', 16)}导入文献</button><a href="#compare">${icon('compare', 16)}论文对比</a>
      <button data-work="backup">${icon('download', 16)}备份与合并</button><button data-work="settings">${icon('filter', 16)}阅读偏好</button></div>
  </div></div>`;
}

export function followButton(filters, follows, label = '关注此路线') {
  const existing = follows.find(
    (f) =>
      Object.keys(f.filters).length === Object.keys(filters).length &&
      Object.keys(filters).every((k) => f.filters[k] === filters[k]),
  );
  return `<button class="border-btn follow-button" ${existing ? `data-unfollow="${existing.id}" aria-pressed="true" title="取消关注"` : `data-follow="${h(JSON.stringify(filters))}" aria-pressed="false"`}>${icon(existing ? 'check' : 'plus', 15)}${existing ? '已关注' : h(label)}</button>`;
}
export function followSearch(params, w) {
  const filters = {};
  for (const k of ['kind', 'tag', 'q', 'track', 'source', 'channel']) if (params[k]) filters[k] = params[k];
  if (!Object.keys(filters).length || /笔记[:：]|note:/i.test(params.q || '')) return '';
  return `<div class="follow-search">${followButton(filters, w.follows, '关注新收录')}
 <span>按${[filters.q && '关键词', filters.track && '方向', filters.kind && '类型', filters.tag && '主题', filters.source && '来源', filters.channel && '信源'].filter(Boolean).join('、')}跟进后续更新</span></div>`;
}
export function followForm() {
  return `${drawerHeader('关注新收录')}<div class="drawer-body">
  <h2 id="drawer-title">新建关注</h2>
  <form class="work-form" id="follow-form">
   <label>关键词或作者<input name="q" placeholder="如 KV Cache 或 author:&quot;Ion Stoica&quot;" maxlength="160" autofocus></label>
   <p>空格表示同时包含。用双引号精确匹配，减号排除词。新增提醒只匹配公开题录。</p>
   <label>研究方向<select name="track"><option value="">不限方向</option><option value="infra">AI Infra 安全</option><option value="agent">Agent 安全</option></select></label>
   <label>资料类型<select name="kind"><option value="">全部资料</option><option value="paper">只看论文</option><option value="news">只看动态</option><option value="advisory">只看公告</option></select></label>
   <button class="primary">添加关注</button>
  </form>
  <h3>按路线关注</h3><p class="fine">打开精选路线，点击「关注此路线」。系统会用路线相关术语匹配新收录的标题。</p>
  <div class="chip-row"><a href="#library?track=infra" class="border-btn">AI Infra 安全</a><a href="#library?track=agent" class="border-btn">Agent 安全</a></div></div>`;
}
export function following(data, p) {
  const chosen = data.follows.find((f) => f.id === p.follow);
  const f = chosen?.filters;
  return `<div class="shelf-frame">
  <aside class="panel library-side watch-side"><h3>关注列表</h3>
    <a href="#following" ${!chosen ? 'aria-current="page"' : ''}>全部更新<b>${chosen ? '' : data.new || ''}</b></a>
    ${data.follows.map((r) => `<a href="#following?follow=${r.id}" ${chosen === r ? 'aria-current="page"' : ''}>${icon(r.filters.topic ? 'book' : r.filters.source ? 'data' : 'search', 14)}<span>${h(r.label)}</span><b>${r.new || ''}</b></a>`).join('')}
    <a class="personal-export" href="#library">${icon('star', 14)}浏览精选路线</a></aside>
  <section class="panel watch-body">
   <div class="shelf-heading"><h2>${h(chosen?.label || '关注动态')}</h2><span class="push"></span>
   ${chosen ? `<button data-unfollow="${chosen.id}" class="link-btn">取消关注</button>` : ''}
    <button data-work="add-follow" class="border-btn">${icon('plus', 14)}新建关注</button>
   </div>
   ${f ? `<div class="watch-source">${f.topic ? `<a href="#library?topic=${f.topic}">回到精选路线 ${icon('next', 15)}</a>按研究方向和标题术语匹配` : `<a href="${href('feed', f)}">搜索相关资料 ${icon('next', 15)}</a>关键词不包含个人笔记`}</div>` : ''}
   ${
     data.follows.length
       ? `<div class="watch-filters"><a href="${href('following', { ...p, new: '', unread: '' })}" ${!p.new && !p.unread ? 'aria-current="page"' : ''}>全部</a>
   <a href="${href('following', { ...p, new: '1', unread: '' })}" ${p.new ? 'aria-current="page"' : ''}>新收录 ${num(data.new)}</a>
   <a href="${href('following', { ...p, new: '', unread: '1' })}" ${p.unread ? 'aria-current="page"' : ''}>未读</a>
   <span class="push"></span>${data.new ? `<button data-work="ack-follow" class="link-btn" title="仅清除新收录标记，保留阅读状态">${icon('check', 15)}清除提醒</button>` : ''}</div>`
       : `<div class="blank-state">${icon('bell', 28)}<h3>想跟进哪些研究？</h3><p>选一个主题试试。已有论文也能查看，后续收录才会触发新提醒。</p><div class="chip-row">${['KV 缓存', '工具调用', '多租户', '差分隐私', '智能体记忆'].map((q) => followButton({ q }, [], q)).join('')}</div></div>`
   }
   <div id="list"></div>${data.follows.length ? pager : ''}</section></div>`;
}
export function watched(row, follows) {
  return `<div class="matched"><div class="matched-by">${icon('bell', 13)}${matching(row, follows)}</div>${itemRow(row, { view: 'following' })}</div>`;
}

export function comparison(data) {
  const items = data.items;
  const line = (heading, fn, cls = '') =>
    `<tr class="${cls}"><th scope="row">${heading}</th>${items.map((r) => `<td>${fn(r) || '—'}</td>`).join('')}</tr>`;
  const cols = items
    .map(
      (
        r,
      ) => `<th scope="col"><div class="compare-info">${dot(r.track)}${h(r.venue || r.source)} <span>${r.year || dateText(r)}</span>
    <span class="push"></span>${button('x', '移出对比', `data-compare="${r.id}" aria-pressed="true"`)}
    </div><button class="compare-title" data-open="${r.id}">${title(r)}</button>
    <p>${h(r.zh_title ? r.title : r.original)}</p></th>`,
    )
    .join('');
  return `<section class="panel compare-box">
    <div class="shelf-heading"><h2>已选 ${items.length} <span>/ 4 篇</span></h2><span class="push"></span>
    ${items.length ? download({ compare: '1' }, '导出对比') + bib({ compare: '1' }, '引用') : ''}
    <a class="primary" href="#library?catalog=curated">${icon('plus', 15)}选择论文</a></div>
    ${
      items.length < 2
        ? `<div class="compare-empty">${icon('compare', 26)}<div><h3>${items.length ? '再选一篇进行对照' : '把相关论文放在一起读'}</h3>
     <p>在精选、实时论文或详情中点击「对比」。可从不同路线和个人书架选择，换设备也能继续。</p>
     <div class="chip-row"><a href="#library?topic=serving">对比推理调度方法 ↗</a><a href="#library?topic=tooluse">对比工具调用评测 ↗</a></div></div></div>`
        : ''
    }
    ${
      items.length
        ? `<div class="matrix-scroll" tabindex="0" aria-label="论文对比表，可左右滚动">
      <table class="matrix count-${items.length}"><thead><tr><th scope="col">论文</th>${cols}</tr></thead>
       <tbody>
        ${line('作者', (r) => (r.authors ? `<details><summary>${h(r.authors.split(' · ').slice(0, 2).join(' · ').slice(0, 56))}${r.authors.length > 56 || r.authors.split(' · ').length > 2 ? ' 等' : ''}</summary>${h(r.authors)}</details>` : ''))}
        ${line('研究方法', (r) => (r.topic ? `<a class="method-link" href="#library?topic=${r.topic}">${h(r.method)} ↗</a><p>${h(r.route_title)}</p>` : r.tags.map(h).join(' · ')))}
        ${line('导读 / 摘要', (r) => h(r.guide) || brief(r))}
        ${line('阅读问题', (r) => h(r.question), 'ask-line')}
        ${line(
          '我的笔记',
          (
            r,
          ) => `${r.labels.length ? `<p class="matrix-label">${r.labels.map(h).join(' · ')}</p>` : ''}${r.note ? `<div class="plain-note">${h(r.note)}</div>` : ''}
          <button data-annotate="${r.id}" class="link-btn">${icon('note', 14)}${r.note ? '编辑笔记' : '添加笔记'}</button>`,
        )}
        ${line('阅读状态', (r) => `<span>${r.archived_at ? '已归档' : r.read_at ? '已读' : r.queued_at ? '稍后读' : r.opened_at ? '阅读中' : '未读'}</span>　${ext(r.url, '原文', 'out')}`)}
       </tbody></table></div>`
        : ''
    }
    </section>`;
}

export function goalForm(current) {
  return `${drawerHeader('阅读计划')}<div class="drawer-body"><h2 id="drawer-title">设置每周目标</h2>
  <form class="work-form" id="goal-form"><label>每周读完的论文数<input name="goal" type="number" min="0" max="100" step="1" required value="${current}" autofocus></label>
  <p>按北京时间从周一起统计，只计算已读和已归档的论文。填 0 可关闭目标。</p>
  <button class="primary">保存目标</button></form></div>`;
}
const cardQuestion = (row) => row.question || `这篇《${row.zh_title || row.title}》的主要结论是什么？`;
export function cardForm(row, card) {
  return `<form class="work-form card-form" data-card="${card?.id || ''}" data-version="${card?.version || ''}" data-item="${row.id}">
   <label>问题<textarea name="front" maxlength="420" required rows="2">${h(card?.front || cardQuestion(row))}</textarea></label>
   <label>你的答案<textarea name="back" maxlength="3000" rows="4" required placeholder="试着用自己的话回答…">${h(card?.back ?? '')}</textarea></label>
   ${
     card
       ? ''
       : `<div class="chip-row">${row.note ? '<button class="link-btn" data-seed="note" type="button">填入我的笔记</button>' : ''}
   ${row.guide ? '<button class="link-btn" data-seed="guide" type="button">用导读作提示</button>' : ''}</div>
   <p>导读仅作提示，建议核对原文后补充答案。卡片只在研究台提醒。</p>`
   }
   <div class="form-actions"><button type="submit" class="primary">保存卡片</button>
    <button type="button" data-work="cancel-card" class="link-btn">取消</button>
    ${card ? `<span class="push"></span><button data-delete-card="${card.id}" data-version="${card.version}" type="button" class="link-btn">删除卡片</button>` : ''}
   </div></form>`;
}
export function cardEditor(card) {
  return `${drawerHeader('复习卡')}<div class="drawer-body"><h2 id="drawer-title">编辑卡片</h2>
 <p class="fine">${h(card.title)}</p>${cardForm({ id: card.item_id }, card)}</div>`;
}
export function review(data, p, undo) {
  const mode = p.mode || 'due',
    c = data.counts,
    first = data.cards[0];
  const move = (at) => href('review', { ...p, offset: at || '' });
  const tabs = [
    ['due', '待复习', c.due],
    ['all', '全部卡片', c.total],
    ['paused', '已暂停', c.paused],
  ];
  const tip = `<div class="review-summary"><span>今天已复习 <b>${num(c.today)}</b> 次</span>
  ${c.total > c.paused ? `<a class="link-btn" href="/api/cards.tsv" title="下载所有未暂停卡片，供 Anki 导入" download>${icon('download', 14)}导出 Anki</a>` : ''}
 ${undo ? `<button data-undo-card="${undo.id}" data-version="${undo.version}" class="link-btn">${icon('refresh', 14)}撤销上次评分</button>` : ''}</div>`;
  const filters = `<div class="deck-tabs"><div class="watch-filters">${tabs.map(([id, k, n]) => `<a href="${href('review', { mode: id === 'due' ? '' : id })}" ${mode === id ? 'aria-current="page"' : ''}>${k} <b>${n}</b></a>`).join('')}</div>${tip}</div>`;
  const section =
    mode === 'due'
      ? first
        ? reviewOne(first, data.total)
        : `<div class="panel blank-state">${icon(c.total ? 'check' : 'cards', 36)}<h2>${c.total ? '目前没有待复习的卡片' : '记住一篇论文的关键结论'}</h2>
     <p>${c.next ? '下一次复习在 ' + dueDate(c.next) + '。' : c.paused ? '所有卡片都已暂停。' : '在论文详情点击「制成复习卡」，保留阅读问题，写下自己的答案。'}</p>
     <div class="chip-row"><a class="primary" href="#library">挑一篇精选</a>${c.total ? '<a class="border-btn" href="#review?mode=all">查看全部卡片</a>' : ''}</div></div>`
      : `<section class="panel card-list"><form id="deck-search" class="small-search"><input name="q" type="search" placeholder="搜索卡片、答案与论文" aria-label="搜索复习卡" value="${h(p.q)}" maxlength="160"><button class="border-btn">搜索</button></form>
   ${
     data.cards
       .map(
         (
           r,
         ) => `<article><div class="card-info">${dot(r.track)}<button data-open="${r.item_id}">${h(r.name || r.title)}</button><span class="push"></span><span>${r.paused ? '已暂停' : r.due <= data.now ? '待复习' : dueDate(r.due)}</span></div>
   <details><summary>${h(r.front)}</summary><div class="plain-note">${h(r.back)}</div></details>
   <div class="chip-row"><button class="link-btn" data-edit-card="${r.id}">${icon('note', 14)}编辑</button>
   <button class="link-btn" data-pause-card="${r.id}">${icon(r.paused ? 'play' : 'pause', 14)}${r.paused ? '恢复复习' : '暂停'}</button></div></article>`,
       )
       .join('') || empty('没有符合条件的卡片', '试试其他关键词或打开全部卡片。', false)
   }
   <div class="card-pages">${data.offset ? `<a href="${move(Math.max(0, data.offset - 40))}">上一页</a>` : ''}
    <span>共 ${data.total} 张</span>${data.offset + data.cards.length < data.total ? `<a href="${move(data.offset + 40)}">下一页</a>` : ''}</div></section>`;
  return `<div class="deck">${filters}${section}</div>`;
}

function reviewOne(c, n) {
  return `<article class="panel review-one ${c.track}" id="review-one">
  <div class="card-info">${dot(c.track)}<button data-open="${c.item_id}">${h(c.name || c.title)}</button><span class="push"></span>
   <span>还剩 ${num(n)} 张</span>${button('note', '编辑卡片', `data-edit-card="${c.id}"`)}</div>
  <div class="question-face"><span class="study-kicker">${h(c.route_title || tracks[c.track])}</span>
    <h2>${h(c.front)}</h2>
    <button class="primary" data-work="reveal">查看答案 <kbd>空格</kbd></button>
  </div>
  <section class="answer-face" hidden>
    <div class="plain-note">${h(c.back)}</div>
    <p>回忆起来了吗？根据自己的感受安排下次复习。</p>
    <div class="ratings">${[
      ['again', '忘记了'],
      ['hard', '有点难'],
      ['good', '记得'],
      ['easy', '很熟悉'],
    ]
      .map(
        ([rating, label], i) =>
          `<button data-grade="${rating}" data-id="${c.id}" data-version="${c.version}"><kbd>${i + 1}</kbd><b>${label}</b><small>${c.intervals[rating] ? c.intervals[rating] + ' 天后' : '10 分钟后'}</small></button>`,
      )
      .join('')}</div>
  </section>
  <div class="review-bottom">${ext(c.url, '核对原文', 'link-btn')}<span class="push"></span><button data-pause-card="${c.id}" class="link-btn">${icon('pause', 14)}暂停此卡</button></div>
 </article>`;
}

export function shortcuts() {
  const choice = (name, label, options) =>
    `<fieldset><legend>${label}</legend><div class="chip-row">${options.map(([id, value]) => `<button class="border-btn" data-pref="${name}" data-value="${id}" aria-pressed="${(localStorage.getItem('infra-' + name) || options[0][0]) === id}">${value}</button>`).join('')}</div></fieldset>`;
  return `${drawerHeader('本设备')}<div class="drawer-body"><h2 id="drawer-title">阅读偏好</h2>
 <div class="settings">
  ${choice('landing', '默认首页', [
    ['home', '安全总览'],
    ['desk', '研究台'],
    ['following', '我的关注'],
    ['library', '论文精选'],
  ])}
  ${choice('size', '正文字号', [
    ['regular', '标准'],
    ['large', '大字'],
    ['xlarge', '特大'],
  ])}
  ${choice('density', '列表密度', [
    ['regular', '显示摘要'],
    ['compact', '紧凑'],
  ])}
  ${choice('language', '标题优先显示', [
    ['zh', '中文'],
    ['source', '原文'],
  ])}
  <p class="fine">外观和阅读偏好只保存在这台设备。阅读进度、关注、笔记与复习卡跟随账号。</p>
 </div>
 <h3>键盘快捷键</h3>
 <div class="key-list">${[
   ['/ 或 Ctrl / ⌘ + K', '搜索全部资料'],
   ['J / K', '聚焦下一条 / 上一条'],
   ['Enter', '打开选中条目'],
   ['S', '切换收藏'],
   ['Q', '稍后读'],
   ['N', '编辑笔记'],
   ['Ctrl / ⌘ + Enter', '保存笔记'],
   ['空格', '翻开复习卡'],
   ['1 – 4', '选择复习间隔'],
   ['Esc', '收起详情或搜索'],
   ['?', '查看快捷键'],
 ]
   .map(([k, t]) => `<div><kbd>${k}</kbd>${t}</div>`)
   .join('')}</div>
 </div>`;
}

export function detailTools(r, labels) {
  const paper = r.kind === 'paper';
  return `<section class="study-tools">
   <div class="quick-row">${paper && !r.hidden_at ? compareButton(r) : ''}
   <button class="link-btn" data-work="pin" aria-pressed="${!!r.pinned_at}">${icon('pin', 15)}<span>${r.pinned_at ? '已置顶' : '置顶'}</span></button>
   <button class="link-btn" data-work="go-notes">${icon('note', 15)}写笔记</button>
   ${r.hidden_at ? '' : `<button class="link-btn" data-work="new-card">${icon('cards', 16)}制成复习卡</button>`}
   </div>
   <form id="label-form" class="label-form">
    <div id="label-list">${labelList(r.labels)}</div>
    <label>${icon('plus', 13)}<input type="text" list="all-labels" name="label" maxlength="28" placeholder="添加标签" aria-label="添加标签" autocomplete="off" required></label>
    <datalist id="all-labels">${labels.map((t) => `<option value="${h(t.name)}">`).join('')}</datalist>
    <button type="submit" class="link-btn">添加</button>
   </form>
   <div id="item-deck">${itemCards(r.cards)}</div>
   <div id="card-editor"></div>
   ${
     paper
       ? `<div class="paper-tools">
    <button data-work="citation" class="link-btn">${icon('copy', 14)}复制引用</button>
    ${!r.topic && !r.hidden_at ? bib({ id: r.id }, 'BibTeX') : ''}
    ${r.authors ? `<button class="link-btn" data-work="authors">${icon('search', 14)}查找作者</button>` : ''}
    ${r.venue ? `<a class="link-btn" href="${href('library', { catalog: 'curated', venue: r.venue })}">${h(r.venue)} 相关论文 ${icon('next', 14)}</a>` : ''}</div>
    <div id="people" hidden></div>`
       : ''
   }
 </section>`;
}
export function authors(row, w) {
  const list = row.authors.includes(' · ') ? row.authors.split(' · ') : row.authors.split(/,\s+/);
  return `<p class="fine">点击姓名查看作者的资料，点击右侧按钮关注此作者的新题录。</p>${list
    .slice(0, 100)
    .map((author) => {
      const q = 'author:"' + author.replace(/"/g, '') + '"';
      return `<div class="author-row"><a href="${href('feed', { q })}">${h(author)}</a>${followButton({ q, kind: 'paper' }, w.follows, '关注')}</div>`;
    })
    .join('')}`;
}
export function noteCommands() {
  return `<div class="note-commands">
  <label>笔记模板<select id="note-template" aria-label="插入笔记模板">
    <option value="">插入模板</option><option value="paper">论文精读</option><option value="experiment">实验复现</option><option value="question">带着问题读</option><option value="talk">组会分享</option>
  </select></label>
  <span class="push"></span><button class="link-btn" data-work="history">${icon('clock', 14)}历史</button>
  <button class="link-btn" data-work="export-note">${icon('download', 14)}手记</button>
  <button class="link-btn" data-work="focus">${icon('book', 14)}<span>专注</span></button>
 </div><section id="note-conflict" hidden role="alert"></section>`;
}
export function labelList(labels) {
  return labels
    .map(
      (v, i) =>
        `<button type="button" class="personal-tag" title="移除此标签" data-unlabel="${i}">${h(v)} ${icon('x', 12)}</button>`,
    )
    .join('');
}
export function itemCards(cards) {
  return cards.length
    ? `<details><summary>复习卡 · ${cards.length} 张</summary>
 ${cards.map((c) => `<button data-edit-card="${c.id}">${h(c.front)} ${icon('note', 14)}</button>`).join('')}
 <a href="#review" class="link-btn">前往复习 ${icon('next', 14)}</a></details>`
    : '';
}
export function historyList(rows) {
  return `<div class="work-head"><h3>历史版本</h3><span>保留最近 12 版</span><span class="push"></span>
   ${rows.length ? '<button class="link-btn" data-work="erase-history">清除历史</button>' : ''}</div>
   ${
     rows
       .map(
         (
           r,
         ) => `<details><summary>${stamp(r.replaced)}　${time(r.replaced).slice(-5)}　·　第 ${r.revision + 1} 版</summary><div class="plain-note">${h(r.note)}</div>
   <button class="link-btn" data-version-restore="${r.revision}">恢复这一版</button></details>`,
       )
       .join('') || silent('还没有更早的笔记。')
   }`;
}
export function conflict(row) {
  return `<h3>其他设备已保存新的版本</h3><p>你的草稿还在下方。请对照最新内容，选择如何继续。</p>
 <div class="plain-note">${h(row.note || '（空笔记）')}</div>
 <div class="chip-row"><button class="border-btn" data-resolve="merge">合并后编辑</button>
 <button class="link-btn" data-resolve="theirs">采用另一版</button><button class="link-btn" data-resolve="mine">保存我的草稿</button></div>`;
}
