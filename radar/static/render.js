import { miniCalendar, sourcesArt, editionArt, miniBars } from './charts.js';
import { icon } from './icons.js';

export const h = (val) =>
  String(val ?? '').replace(
    /[&<>"']/g,
    (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[s],
  );
export const num = (n) => Number(n || 0).toLocaleString('zh-CN');
export const tracks = { agent: 'Agent 安全', infra: 'AI Infra 安全', both: '双方向' };
export const kinds = { news: '动态', paper: '论文', advisory: '公告' };
export const views = {
  about: ['info', '关于与致谢'],
  home: ['grid', '安全总览'],
  hot: ['hot', '热点追踪'],
  news: ['bolt', '实时动态'],
  library: ['star', '论文精选'],
  atlas: ['orbit', '路线地图'],
  curate: ['note', '精选管理'],
  papers: ['paper', '实时论文'],
  advisories: ['shield', '修复公告'],
  daily: ['daily', '安全日报'],
  saved: ['save', '我的书架'],
  hidden: ['hide', '已隐藏'],
  sources: ['data', '信源管理'],
  feed: ['inbox', '全部内容'],
  desk: ['desk', '研究台'],
  plans: ['route', '学习计划'],
  following: ['bell', '我的关注'],
  review: ['cards', '复习卡'],
  compare: ['compare', '论文对比'],
};
export const fixedKinds = { news: 'news', papers: 'paper', advisories: 'advisory' };
const sourceFirst = () => document.documentElement.dataset.language === 'source';
export const title = (r) => h(sourceFirst() ? r.original || r.title : r.zh_title || r.title);
export const alternate = (r) =>
  h(sourceFirst() ? r.zh_title || (r.original ? r.title : '') : r.zh_title ? r.title : r.original);
export const brief = (r) => h(r.zh_summary || r.summary);
export const dayText = (d) => (d ? d.slice(5).replace('-', ' / ') : '—');
export const today = () => new Date(Date.now() + 28800000).toISOString().slice(0, 10);
export function time(ts, withDay = false) {
  if (!ts) return '尚未同步';
  const s = new Date((ts + 28800) * 1000).toISOString();
  return (withDay || s.slice(0, 10) !== today() ? s.slice(5, 10) + ' ' : '') + s.slice(11, 16);
}
export function prettyDay(d) {
  const dt = new Date(d + 'T00:00:00Z');
  return (
    '周' + '日一二三四五六'[dt.getUTCDay()] + '，' + (dt.getUTCMonth() + 1) + ' 月 ' + dt.getUTCDate() + ' 日'
  );
}
export function dateText(r, full = false) {
  if (r.precision === 'year') return r.day + ' 年';
  if (r.precision === 'added') return r.day + ' 导入';
  const prefix = { announcement: '公告', digest: '收录', day: '发布', time: '发布' }[r.precision] || '收录';
  if (full) return r.day + (r.precision === 'time' ? ' ' + time(r.published).slice(-5) : '') + ' ' + prefix;
  if (r.precision === 'time' && r.day === today()) return '今天 ' + time(r.published);
  return (
    (r.day === today() ? '今天' : r.day.slice(0, 4) === today().slice(0, 4) ? r.day.slice(5) : r.day) +
    ' ' +
    prefix
  );
}
export function link(view, params = {}) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== '' && v != null) q.set(k, v);
  return '#' + view + (q.size ? '?' + q : '');
}
export function ext(url, text, cls = '') {
  if (!/^https?:\/\//.test(url || '')) return '';
  return `<a href="${h(url)}" class="${cls}" target="_blank" rel="noopener noreferrer">${text} ${icon('external', 15)}</a>`;
}
export function button(name, what, extra = '', cls = 'plain', label = '') {
  return `<button class="${cls}" title="${h(what)}" aria-label="${h(what)}" ${extra}>${icon(name)}${label}</button>`;
}
export const dot = (k) => `<i class="dot ${k}"></i>`;
export const endMark = () => `<div class="end">已读到这里</div>`;
export function empty(titleText, detail = '', reset = true) {
  return `<div class="empty">${icon('inbox', 32)}<h3>${h(titleText)}</h3><p>${h(detail)}</p>${reset ? '<a class="border-btn" href="#feed">查看全部内容</a>' : ''}</div>`;
}

export function navigation(view, params, o, status) {
  const c = o.counts;
  const navItem = (v, count) =>
    `<a href="#${v}" ${view === v || (['atlas', 'curate'].includes(view) && v === 'library') ? 'aria-current="page"' : ''}>${icon(views[v][0], 18)}<span>${v === 'about' ? '致谢' : views[v][1]}</span>${count !== undefined ? '<b>' + num(count) + '</b>' : ''}</a>`;
  const w = o.workspace;
  const nav = `<div class="navset"><p>探索</p>${['home', 'hot', 'news', 'library', 'papers', 'advisories', 'daily'].map((v) => navItem(v)).join('')}</div>
    <div class="navset research"><p>我的研究</p>${navItem('desk')}${navItem('plans')}${navItem('following', w.new || undefined)}${navItem('saved', c.saved || undefined)}
      ${navItem('review', w.due || undefined)}${navItem('compare', w.compared.length || undefined)}</div>
    <div class="navset secondary">${navItem('sources', status.errors || undefined)}${navItem('hidden')}
      <button data-do="rss">${icon('rss', 17)}RSS 订阅</button>${navItem('about')}
      <button data-work="settings">${icon('filter', 17)}阅读偏好与快捷键</button></div>`;
  const scheme = localStorage.getItem('infra-theme') || 'system';
  const account = status.account
    ? `<button data-do="devices" class="profile" title="管理登录设备"><b aria-hidden="true">${h(status.account.login[0])}</b><span>${h(status.account.login)}<small>站点所有者</small></span><i class="for-reader">管理登录设备</i>${icon('right', 15)}</button>`
    : '';
  const bottom = `${account}<div class="sync-stamp"><button id="updated" data-do="sources">${dot('agent')}信源状态</button>
    <a href="#sources" class="sync-grid" title="${status.healthy} 个信源可用，${status.errors} 个等待重试">${Array.from({ length: status.sources }, (_, i) => `<i class="${i < status.healthy ? 'ready' : i < status.healthy + status.errors ? 'pending' : ''}"></i>`).join('')}</a></div>
    <div class="theme-picker" role="group" aria-label="外观">${[
      ['light', 'sun', '浅色'],
      ['system', 'desktop', '跟随系统'],
      ['dark', 'moon', '深色'],
    ]
      .map(([mode, symbol, label]) =>
        button(symbol, label, `data-do="theme" data-mode="${mode}" aria-pressed="${scheme === mode}"`),
      )
      .join('')}</div>`;
  const mobile = [
    ['home', '总览'],
    ['desk', '研究台'],
    ['library', '论文'],
    ['advisories', '公告'],
    ['saved', '书架'],
  ]
    .map(
      ([key, label]) =>
        `<a href="#${key}" ${view === key || (['atlas', 'curate'].includes(view) && key === 'library') ? 'aria-current="page"' : ''}>${icon(views[key][0], 19)}${label}</a>`,
    )
    .join('');
  return [nav, bottom, mobile];
}

export function heading(view, params, o) {
  let caption = views[view][1];
  const c = o.counts;
  const subtitles = {
    home: `<a class="today-count" href="#daily">今日 <b>${num(c.today)}</b> 条</a><span> · </span>累计 <b>${num(c.total)}</b> 条<span> · </span><a href="#sources"><b>${num(c.publishers)}</b> 个来源 ${icon('external', 13)}</a>`,
    hot: '近 72 小时 · 综合来源、时效和相关性',
    news: `共 <b>${num(c.news)}</b> 条 · 按原发或收录时间排列`,
    papers: `已收录 <b>${num(c.paper)}</b> 篇研究`,
    advisories: `共 <b>${num(c.advisory)}</b> 条 · 修复信息以维护者发布为准`,
    daily: '按北京时间归档，随新资料更新',
    library: '按子方向读经典论文与近期代表作',
    atlas: '沿着延伸阅读关系发现下一个研究方向',
    curate: '维护路线、论文与阅读顺序',
    saved: `<b>${num(c.saved)}</b> 条收藏 · 进度与笔记随账号保存`,
    hidden: '已从阅读列表移除，可随时恢复',
    sources: '本机采集记录 · 北京时间',
    feed: `已收录 <b>${num(c[params.track] || c.total)}</b> 条资料`,
    about: '独立维护的本机阅读站',
    desk: prettyDay(o.day),
    plans: '按研究目标组合精选路线',
    following: '跟进路线、关键词和作者的新动态',
    review: '先回忆，再对照自己的答案',
    compare: '并排查看方法、导读与笔记',
  };
  if (view === 'feed' && params.track) caption = tracks[params.track];
  if (view === 'feed' && params.q) {
    caption = '搜索结果';
    subtitles.feed = '全文检索 · 标题、方法、摘要与笔记';
  }
  if (view === 'feed' && params.since) caption = '新收录';
  return `<div><h1>${caption}</h1><p>${subtitles[view]}</p></div>`;
}

function spark(r, o) {
  const tag = r.tags[0];
  const values = o.week.map((d) => o.nodes.filter((n) => n.day === d.day && n.tags.includes(tag)).length);
  const top = Math.max(2, ...values);
  const pts = values.map((n, i) => [2 + i * 10, 23 - (19 * n) / top]);
  const path =
    'M' +
    pts
      .map(([x, y], i) => (i === 0 ? `${x},${y}` : `C${x - 5},${pts[i - 1][1]} ${x - 5},${y} ${x},${y}`))
      .join('');
  return `<span class="spark ${r.track}" title="${h(tag)} · 近 7 天逐日条数　${values.join(' / ')}">
    <svg viewBox="0 0 66 27" role="img" aria-label="${h(tag)}近一周走势">
      <defs><linearGradient id="trend-${r.id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".25"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
      <path d="${path}L62,26L2,26Z" fill="url(#trend-${r.id})" />
      <path class="spark-stroke" pathLength="1" d="${path}" stroke="currentColor" stroke-width="1.55" fill="none" stroke-linecap="round"/><circle class="spark-echo" cx="62" cy="${pts[6][1]}" r="3" fill="currentColor"/><circle cx="62" cy="${pts[6][1]}" r="2.25" fill="currentColor"/></svg>
    <span>${h(tag)}</span>
  </span>`;
}
function headlineArt(row) {
  const text = [...row.tags, row.title].join(' ');
  const [key, color] =
    row.kind === 'advisory'
      ? ['shield', 'vermilion']
      : /GPU|推理|缓存|显存|内核|芯片/i.test(text)
        ? ['chip', 'indigo']
        : /记忆|检索|数据库|向量|RAG/i.test(text)
          ? ['data', 'jade']
          : /评测|评估|测试|检测|监控/.test(row.title)
            ? ['trend', 'mango']
            : /供应链|制品|权重/.test(text)
              ? ['gem', 'sky']
              : /权限|身份|认证|授权|隐私|隔离/.test(text)
                ? ['lock', 'ocean']
                : row.kind === 'paper'
                  ? ['paper', 'indigo']
                  : row.track === 'agent'
                    ? ['bolt', 'mango']
                    : ['grid', 'sky'];
  return `<span class="story-symbol ${color}" aria-hidden="true">${icon(key, 24)}</span>`;
}
export function hotList(rows, o, day = '') {
  const date = day ? day.slice(5).replace('-', ' / ') : '';
  const caption = day
    ? `<h2>${icon('calendar', 20)}${date} 收录</h2><span>按时间排序</span><a href="#daily?day=${day}" class="more">当日日报 ${icon('next', 15)}</a>`
    : `<h2>${icon('hot', 20)}今日焦点</h2><span>近 72 小时</span><a class="more" href="#hot">全部热点 ${icon('next', 15)}</a>`;
  return `<article class="panel hot-panel"><div class="panel-head">${caption}</div>
    <ol>${rows
      .map(
        (r, i) => `<li><button class="hot-link" title="${title(r)}" data-open="${r.id}">
      <b class="rank for-reader">第 ${i + 1} 条</b>${headlineArt(r)}
      <span class="headline"><strong>${title(r)}</strong><span class="short-brief">${brief(r) || h(r.original) || h(r.source)}</span><small>${dot(r.track)}${tracks[r.track]}<i></i>${r.publishers > 1 ? num(r.publishers) + ' 个来源 · ' + num(r.reports) + ' 篇报道' : h(r.source)}<i></i>${dateText(r)}</small></span>
      ${spark(r, o)}</button></li>`,
      )
      .join('')}</ol>
      ${rows.length ? '' : empty(day ? '这一天暂无收录' : '近 72 小时暂无热点', day ? '在时间图中选择其他日期。' : '有新资料后这里会自动更新。', !day)}</article>`;
}

export function skyTopics(o) {
  const peaks = (k) =>
    o.topics
      .filter((t) => (k === 'agent' ? t.agent > t.infra : t.infra >= t.agent))
      .sort((a, b) => b[k] - a[k]);
  const chosen = peaks('agent').slice(0, 3);
  const both = [
    ...chosen,
    ...peaks('infra')
      .filter((t) => !chosen.includes(t))
      .slice(0, 3),
  ];
  return [...both, ...o.topics.filter((t) => !both.includes(t))].slice(0, 6);
}
export function sky(o) {
  const points = skyTopics(o);
  const count = (k) => o.week.reduce((a, b) => a + b[k], 0);
  return `<article class="panel orbit-panel">
    <div class="panel-head"><h2 id="sky-heading">${icon('orbit', 20)}主题星图</h2><span>近 7 天</span><span class="push"></span>
      ${button('loops', '切换到环面', 'data-sky="shape"')}
      <button class="plain control" data-do="pause" aria-label="暂停星图动效">${icon('pause', 15)}${icon('play', 15)}</button>
      ${button('expand', '展开星图', 'data-sky="expand"')}
    </div>
    <div class="legend">${['agent', 'infra'].map((k) => `<a href="#feed?track=${k}&amp;days=7">${dot(k)}${tracks[k]} <strong>${count(k)}</strong></a>`).join('')}</div>
    <div id="orbit"><canvas class="sky-front" tabindex="0" role="img" aria-label="可交互主题星图。拖动旋转，左右键切换条目，回车阅读。"></canvas>
      ${points.map((t, i) => `<a class="topic-node ${t.agent > t.infra ? 'agent' : 'infra'} node-${i}" data-node="${i}" href="${h(link('feed', { tag: t.label, days: 7 }))}" title="查看近 7 天的${h(t.label)}内容"><span>${h(t.label)}</span><b>${t.count}</b></a>`).join('')}
      <span class="sky-readout" hidden></span>
      <div class="sky-zoom">${button('minus', '缩小星图', 'data-sky="out"')}${button('reset', '复位星图', 'data-sky="reset"')}${button('plus', '放大星图', 'data-sky="in"')}</div>
    </div>
    <div class="scan" ${o.nodes.length ? '' : 'hidden'}>
      <div class="scan-line"><span class="scan-label">选读</span><span id="scan-meta"></span><span class="push"></span><span class="scan-number"></span>
       ${button('left', '上一条', 'data-scan="-1"')}${button('right', '下一条', 'data-scan="1"')}</div>
      <button id="scan-title"></button>
      <div class="scan-progress" aria-hidden="true"><i></i></div>
    </div>
    ${o.nodes.length ? '' : '<p class="sky-blank">近 7 天暂无资料 · 等待信源更新</p>'}
  </article>`;
}

function tagLink(tag, extra = {}) {
  return `<a class="tag" href="${h(link('feed', { tag, ...extra }))}">${h(tag)}</a>`;
}
export function itemRow(r, { rank, hidden = false, compact = false, view = '' } = {}) {
  const name = r.saved_at ? '取消收藏' : '收藏';
  const type = `<span class="type ${r.kind}">${kinds[r.kind]}</span>`;
  const severity = { critical: '严重', high: '高', moderate: '中', medium: '中', low: '低' }[r.severity];
  const code = r.source === 'arXiv' ? r.url.match(/\/(\d{4}\.\d{4,5})/)?.[1] : '';
  const secondary =
    r.reports > 1
      ? num(r.reports) + ' 篇报道 · ' + num(r.publishers) + ' 个来源'
      : h(r.source) + (code ? ' ' + code : '');
  const info = brief(r) || h(r.authors) || h(r.original);
  const label = `<a class="track ${r.track}" href="#feed?track=${r.track === 'both' ? '' : r.track}">${dot(r.track)}${tracks[r.track]}</a>`;
  const save = button('save', name, `data-save="${r.id}" aria-pressed="${!!r.saved_at}"`, 'plain bookmark');
  return `<article class="item ${r.read_at ? 'read' : ''} ${compact ? 'compact' : ''}" data-row="${r.id}">
    ${['saved', 'papers', 'feed'].includes(view) ? `<input type="checkbox" aria-label="选择资料" class="batch-box" value="${r.id}">` : ''}
    ${rank ? `<b class="rank">${String(rank).padStart(2, '0')}</b>` : ''}
    <div class="time-rail"><strong>${r.day === today() ? '今天' : r.precision === 'year' ? r.day : r.day.slice(5).replace('-', ' / ')}</strong><span>${r.precision === 'time' ? time(r.published).slice(-5) : r.precision === 'announcement' ? '公告' : r.precision === 'digest' ? '收录' : r.precision === 'added' ? '导入' : '发布'}</span>${dot(r.track)}</div>
    <div class="item-body">
      <div class="meta">${type}${label}<i></i><span class="origin">${secondary}</span><i></i><time title="${dateText(r, true)}">${dateText(r)}</time>${r.zh_title ? '<small class="mt">机译</small>' : ''}</div>
      <h3><button data-open="${r.id}">${rowTitle(r)}</button></h3>
      ${evidence(r)}
      ${r.topic ? `<a class="route-badge" href="#library?topic=${r.topic}">精选 · ${h(r.route_title)} ↗</a>` : ''}
      ${view === 'saved' && r.note ? `<div class="my-excerpt">${h(r.note)}</div>` : ''}
      ${view === 'papers' && (r.original || r.zh_title) ? '<p class="paper-original">' + alternate(r) + '</p>' : ''}
      ${view === 'papers' && r.authors ? '<p class="paper-authors">' + h(r.authors) + '</p>' : ''}
      ${info ? `<p class="synopsis">${info}</p>` : ''}
      <div class="tail">${severity ? `<span class="severity ${r.severity}">评级 · ${severity}</span>` : ''}
      ${r.archived_at ? '<b class="tag">已归档</b>' : r.read_at ? '<span class="tag">已读</span>' : r.queued_at ? '<span class="tag">稍后读</span>' : r.opened_at ? '<span class="tag">阅读中</span>' : ''}
      ${r.tags
        .slice(0, 3)
        .map((t) => tagLink(t))
        .join('')}${r.note ? '<span class="has-note">' + icon('note', 14) + ' 笔记</span>' : ''}
      ${personalTags(r)}
      <span class="push"></span>${!hidden && r.kind === 'paper' ? compareButton(r) : ''}
      ${view === 'saved' && r.note ? `<button class="link-btn" data-annotate="${r.id}">编辑</button>` : ''}${ext(r.url, '原文', 'out')}</div>
    </div>
    <div class="row-action">${hidden ? button('refresh', '恢复', `data-restore="${r.id}"`, 'soft-btn', '恢复') : save}</div>
    </article>`;
}
const visibleTitle = (row) =>
  sourceFirst() ? (row.original ? 'original' : 'title') : row.zh_title ? 'zh_title' : 'title';
export function rowTitle(row) {
  const key = visibleTitle(row);
  const match = row.hits?.find((x) => x.field === key && x.match);
  if (!match) return title(row);
  const text = row[key];
  const index = text.indexOf(match.match);
  if (index < 0) return title(row);
  return (
    h(text.slice(0, index)) +
    '<mark>' +
    h(match.match) +
    '</mark>' +
    h(text.slice(index + match.match.length))
  );
}
export function evidence(row) {
  const hit = row.hits?.find((x) => x.field !== visibleTitle(row) && x.match);
  if (!hit) return '';
  return `<div class="found-in"><b>${h(hit.label)}</b><span>${h(hit.before)}<mark>${h(hit.match)}</mark>${h(hit.after)}</span></div>`;
}
export function searchScope(p, total) {
  if (!p.q) return '';
  const key = p.noted ? 'notes' : p.catalog || '';
  const labels = [
    ['', '全部资料'],
    ['curated', '精选论文'],
    ['live', '实时收录'],
    ['notes', '我的笔记'],
  ];
  return `<div class="search-scopes">${labels.map(([scope, caption]) => `<a href="${h(link('feed', { ...p, catalog: scope === 'notes' ? '' : scope, noted: scope === 'notes' ? '1' : '' }))}" ${scope === key ? 'aria-current="page"' : ''}>${caption}</a>`).join('')}<span>共 ${num(total)} 条</span></div>`;
}
export function personalTags(r) {
  return (
    (r.pinned_at ? `<span class="personal-tag">${icon('pin', 13)}置顶</span>` : '') +
    (r.labels || [])
      .slice(0, 3)
      .map((v) => `<a class="personal-tag" href="${h(link('saved', { label: v }))}">${h(v)}</a>`)
      .join('')
  );
}
export function compareButton(r) {
  return `<button class="link-btn compare-button" aria-pressed="${!!r.comparing}" data-compare="${r.id}">${icon('compare', 15)}<span>${r.comparing ? '已选对比' : '对比'}</span></button>`;
}
export function week(o, view) {
  const pool = o.nodes.filter((r) => !fixedKinds[view] || fixedKinds[view] === r.kind);
  function popular(get) {
    const counts = new Map();
    pool.flatMap(get).forEach((tag) => counts.set(tag, (counts.get(tag) || 0) + 1));
    return [...counts].sort((a, b) => b[1] - a[1]);
  }
  const topics = popular((row) => row.tags).slice(0, 7);
  const publishers = popular((row) => row.source).slice(0, 5);
  const v = fixedKinds[view] ? view : 'feed';
  return `<aside class="weekly">
  ${
    topics.length
      ? `<section class="panel"><div class="panel-head"><h2>热门主题</h2><span>近 7 天</span></div>
    <div class="topic-list tag-history">${topics
      .map(
        ([k, n]) =>
          `<a href="${h(link(v, { tag: k, days: 7 }))}"><span>#</span>${h(k)}${miniBars(
            o.week,
            pool.filter((row) => row.tags.includes(k)),
          )}<b>${n}</b></a>`,
      )
      .join('')}</div>
  </section>`
      : ''
  }
  ${
    publishers.length
      ? `<section class="panel"><div class="panel-head"><h2>活跃来源</h2><span>近 7 天</span></div>
    <div class="topic-list sources-list">${publishers.map(([k, n]) => `<a href="${h(link(v, { source: k, days: 7 }))}"><span>${h(k)}</span><b>${n}</b></a>`).join('')}</div>
  </section>`
      : ''
  }
  <button class="rss-card" data-do="rss">${icon('rss', 19)}订阅本地 RSS ${icon('next', 16)}</button></aside>`;
}

export function select(name, label, options, params) {
  return `<select name="${name}" aria-label="${label}"><option value="">${label}</option>${options.map(([k, v]) => `<option value="${h(k)}" ${String(params[name]) === String(k) ? 'selected' : ''}>${h(v)}</option>`).join('')}</select>`;
}
export function filters(view, p, o, open) {
  const show = !!(p.track || p.kind || p.days || p.source || p.tag || p.sort || p.channel || p.noted);
  const isHome = view === 'home';
  return `<div class="filters ${open ? 'expanded' : ''}">
    <div class="filter-line">
    ${isHome ? '<h2>' + icon('pulse', 21) + '最新动态</h2>' : ''}
    ${
      !fixedKinds[view]
        ? `<div class="pills" role="group" aria-label="内容类型">
    ${[['', '全部'], ...Object.entries(kinds)].map(([key, label]) => `<button data-choose="kind" data-value="${key}" aria-pressed="${(p.kind || '') === key}">${label}</button>`).join('')}</div>`
        : `<div class="pills" role="group" aria-label="关注方向">${[
            ['', '全部'],
            ['agent', 'Agent'],
            ['infra', 'AI Infra'],
          ]
            .map(
              ([key, label]) =>
                `<button data-choose="track" data-value="${key}" aria-pressed="${(p.track || '') === key}">${label}</button>`,
            )
            .join('')}</div>`
    }
    <span class="push"></span><button class="toggle" data-choose="unread" data-value="${p.unread ? '' : '1'}" aria-pressed="${!!p.unread}">仅未读<span></span></button>
    <button class="plain filter-trigger ${show ? 'selected' : ''}" data-do="filter" aria-expanded="${open}" title="更多筛选" aria-label="更多筛选">${icon('filter', 17)}<span>筛选</span></button>
    ${['papers', 'feed'].includes(view) ? button('checks', '批量整理', 'data-do="select"') : ''}
    </div>
    <form class="filter-options" ${open ? '' : 'hidden'}>
    ${fixedKinds[view] ? '' : select('track', '全部方向', Object.entries(tracks).slice(0, 2), p)}
    ${select(
      'tag',
      '全部主题',
      o.tags.map((t) => [t.label, t.label]),
      p,
    )}
    ${
      view === 'hot'
        ? ''
        : select(
            'days',
            '不限时间',
            [
              [1, '今天'],
              [3, '近 3 天'],
              [7, '近 7 天'],
              [30, '近 30 天'],
              [90, '近 90 天'],
            ],
            p,
          )
    }
    ${select(
      'source',
      '所有来源',
      o.publishers.map((v) => [v, v]),
      p,
    )}
    ${
      !['hot', 'hidden'].includes(view)
        ? select(
            'sort',
            view === 'saved' ? '最近收藏' : isHome ? '当日混排' : p.q ? '按相关性' : '最新发布',
            view === 'saved'
              ? [['new', '最新发布']]
              : isHome
                ? [
                    ['new', '最新发布'],
                    ['seen', '最近收录'],
                  ]
                : [
                    ['seen', '最近收录'],
                    ...(p.q
                      ? [
                          ['new', '最新发布'],
                          ['old', '从早到晚'],
                        ]
                      : []),
                  ],
            p,
          )
        : ''
    }
    ${view === 'saved' ? select('noted', '包含全部', [[1, '仅看有笔记']], p) : ''}
    <a class="link-btn" href="#${view}">重置</a></form>
    <div class="query-tags">
    ${Object.entries({
      q: p.q,
      catalog: !p.q && p.catalog === 'curated' ? '仅精选' : !p.q && p.catalog === 'live' ? '仅实时' : '',
      noted: !p.q && p.noted ? '有笔记' : '',
      track: tracks[p.track],
      tag: p.tag,
      days: p.days ? '近 ' + p.days + ' 天' : '',
      source: p.source,
      channel: p.channel,
      day: p.day,
      since: p.since ? '上次访问后收录' : '',
    })
      .filter(([, v]) => v)
      .map(
        ([k, v]) => `<button data-choose="${k}" data-value="" class="chip">${h(v)} ${icon('x', 14)}</button>`,
      )
      .join('')}
    </div></div>`;
}

export function report(data, p) {
  const options = data.days.slice();
  if (!options.some((x) => x.day === data.day)) options.push({ day: data.day, n: data.items.length });
  if (!options.some((x) => x.day === today())) options.push({ day: today(), n: 0 });
  options.sort((a, b) => b.day.localeCompare(a.day));
  const pos = options.findIndex((x) => x.day === data.day);
  const step = (delta, name, label) =>
    button(
      name,
      label,
      `data-choose="day" data-value="${options[pos + delta]?.day ?? ''}" ${options[pos + delta] ? '' : 'disabled'}`,
    );
  const sections = Object.entries(kinds).filter(([k]) => data.counts[k]);
  const sources = new Set(data.items.map((r) => r.source)).size;
  const archiveLink = (d) => h(link('daily', { day: d.day, track: p.track || '' }));
  const otherDays = options.slice(Math.max(0, pos - 1), pos + 8);
  const date = data.day;
  const [yy, mm, dd] = date.split('-');
  return `<div class="daily-nav"><div class="date-steps">${step(1, 'left', '上一期')}
    <select name="day" aria-label="日报日期">${options.map((x) => `<option value="${x.day}" ${x.day === data.day ? 'selected' : ''}>${x.day}${x.day === today() && innerWidth > 600 ? ' · 今天' : ''}</option>`).join('')}</select>
    ${step(-1, 'right', '下一期')}</div>${select('track', '全部方向', Object.entries(tracks).slice(0, 2), p)}
    <span class="push"></span><a class="border-btn" aria-label="下载 Markdown 日报" href="/daily/${data.day}.md?track=${h(p.track || '')}" download>${icon('download', 16)} <span>下载 Markdown</span></a></div>
    <div class="edition">
      <aside class="archives">
        ${miniCalendar(date, options, p.track)}
        <h3>往期日报</h3>
        ${otherDays.map((d) => `<a href="${archiveLink(d)}" ${d.day === date ? 'aria-current="date"' : ''}><b>${d.day.slice(5).replace('-', ' / ')}</b><span>${d.n} 条</span>${icon('right', 14)}</a>`).join('')}
        <p class="fine">归档按北京时间汇总。原发日期不明时，标注上游收录日。</p>
      </aside>
      <article class="report">
       <div class="folio"><span>${yy} 年 ${Number(mm)} 月 ${Number(dd)} 日 · ${prettyDay(date).split('，')[0]}</span><span>${tracks[p.track] || 'AGENT & INFRA'}</span></div>
       <div class="masthead"><div><h2>安全日报</h2><small>AI INFRA SAFETY &nbsp; / &nbsp; DAILY</small></div>${editionArt(data.day)}<div class="dateline">${dd}</div></div>
       <div class="edition-index"><a href="#daily?day=${date}"><b>${data.items.length}</b> 条资料</a><span><b>${sources}</b> 个来源</span>
         <span class="push"></span>${sections.map(([k, label]) => `<button data-jump="${k}" class="${k}">${label} ${data.counts[k]} ${icon('down', 13)}</button>`).join('')}</div>
       <div class="report-tags">${data.topics.map(([k]) => tagLink(k, { day: date })).join('')}</div>
       ${
         data.items.length
           ? sections
               .map(
                 ([k, label], i) =>
                   `<section class="report-section" id="edition-${k}"><h2><em>0${i + 1}</em>${label} <span>${data.counts[k]} 条</span></h2>${data.items
                     .filter((r) => r.kind === k)
                     .map((r) => itemRow(r, { compact: true }))
                     .join('')}</section>`,
               )
               .join('')
           : empty('这天没有符合条件的记录', '可以切换方向或查看上一期日报。', false)
       }
      </article>
    </div>`;
}

export function about(s, o) {
  const c = o.counts;
  return `<article class="about">
    <p class="eyebrow">AIINFRA<span>SAFETY</span>　 /　 ABOUT</p>
    <h2>把分散的安全研究，<br>汇成每天的一份阅读清单。</h2>
    <p>这里记录智能体与 AI 基础设施安全。每条资料保留出处，方便从一则简报回到原始研究和项目公告。</p>
    <div class="sources-wave">${sourcesArt()}</div>
    <div class="source-tally">${[
      ['sources', '个订阅源', s.sources],
      ['news', '条动态', c.news],
      ['papers', '篇论文', c.paper],
      ['advisories', '条公告', c.advisory],
    ]
      .map(([v, t, n]) => `<a href="#${v}"><b>${num(n)}</b> ${t} ${icon('external', 16)}</a>`)
      .join('')}</div>
    <div class="thanks"><h3>来源与致谢</h3>
    <section><h4>${ext('https://aisafetyhot.com/zh', 'AI Safety HOT')}</h4>
    <p>感谢 Oscar (Yutao) Wu 维护中文简报、论文题录和公开归档。本项目参考了其阅读体验、科研观测台和按主题组织资料的方式。上游公开归档文字经本机筛选、分类与排序，保留署名，按 ${ext('https://github.com/wuyoscar/AISafetyHot/blob/main/LICENSE', 'CC BY-NC 4.0')} 使用。</p></section>
    <section><h4>${ext('https://github.com/KKKKhazix/AIHOT', 'AIHOT')}</h4><p>感谢数字生命卡兹克公开热点站框架。按事件合并多源报道、以时间轴阅读动态的思路也给了这个版本启发。</p></section>
    <section><h4>${ext('https://github.com/Tardfyou/AIInfraSafety', 'AIInfraSafety')}</h4><p>本机版由 Tardfyou 独立维护，应用代码使用 MIT 许可。原文章、论文和数据仍归各自作者及来源所有。${ext('https://github.com/Tardfyou/AIInfraSafety/blob/main/NOTICE.md', '完整致谢与使用说明')}</p></section>
    </div>
  </article>`;
}

export function sources(s, watch) {
  const tr = s.translation;
  return `<div class="source-overview panel"><div><small>可用信源</small><b>${s.healthy} / ${s.sources}</b></div><div><small>本轮新增</small><b>${num(s.last_run.added)}</b></div>
    <div><small>上次检查</small><b>${time(s.last_run.finished, true)}</b></div><div><small>本机翻译</small><b>${tr.enabled ? (tr.active ? '处理中 · ' : '已完成 ') + num(tr.count) + ' 条' : '关闭'}</b></div></div>
    ${s.problem || tr.problem ? `<p class="warning">${h(s.problem || tr.problem)}</p>` : ''}
    <div class="panel source-table">
      <div class="panel-head"><h2>各信源状态</h2><span>同一条内容可来自多个信源</span></div>
      <div class="source-picker"><label>${icon('search', 15)}<input type="search" id="filter-sources" aria-label="搜索信源" placeholder="搜索名称或域名"></label>
       <select id="source-kind" aria-label="选择信源类型"><option value="">全部信源</option><option value="watched">已关注</option>
        <option value="arxiv">arXiv 分类</option><option value="feed">机构博客</option><option value="advisory">修复公告</option><option value="error">待重试</option></select>
       <span id="source-tally">${s.channels.length} 个信源</span></div>
      <div class="table-wrap"><table><thead><tr><th>信源</th><th>同步状态</th><th>已收录</th><th>间隔</th><th>最近成功</th><th>下次检查</th></tr></thead>
      <tbody>${s.channels
        .map(
          (
            v,
          ) => `<tr data-category="${h(v.type)}" data-failed="${!!v.error}"><td><div class="source-channel">${ext(v.url, h(v.name))}${watch(v.id)}</div></td><td>${v.error ? `<span class="warn">待重试 · ${h(v.error)}</span>` : v.success ? '<span class="ok">正常</span>' : '等待首次同步'}</td>
        <td>${v.count ? `<a class="data-link" href="${h(link('feed', { channel: v.id }))}">${v.count} 条</a>` : '0 条'}</td>
        <td>${v.minutes % 60 ? v.minutes + ' 分钟' : v.minutes / 60 + ' 小时'}</td><td>${time(v.success, true)}</td><td>${v.next_at ? time(v.next_at, true) : '—'}</td></tr>`,
        )
        .join('')}</tbody></table></div>
    </div>
    <div class="panel info-panel"><h2>收录方式</h2>
      <p>仅保留与智能体或 AI 基础设施有关的安全事件、研究和修复公告。中英文规则可能误判，可在条目详情中隐藏不相关的内容。</p>
      <p>用原文链接、arXiv 编号与公告编号合并重复内容，日期优先采用原文发布时间。日报、趋势按北京时间汇总，同时关联两个方向的条目在总数中只计算一次。</p>
      <p>本地数据库每天保留一份备份。公开信源失败会退避重试，历史内容仍可阅读。信源与同步周期在项目的 sources.toml 里调整，重启服务后生效。</p>
      <p>本站独立实现，设计与部分题录参考 wuyoscar 的 ${ext('https://github.com/wuyoscar/AISafetyHot', 'AI Safety HOT')}。经本地筛选和分类的上游归档文字按 ${ext('https://creativecommons.org/licenses/by-nc/4.0/', 'CC BY-NC 4.0')} 使用，原作版权归各自作者与来源所有。</p>
    </div>`;
}
export function drawerHeader(what, id = '') {
  return `<div class="drawer-head"><span>${what}</span><span class="push"></span>
    <i class="reading-position" aria-hidden="true"></i>
    ${id ? button('copy', '复制本地链接', `data-do="copy-current"`) : ''}
    ${button('x', '关闭', 'data-do="close"')}</div>`;
}
export function detail(r, readingTools = '') {
  const original = alternate(r);
  const pdf = r.kind === 'paper' ? officialPDF(r.url) : '';
  const save = r.saved_at ? '已收藏' : '收藏';
  const isStory = (a) => a.story && a.story === r.story;
  const grouped = r.related.filter(isStory);
  const related = r.related.filter((a) => !isStory(a));
  const relatedList = (titleText, items) =>
    items.length
      ? `<section class="rel"><h3>${titleText}</h3>${items.map((a) => `<button data-open="${a.id}"><span>${title(a)}<small>${h(a.source)} · ${a.day}</small></span>${icon('right', 16)}</button>`).join('')}</section>`
      : '';
  return `${drawerHeader(kinds[r.kind] + '详情', r.id)}
  <div class="drawer-body">
    <div class="meta"><span class="track ${r.track}">${dot(r.track)}${tracks[r.track]}</span><i></i>${dateText(r, true)}</div>
    <h2 id="drawer-title">${title(r)}</h2>
    ${original ? `<p class="original">${original}</p>` : ''}
    ${r.authors?.length > 170 ? `<details class="byline full-byline"><summary>${h(r.source)} · ${h(r.authors.split(' · ').slice(0, 2).join(' · ').slice(0, 56))} 等　展开作者</summary><p>${h(r.authors)}</p></details>` : `<div class="byline">${h(r.source)}${r.authors ? ' · ' + h(r.authors) : ''}</div>`}
    <div class="tail">${r.tags.map((t) => tagLink(t)).join('')}</div>
    ${brief(r) ? `<div class="abstract"><h3>${r.kind === 'advisory' ? '公告摘要' : r.zh_summary ? '本机导读' : r.topic ? '精选导读' : r.kind === 'paper' ? '研究摘要' : '内容摘要'}</h3><p>${brief(r)}</p></div>` : ''}
    ${r.zh_title ? `<p class="fine">标题${r.zh_summary ? '及导读' : ''}由本机模型翻译整理，关键结论请核对原文。</p>` : ''}
    ${r.zh_summary && r.summary ? `<details><summary>查看英文摘要</summary><p lang="en">${h(r.summary)}</p></details>` : ''}
    ${r.credit ? `<p class="credit">题录或摘要来自 ${ext(r.credit, 'AI Safety HOT')} · ${ext('https://creativecommons.org/licenses/by-nc/4.0/', 'CC BY-NC 4.0')}</p>` : ''}
    <div class="item-actions">${ext(r.url, '打开原文', 'primary')}${pdf ? ext(pdf, 'PDF', 'border-btn') : ''}
      ${button('save', save, `data-save="${r.id}" aria-pressed="${!!r.saved_at}"`, 'border-btn bookmark', save)}
      <button class="link-btn" data-read="${r.id}" data-value="${r.read_at ? '0' : '1'}">${r.read_at ? '标为未读' : '标为已读'}</button>
      <button class="link-btn" ${r.hidden_at ? 'data-restore' : 'data-hide'}="${r.id}">${r.hidden_at ? '恢复' : '隐藏'}</button>
    </div>
    ${readingTools}
    <form id="notes" data-id="${r.id}" data-revision="${r.revision}"><label for="note">我的笔记</label><textarea id="note" rows="5" maxlength="6000" placeholder="记下思考或后续要读的内容…">${h(r.note)}</textarea>
      <div><small id="note-status">保存在本机 · 记笔记时自动收藏</small><button type="submit" class="border-btn">保存笔记</button></div>
    </form>
    <section id="note-history" hidden></section>
    ${relatedList('同一事件的其他报道', grouped)}${relatedList('相关内容', related)}
    <p class="fine">${r.seen < 0 ? '个人导入 · 仅本人可见' : r.seen ? '本机首次收录于 ' + new Date((r.seen + 28800) * 1000).toISOString().slice(0, 16).replace('T', ' ') + '（北京时间）' : '本地精选题录 · 请以原论文为准'}</p>
    ${r.seen < 0 && !r.topic ? '<button class="link-btn danger" data-work="remove-import">删除这条个人文献</button>' : ''}
  </div>`;
}
export function officialPDF(url) {
  const arxiv =
    /^https?:\/\/(?:www\.|export\.)?arxiv\.org\/(?:abs|html)\/(\d{4}\.\d{4,5}(?:v\d+)?)\/?$/i.exec(url);
  if (arxiv) return 'https://arxiv.org/pdf/' + arxiv[1];
  const acl = /^https:\/\/aclanthology\.org\/([a-z0-9.-]+)\/?$/i.exec(url);
  if (acl && !acl[1].endsWith('.pdf')) return 'https://aclanthology.org/' + acl[1] + '.pdf';
  return '';
}
export function subscriptions(p) {
  const feed = location.origin + '/feed.xml';
  const links = [
    ['全部内容', ''],
    ['Agent 安全', '?track=agent'],
    ['AI Infra 安全', '?track=infra'],
    ['研究论文', '?kind=paper'],
    ['修复公告', '?kind=advisory'],
  ];
  const keys = ['kind', 'tag', 'track', 'q'];
  const q = new URLSearchParams(Object.entries(p).filter(([k, v]) => keys.includes(k) && v));
  if (q.size && !links.some(([, v]) => v === '?' + q)) links.unshift(['当前主题筛选', '?' + q]);
  return `${drawerHeader('订阅')}<div class="drawer-body"><h2 id="drawer-title">本机 RSS 订阅</h2><p class="fine">复制链接到能访问本机的 RSS 阅读器。每个订阅最多包含近期 50 条，收藏状态与笔记仅保留在站内。</p>
    ${links.map(([k, v]) => `<div class="feed-url"><strong>${k}</strong><div><a href="${h(feed + v)}" target="_blank" rel="noopener">${h(feed + v)}</a>${button('copy', '复制 RSS 地址', `data-copy="${h(feed + v)}"`)}</div></div>`).join('')}
  </div>`;
}
export function devices(data, account) {
  return `${drawerHeader('登录与设备')}<div class="drawer-body">
    <h2 id="drawer-title">${h(account.login)} · 站点所有者</h2>
    <a href="#curate" class="border-btn owner-edit">${icon('note', 16)}精选管理 ${icon('next', 16)}</a>
    <p class="fine">GitHub 已验证 · 此设备使用独立会话，活跃时自动续期，连续 ${data.days} 天未使用后需要重新登录。</p>
    <section class="devices">${data.devices
      .map(
        (
          d,
        ) => `<div class="device"><div><strong>${h(d.label)}</strong><small>上次使用　${time(d.last_seen, true)}　·　首次登录　${time(d.created, true)}</small></div>
    ${d.id === data.current ? '<b>当前设备</b>' : `<button class="border-btn" data-revoke="${d.id}">移除</button>`}</div>`,
      )
      .join('')}</section>
    <div class="item-actions"><button data-do="logout" class="primary">退出本机登录</button>
    ${data.devices.length > 1 ? '<button data-revoke="others" class="border-btn">退出所有其他设备</button>' : ''}</div></div>`;
}
