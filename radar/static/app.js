import * as R from './render.js';
import * as library from './reading.js';
import { icon } from './icons.js';
import { orbit } from './orbit.js';
import { paperTrend } from './charts.js';
import { river, replay } from './week.js';
import * as W from './workviews.js';
import { workspace } from './workspace.js';
import { setupSearch } from './search.js';
import { mode, reduced, tween, switchTheme } from './motion.js';
import * as effects from './experience.js';
import { illustrations } from './models.js';
import { diagrams } from './diagrams.js';
import { createMap } from './map-view.js';
import { topicFlow, activateFlow } from './topics-flow.js';
import { setupWindow, readingTop, scrollReading } from './window.js';
import { dailyCover, mountScenery } from './landscape.js';
import { currents } from './currents.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const dialog = $('#drawer');
const { h, num, link } = R;
let view = 'home',
  params = {},
  overview,
  status,
  active,
  total = 0,
  received = 0;
let stopped = () => {},
  timer,
  notices,
  rendering = 0,
  focusTarget = null,
  openFilter = false;
let displayedKey = '',
  itemSeq = 0,
  loadingMore = false,
  nextReload = false,
  lastTranslation = 0;
const allRows = new Map();
let activeMap = null;
let activeOrbit = null;
const positions = new Map();
history.scrollRestoration = 'manual';
let book = { paths: [], shelf: { folders: [], counts: {} } };
const atDirectory = () => view === 'library' && !params.topic && !params.catalog && !params.q;
const hashParams = new Set([
  'track',
  'q',
  'kind',
  'tag',
  'channel',
  'source',
  'sort',
  'days',
  'day',
  'noted',
  'unread',
  'item',
  'since',
  'catalog',
  'topic',
  'folder',
  'stage',
  'shelf',
  'venue',
  'core',
  'active',
  'label',
  'finished',
  'follow',
  'offset',
  'new',
  'mode',
  'plan',
  'program',
  'depth',
  'pick',
]);
let checkpoint = Number(localStorage.getItem('infra-checkpoint')) || 0;
const loadOverview = () => request('/api/overview?since=' + checkpoint);
const state = () => ({ active, params, view, overview, book });
const work = workspace({
  state,
  request,
  toast,
  close,
  copy,
  markChanged: () => {
    nextReload = true;
  },
  refresh: updateOverview,
  edit: editItem,
  persist: persistNote,
  fail: failed,
  reload: () => displayPage({ reset: false, keepLimit: true }),
  open(html) {
    focusTarget = document.activeElement;
    openModal(html);
  },
});

async function request(path, method = 'GET', data) {
  const opts = { method, cache: 'no-store' };
  if (data !== undefined) {
    opts.headers = { 'Content-Type': 'application/json', 'X-Reader': 'local' };
    opts.body = JSON.stringify(data);
  }
  let res;
  try {
    res = await fetch(path, opts);
  } catch (err) {
    const noteWrite =
      method === 'PATCH' &&
      /^\/api\/items\/[a-f0-9]{24}$/.test(path) &&
      typeof data?.note === 'string' &&
      Number.isInteger(data.revision) &&
      Object.keys(data).every((k) => ['note', 'saved', 'revision'].includes(k));
    if ((method !== 'GET' && !noteWrite) || !navigator.onLine) throw err;
    await new Promise((resolve) => setTimeout(resolve, 320));
    if (noteWrite) {
      // A disconnect can also mean the write succeeded but its response was lost.
      // Only repeat a write against an unchanged revision, never against a newer note.
      const current = await request(path);
      if (
        current.note === data.note.trim() &&
        (data.saved === undefined || Boolean(current.saved_at) === data.saved)
      )
        return current;
      if (current.revision !== data.revision)
        throw Object.assign(new Error('另一台设备已修改这篇笔记，请先处理冲突'), { code: 'note_conflict' });
    }
    res = await fetch(path, opts);
  }
  if (res.status === 401) {
    location.replace('/auth/login' + location.hash);
    throw new Error('请使用 GitHub 登录');
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const error = new Error(body.error || '读取失败，请稍后重试');
    error.code = body.code;
    error.duplicate = body.duplicate;
    throw error;
  }
  const marker = res.headers.get('X-Reader-Revision');
  if (marker) {
    if (status) status.reader_revision = marker;
    try {
      localStorage.setItem('infra-refresh', marker);
    } catch {
      /* The regular status check also syncs open pages. */
    }
  }
  return res.json();
}
function toast(text, undo = '', batch = '') {
  const box = $('#toast');
  if (dialog.open) dialog.append(box);
  else document.body.append(box);
  box.innerHTML =
    h(text) +
    (batch
      ? ` <button data-undo-batch="${h(batch)}">撤销整理</button>`
      : undo
        ? ` <button data-restore="${h(undo)}">撤销</button>`
        : '');
  box.hidden = false;
  tween(
    box,
    [
      { opacity: 0.15, translate: '0 8px' },
      { opacity: 1, translate: '0 0' },
    ],
    210,
  );
  clearTimeout(notices);
  notices = setTimeout(
    () => {
      box.hidden = true;
    },
    batch ? 9500 : undo ? 5200 : 2600,
  );
}
function failed(error) {
  if (error.code !== 'note_conflict' && error.code !== 'card_conflict') console.error(error);
  toast(error.message || '连接失败，请检查本地服务');
}
function locationState() {
  const [name = '', query = ''] = (
    location.hash.slice(1) ||
    localStorage.getItem('infra-landing') ||
    'home'
  ).split('?');
  const v = Object.hasOwn(R.views, name) ? name : 'home';
  const args = Object.fromEntries(
    [...new URLSearchParams(query)].filter(([k, v]) => hashParams.has(k) && v.length && v.length <= 160),
  );
  const id = /^[0-9a-f]{24}$/.test(args.item) ? args.item : null;
  delete args.item;
  if (args.since && !/^\d{1,11}$/.test(args.since)) delete args.since;
  if (args.track && !['agent', 'infra'].includes(args.track)) delete args.track;
  if (args.day && !/^\d{4}-\d{2}-\d{2}$/.test(args.day)) delete args.day;
  if (args.kind && !Object.hasOwn(R.kinds, args.kind)) delete args.kind;
  if (args.days && !/^\d{1,3}$/.test(args.days)) delete args.days;
  if (args.topic && !/^[a-z0-9-]{1,42}$/.test(args.topic)) delete args.topic;
  if (v !== 'curate' || !/^[a-f0-9]{24}$/.test(args.pick)) delete args.pick;
  if (args.folder && !/^[a-f0-9]{20}$/.test(args.folder)) delete args.folder;
  if (args.follow && !/^[a-f0-9]{20}$/.test(args.follow)) delete args.follow;
  if (args.offset && !/^\d{1,7}$/.test(args.offset)) delete args.offset;
  if (args.finished && !/^\d{4}-\d{2}-\d{2}$/.test(args.finished)) delete args.finished;
  if (args.mode && !['all', 'paused', 'due'].includes(args.mode)) delete args.mode;
  if (args.plan && !/^[a-f0-9]{20}$/.test(args.plan)) delete args.plan;
  if (args.program && !/^[a-z-]{1,42}$/.test(args.program)) delete args.program;
  if (args.depth && !['2', '6', '8'].includes(args.depth)) delete args.depth;
  if (
    args.shelf &&
    ![
      'recent',
      'saved',
      'queued',
      'reading',
      'done',
      'archive',
      'notes',
      'unread',
      'pinned',
      'imported',
      'finished',
    ].includes(args.shelf)
  )
    delete args.shelf;
  return { v, args, id, key: link(v, args) };
}
function query() {
  const filter = { ...params };
  if (view === 'home' && !filter.kind && !filter.sort) filter.sort = 'mixed';
  if (R.fixedKinds[view]) filter.kind = R.fixedKinds[view];
  if (view === 'saved') {
    if (!filter.folder && !filter.shelf && !filter.label) filter.shelf = 'saved';
    filter.sort =
      filter.sort ||
      (filter.folder || filter.shelf === 'saved'
        ? 'saved'
        : filter.shelf === 'queued'
          ? 'queue'
          : filter.shelf === 'recent'
            ? 'opened'
            : filter.shelf === 'done'
              ? 'finished'
              : filter.shelf === 'archive'
                ? 'archived'
                : 'changed');
  } else if (view === 'library') {
    filter.catalog = 'curated';
    if (filter.topic) filter.sort = 'path';
  } else if (view === 'papers') {
    filter.active = '1';
    filter.catalog = 'live';
  } else if (view === 'hidden') {
    filter.hidden = '1';
    filter.sort = 'hidden';
  }
  return filter;
}
function setFilter(k, v) {
  const next = { ...params, [k]: v };
  if (k === 'days') delete next.day;
  location.hash = link(view, next);
}
function drawNav() {
  if (!overview || !status) return;
  const previous = effects.rememberNavigation();
  const [nav, bottom, mobile] = R.navigation(view, params, overview, status);
  $('#nav').innerHTML = nav;
  $('#bottom').innerHTML = bottom;
  $('#dock').innerHTML = mobile;
  document.body.dataset.page = view;
  effects.navigation(previous);
  $('#theme-mobile').innerHTML = icon(document.documentElement.dataset.theme === 'light' ? 'sun' : 'moon');
  $('#heading').innerHTML = R.heading(view, params, overview);
  $('#mobile-heading').innerHTML = $('#heading').innerHTML;
  const { last_seen, arrivals } = overview.counts;
  if (!checkpoint && last_seen) checkpoint = last_seen;
  if (last_seen && view === 'home') localStorage.setItem('infra-checkpoint', String(last_seen));
  $('#arrivals').innerHTML =
    view === 'home' && arrivals
      ? `<div class="arrival">${icon('inbox', 17)}<a href="${h(link('feed', { since: checkpoint, sort: 'seen' }))}">上次访问后新收录 ${num(arrivals)} 条 ${icon('next', 14)}</a>${R.button('x', '关闭提示', 'data-do="ack"')}</div>`
      : '';
  syncIndicator();
  drawMotion();
  work.paint();
}
function drawMotion() {
  const el = $('#motion');
  const off = reduced(),
    system = matchMedia('(prefers-reduced-motion: reduce)').matches;
  el.innerHTML = icon(off ? 'play' : 'pause', 15) + '<span>' + (off ? '动效已关' : '动效') + '</span>';
  el.title = system ? '已按系统偏好减少动效' : off ? '开启全站动效' : '关闭全站动效';
  el.setAttribute('aria-label', (off ? '动效已关' : '动效') + '，' + el.title);
  el.setAttribute('aria-pressed', String(!off));
  el.dataset.motion = mode();
}
window.addEventListener('reader-motion', drawMotion);
function syncIndicator() {
  if (!status || !$('#updated')) return;
  const running = status.running;
  const text = running
    ? `正在同步 ${status.completed}/${status.total}`
    : status.last
      ? `${R.time(status.last)} 已同步`
      : '等待首次同步';
  $('#updated').innerHTML =
    `<i class="indicator ${running ? 'working' : status.errors === status.sources ? 'bad' : ''}"></i>${h(text)}`;
  $('#updated').title = `${status.healthy}/${status.sources} 个信源可用，点击查看详情`;
  $('#refresh').disabled = running;
}
async function apiList(offset = 0, limit = 20) {
  const q = new URLSearchParams({ ...query(), limit: String(limit), offset: String(offset) });
  if (view === 'following') return request('/api/following?' + q);
  return request((view === 'hot' ? '/api/hot?' : '/api/items?') + q);
}
function libraryBody(result, append = false) {
  total = result.total;
  received = (append ? received : 0) + result.items.length;
  result.items.forEach((row) => allRows.set(row.id, row));
  const html = result.items
    .map((row, i) =>
      view === 'library'
        ? library.pick(row, !!params.topic)
        : view === 'following'
          ? W.watched(row, work.watches())
          : R.itemRow(row, { view, rank: view === 'hot' ? i + 1 : 0, hidden: view === 'hidden' }),
    )
    .join('');
  const container = $('#list');
  if (!append) container.innerHTML = '';
  container.insertAdjacentHTML('beforeend', html);
  if (append) effects.appear(received - result.items.length);
  if (append && container.classList.contains('select-mode')) recount();
  $('#hits').textContent = `${num(received)} / ${num(total)} 条`;
  if (!total) {
    if (view === 'following')
      container.innerHTML = R.empty(
        params.new ? '暂时没有新收录' : '暂无匹配的内容',
        '尝试修改关注条件，或稍后查看更新。',
        false,
      );
    else if (view === 'saved' && Object.keys(params).length)
      container.innerHTML = R.empty('这里还没有记录', '调整筛选条件，或在详情中整理资料。', false);
    else if (view === 'saved' && !Object.keys(params).length)
      container.innerHTML = R.empty('还没有收藏', '点击条目旁的书签，即可在这里继续阅读。');
    else if (view === 'hidden' && !Object.keys(params).length)
      container.innerHTML = R.empty('没有隐藏的内容', '在详情中隐藏的条目可以从这里恢复。', false);
    else if (!overview.counts.total)
      container.innerHTML = R.empty('正在等待首批内容', '可到信源管理查看采集进度。', false);
    else container.innerHTML = R.empty('当前没有匹配内容', '试试其他关键词，或减少筛选条件。');
  }
  $('#pager').innerHTML =
    received < total
      ? `<button data-do="more" class="border-btn">加载更多 ${icon('down', 15)}</button>`
      : total > 0
        ? R.endMark()
        : '';
}
function mountList(result, skyPosition) {
  if (view === 'library') {
    if (atDirectory()) {
      received = 0;
      $('#content').innerHTML = library.overview(book, params, overview.workspace.follows);
      return;
    }
    const g = book.paths.find((t) => t.slug === params.topic);
    $('#content').innerHTML =
      library.tabs(view) +
      (g
        ? library.guideTop(g, params, W.followButton({ topic: g.slug }, overview.workspace.follows))
        : library.finder(params, result, book.venues)) +
      '<div id="list" class="pick-list"></div>' +
      library.pager +
      (g ? library.recent(g) + library.adjacent(g, book.paths) : '');
    libraryBody(result);
    return;
  }
  if (view === 'saved') {
    $('#content').innerHTML =
      W.tabs(view, overview.workspace) + library.tabs(view) + library.shelfPanel(params, book.shelf, result);
    libraryBody(result);
    return;
  }
  const home = view === 'home';
  const highlights = home
    ? `${dailyCover(overview)}<div class="hero">${R.hotList(overview.hot, overview)}${R.sky(overview)}</div>${river(overview)}`
    : view === 'papers'
      ? library.tabs(view) + paperTrend(overview)
      : view === 'hot'
        ? topicFlow(result.items, params)
        : '';
  const hasSidebar = !['saved', 'hidden'].includes(view);
  const timeline = !['hot', 'saved', 'hidden'].includes(view);
  $('#content').innerHTML =
    `${highlights}${view === 'feed' ? R.searchScope(params, result.total) : ''}<div class="${hasSidebar ? 'feed-frame' : 'full-frame'}"><section class="panel feed-panel">
    ${R.filters(view, params, overview, openFilter)}${['feed', 'news', 'papers', 'advisories'].includes(view) && (params.q || params.tag || params.source || params.track || params.channel) ? W.followSearch(query(), overview.workspace) : ''}<div id="list" class="${timeline ? 'timeline' : ''}"></div>
    <div class="paging"><span id="hits"></span><div id="pager"></div></div>
    </section>${hasSidebar ? R.week(overview, view) : ''}</div>`;
  libraryBody(result);
  if (view === 'hot') activateFlow();
  if (home) {
    activeOrbit = orbit($('#orbit'), R.skyTopics(overview), overview.nodes, skyPosition);
    const stopReplay = replay(overview);
    const endLandscape = mountScenery();
    stopped = () => {
      endLandscape();
      stopReplay();
      activeOrbit.dispose();
      activeOrbit = null;
    };
  }
}

async function displayPage({ reset = true, keepLimit = false, resume = null } = {}) {
  const seq = ++rendering;
  const nextStatus = request('/api/status');
  const directory = resume?.directory || (keepLimit ? directoryState() : null);
  const wanted = resume?.limit || (keepLimit ? received : 0);
  const limit = Math.max(20, Math.min(wanted, 80));
  const page =
    view === 'curate'
      ? nextStatus.then((s) =>
          s.can_curate
            ? Promise.all([
                import('./curation.js'),
                request('/api/curation?topic=' + encodeURIComponent(params.topic || '')),
              ])
            : null,
        )
      : atDirectory() || view === 'atlas'
        ? null
        : W.pages.includes(view)
          ? request(
              '/api/' +
                W.endpoints[view] +
                '?' +
                new URLSearchParams({
                  ...params,
                  ...(view === 'following' ? { limit: String(limit) } : {}),
                }),
            )
          : view === 'daily'
            ? request('/api/daily?' + new URLSearchParams(params))
            : ['sources', 'about'].includes(view)
              ? request('/api/status?full=1')
              : apiList(0, limit);
  const response = await Promise.all([
    loadOverview(),
    nextStatus,
    page,
    ['library', 'saved', 'atlas'].includes(view)
      ? request('/api/library?' + new URLSearchParams({ topic: params.topic || '' }))
      : null,
  ]);
  if (seq !== rendering) return;
  const result = response[2];
  if (wanted > 80 && !['daily', 'hot', 'compare'].includes(view) && result?.items) {
    while (result.items.length < Math.min(result.total, wanted)) {
      const extra = await apiList(result.items.length, Math.min(80, wanted - result.items.length));
      if (seq !== rendering) return;
      if (!extra.items.length) break;
      result.items.push(...extra.items);
    }
  }
  // The reader may have opened another sheet while a background refresh was
  // in flight. Its action handlers still belong to the current page instance.
  if (keepLimit && !reset && document.querySelector('dialog[open]')) {
    nextReload = true;
    return;
  }
  overview = response[0];
  status = response[1];
  if (response[3]) book = response[3];
  const mapPosition = view === 'atlas' && keepLimit ? activeMap?.snapshot?.() : null;
  const skyPosition = view === 'home' && keepLimit ? activeOrbit?.snapshot() : null;
  stopped();
  stopped = () => {};
  allRows.clear();
  overview.hot.forEach((r) => allRows.set(r.id, r));
  drawNav();
  document.title = R.views[view][1] + ' · AIInfraSafety';
  if (document.activeElement !== $('#query')) $('#query').value = params.q || '';
  if (view === 'curate') {
    if (!result) {
      $('#content').innerHTML = R.empty(
        '精选管理仅对站点所有者开放',
        '此功能需使用已绑定的 GitHub 站点所有者登录。',
        false,
      );
    } else {
      const [module, data] = result;
      const pick = params.pick;
      function identify(topic) {
        params = { topic };
        displayedKey = link('curate', params);
        history.replaceState({ page: displayedKey }, '', displayedKey);
      }
      identify(data.current.slug);
      stopped = module.mount($('#content'), data, {
        request,
        toast,
        pick,
        open(html) {
          if (!dialog.open) focusTarget = document.activeElement;
          openModal(html);
        },
        async refresh(topic, reset = false) {
          if (view !== 'curate') return;
          await dismiss();
          identify(topic);
          await displayPage({ reset, keepLimit: !reset });
        },
      });
    }
  } else if (view === 'atlas') {
    activeMap = createMap(
      $('#content'),
      book.paths,
      params,
      (slug) => {
        params = { topic: slug };
        displayedKey = link('atlas', params);
        const manage = $('.curation-link');
        if (manage) manage.href = link('curate', params);
        history.replaceState({ page: displayedKey }, '', displayedKey);
      },
      mapPosition,
    );
    stopped = () => {
      activeMap?.dispose();
      activeMap = null;
    };
  } else if (W.pages.includes(view)) {
    work.mount(result);
    if (view === 'following' && result.follows.length) libraryBody(result);
  } else if (view === 'daily') {
    result.items.forEach((r) => allRows.set(r.id, r));
    $('#content').innerHTML = R.report(result, params);
  } else if (view === 'about') {
    $('#content').innerHTML = R.about(result, overview);
  } else if (view === 'sources') {
    const selected = $('#source-kind')?.value || '';
    const term = $('#filter-sources')?.value || '';
    $('#content').innerHTML = R.sources(result, (id) =>
      W.followButton({ channel: id }, overview.workspace.follows, '关注'),
    );
    $('#source-kind').value = selected;
    $('#filter-sources').value = term;
    filterSources();
  } else mountList(result, skyPosition);
  if (status.can_curate && $('.reading-tabs')) {
    $('.reading-tabs').insertAdjacentHTML(
      'beforeend',
      `<a class="curation-link" href="${h(link('curate', { topic: params.topic }))}" ${view === 'curate' ? 'aria-current="page"' : ''}>${icon('note', 15)}精选管理</a>`,
    );
  }
  if (['home', 'hot', 'about', 'daily'].includes(view)) {
    const clean = stopped;
    const stopFlow = currents(view);
    stopped = () => {
      stopFlow();
      clean();
    };
  }
  if (view === 'library' || view === 'desk') {
    const stage = $('#content');
    const clean = stopped;
    const endArt = illustrations(stage);
    const endCards = diagrams(stage);
    stopped = () => {
      clean();
      endArt();
      endCards();
    };
  }
  work.paint();
  if (directory && $('#path-status')) {
    $('#path-status').value = directory.scope;
    $('#path-filter').value = directory.term;
    work.filterDirectory();
  }
  if (reset || resume) scrollReading(resume?.top || 0);
  sessionStorage.removeItem('infra-boot-retry');
  if (!keepLimit && !resume) effects.enterPage(view);
  lastTranslation = status.translation.count;
  nextReload = false;
}

async function updateOverview() {
  overview = await loadOverview();
  drawNav();
  if (view === 'home') {
    const panel = $('.hot-panel');
    if (panel && !$('.hero[data-replay]')) panel.outerHTML = R.hotList(overview.hot, overview);
  }
}
function updateRow(item) {
  const prior = allRows.get(item.id);
  const merged = { ...prior, ...item };
  allRows.set(item.id, merged);
  const node = $(`[data-row="${item.id}"]`);
  if (node && view === 'library') node.outerHTML = library.pick(merged, !!params.topic);
  else if (node)
    node.outerHTML = R.itemRow(merged, {
      view,
      hidden: view === 'hidden',
      compact: view === 'daily',
      rank: node.querySelector('.rank')?.textContent,
    });
  if (active?.id === item.id) {
    active = { ...active, ...item };
    const personal = $('#drawer .personal');
    if (personal && !personal.querySelector('.folder-form:not([hidden])'))
      personal.outerHTML = library.folderSelect(active, book.shelf.folders);
    const save = $('#drawer [data-save]');
    if (save) {
      const label = item.saved_at ? '已收藏' : '收藏';
      save.setAttribute('aria-pressed', !!item.saved_at);
      save.title = label;
      save.setAttribute('aria-label', label);
      save.innerHTML = icon('save') + label;
    }
    const read = $('#drawer [data-read]');
    if (read) {
      read.textContent = item.read_at ? '标为未读' : '标为已读';
      read.dataset.value = item.read_at ? '0' : '1';
    }
  }
}
async function editItem(id, payload) {
  const item = await request('/api/items/' + id, 'PATCH', payload);
  updateRow(item);
  if (
    'hidden' in payload ||
    W.pages.includes(view) ||
    view === 'curate' ||
    view === 'atlas' ||
    view === 'saved' ||
    view === 'library' ||
    params.unread ||
    (view === 'papers' && 'archived' in payload)
  )
    nextReload = true;
  if (!dialog.open && nextReload) await displayPage({ reset: false, keepLimit: true });
  else if ('note' in payload) {
    // The note has already been acknowledged even if refreshing counts fails.
    try {
      await updateOverview();
    } catch {
      nextReload = true;
    }
  } else await updateOverview();
  return item;
}
let noteTimer,
  saving = Promise.resolve();
function persistNote(msg = false) {
  clearTimeout(noteTimer);
  const form = $('#notes');
  if (!form) return saving;
  const id = form.dataset.id;
  const note = $('#note').value.trim();
  if (!msg && form.dataset.dirty !== '1') return saving;
  form.dataset.dirty = '0';
  const el = $('#note-status');
  el.textContent = '正在保存…';
  if (form.dataset.conflict) {
    form.dataset.dirty = '1';
    el.textContent = '保存暂停 · 请先处理版本冲突';
    $('#note-conflict').scrollIntoView({ block: 'center' });
    return Promise.reject(Object.assign(new Error('请先处理笔记冲突'), { code: 'note_conflict' }));
  }
  const payload = note ? { note, saved: true } : { note };
  form.dataset.pending = '1';
  saving = saving
    .catch((err) => {
      if (err.code === 'note_conflict' && form.dataset.conflict) throw err;
    })
    .then(() => editItem(id, { ...payload, revision: Number(form.dataset.revision) }))
    .then((row) => {
      form.dataset.revision = String(row.revision);
      if (form.dataset.dirty !== '1') el.textContent = '已保存至本机';
      if (msg) toast('笔记已保存');
    })
    .catch(async (err) => {
      form.dataset.dirty = '1';
      el.textContent = '保存失败，请重试';
      if (err.code === 'note_conflict') work.announceConflict(await request('/api/items/' + id));
      throw err;
    });
  const scheduled = saving;
  const settled = () => {
    if (saving === scheduled) {
      form.dataset.pending = '';
      saving = Promise.resolve();
    }
  };
  scheduled.then(settled, settled);
  return scheduled;
}
function openModal(html) {
  const replaced = dialog.open;
  dialog.classList.remove('focus-reading');
  if (dialog.contains($('#toast'))) document.body.append($('#toast'));
  dialog.innerHTML = html;
  if (dialog.querySelector('#notes')) {
    const heading = dialog.querySelector('#drawer-title');
    heading.tabIndex = -1;
    heading.autofocus = true;
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  effects.readingProgress(dialog);
  effects.showPanel(dialog, replaced);
  document.body.classList.add('has-dialog');
}
async function showItem(id) {
  const seq = ++itemSeq;
  if (active?.id) await persistNote();
  if (work.unsavedCard() && !confirm('放弃还没有保存的复习卡？')) {
    if (active) history.replaceState(null, '', link(view, { ...params, item: active.id }));
    return;
  }
  if (!dialog.open) focusTarget = document.activeElement;
  const [row, libraryState] = await Promise.all([request('/api/items/' + id), request('/api/shelf')]);
  if (seq !== itemSeq) return;
  active = row;
  book.shelf = libraryState;
  openModal(
    R.detail(
      row,
      W.detailTools(row, book.shelf.labels) +
        library.folderSelect(row, book.shelf.folders) +
        library.pathDetail(row) +
        (status?.can_curate && row.kind === 'paper'
          ? `<a class="border-btn owner-edit" href="${h(link('curate', { topic: row.topic || params.topic, pick: row.id }))}">${icon(row.topic ? 'note' : 'plus', 15)}${row.topic ? '编辑精选论文' : '加入精选路线'}${icon('next', 15)}</a>`
          : ''),
    ),
  );
  work.afterDetail(row);
  await editItem(id, row.kind === 'paper' || row.read_at ? { opened: true } : { opened: true, read: true });
}
async function dismiss() {
  ++itemSeq;
  if (!dialog.open) return;
  await persistNote();
  if (work.unsavedCard() && !confirm('放弃还没有保存的复习卡？')) throw new Error('已保留当前卡片，请先保存');
  const seq = itemSeq;
  await effects.hidePanel(dialog);
  if (seq !== itemSeq || !dialog.open) return;
  if ($('#notes')?.dataset.dirty === '1') await persistNote();
  if (dialog.contains($('#toast'))) document.body.append($('#toast'));
  active = null;
  work.resetTransfers();
  dialog.close();
  dialog.replaceChildren();
  document.body.classList.remove('has-dialog');
  if (focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
  focusTarget = null;
}
async function close() {
  const wasActive = !!active;
  await dismiss();
  if (wasActive && history.state?.parent === displayedKey) {
    history.back();
    return;
  }
  if (wasActive) history.replaceState({ page: displayedKey }, '', link(view, params));
  if (nextReload) await displayPage({ reset: false, keepLimit: true });
}
function menu(open) {
  document.body.classList.toggle('menu-open', open);
  $('#shade').hidden = !open;
  $('[data-do="menu"]').setAttribute('aria-expanded', open);
  if (open) $('#side .brand').focus();
}
function directoryState() {
  return $('#path-status') ? { scope: $('#path-status').value, term: $('#path-filter').value } : null;
}
async function route() {
  const { v, args, id, key } = locationState();
  menu(false);
  const changed = key !== displayedKey;
  const resume = changed && history.state?.page === key ? positions.get(key) : null;
  if (changed && displayedKey) {
    positions.delete(displayedKey);
    positions.set(displayedKey, {
      top: readingTop(),
      limit: $('#list') ? received : 0,
      directory: directoryState(),
    });
    if (positions.size > 32) positions.delete(positions.keys().next().value);
  }
  if (changed || !id) await dismiss();
  if (!id) history.replaceState({ page: key }, '', location.href);
  else if (!changed) history.replaceState({ parent: key }, '', location.href);
  const reset =
    view !== v ||
    params.q !== args.q ||
    params.topic !== args.topic ||
    params.catalog !== args.catalog ||
    params.track !== args.track ||
    params.label !== args.label ||
    params.mode !== args.mode ||
    params.plan !== args.plan ||
    params.program !== args.program ||
    params.follow !== args.follow ||
    params.offset !== args.offset ||
    params.folder !== args.folder ||
    params.shelf !== args.shelf;
  if (view !== v) openFilter = false;
  view = v;
  params = args;
  if (changed || !overview || (!id && nextReload)) {
    displayedKey = key;
    await displayPage({ reset, keepLimit: !changed, resume });
  }
  if (id && locationState().id === id) await showItem(id);
}
async function copy(text, success = '链接已复制') {
  try {
    await navigator.clipboard.writeText(text);
    toast(success);
  } catch {
    const input = document.createElement('textarea');
    (dialog.open ? dialog : document.body).append(input);
    input.value = text;
    input.select();
    const ok = document.execCommand('copy');
    input.remove();
    toast(ok ? success : '请选中内容手动复制');
  }
}
function applyTheme(pref, button) {
  switchTheme(() => {
    window.setAppearance(pref);
    drawNav();
  }, button);
}
async function checkStatus(force = false) {
  clearTimeout(timer);
  try {
    if (!document.hidden || force) {
      const prev = status;
      status = await request('/api/status');
      syncIndicator();
      const dueAt = overview?.workspace?.next;
      const changed =
        prev &&
        ((dueAt && Date.now() >= dueAt * 1000) ||
          status.day !== prev.day ||
          status.reader_revision !== prev.reader_revision ||
          status.last_run.id !== prev.last_run.id ||
          (prev.running && !status.running));
      const translated = status.translation.count !== lastTranslation;
      if (
        !dialog.open &&
        !document.querySelector('dialog[open]') &&
        !$('.hero[data-replay]') &&
        !document.activeElement?.matches('input,textarea,select') &&
        !$('#list.select-mode') &&
        !$('#review-one .answer-face:not([hidden])') &&
        !$('#path-filter')?.value &&
        !$('#curator [data-paper-check]:checked, #curator.is-dragging') &&
        !loadingMore &&
        !openFilter &&
        ((view === 'atlas'
          ? prev && status.reader_revision !== prev.reader_revision
          : changed || (translated && readingTop() < 500)) ||
          nextReload)
      ) {
        await displayPage({ reset: false, keepLimit: true });
      } else if (changed) nextReload = true;
      if (prev?.running && !status.running) {
        toast(
          `同步完成，新增 ${num(status.last_run.added)} 条${status.last_run.failed ? '，部分信源将重试' : ''}`,
        );
      }
    }
  } catch {
    $('#updated').innerHTML = '<i class="indicator bad"></i>本机服务暂不可用';
    $('#refresh').disabled = false;
  } finally {
    timer = setTimeout(checkStatus, status?.running ? 3000 : 60000);
  }
}

async function click(e) {
  const el = e.target.closest('button,a');
  if (!el) {
    if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left) await close();
    return;
  }
  const d = el.dataset;
  if ((d.open || d.annotate) && el.closest('#list.select-mode')) {
    el.closest('[data-row]')?.querySelector('.batch-box')?.click();
    return;
  }
  if (work.takes(el)) {
    e.preventDefault();
    if (el.closest('#nav')) menu(false);
    return work.click(el);
  }
  if (d.section) {
    document.getElementById(d.section)?.scrollIntoView({ block: 'start' });
    return;
  }
  if (d.place && active) {
    const id = active.id;
    await persistNote();
    const folders = new Set(active.folders);
    if (folders.has(d.place)) folders.delete(d.place);
    else folders.add(d.place);
    await editItem(id, { folders: [...folders] });
    effects.feedback($(`[data-place="${d.place}"]`));
    toast('收藏夹已更新');
    return;
  }
  if (d.state) {
    const on = el.getAttribute('aria-pressed') !== 'true';
    if (active) await persistNote();
    el.disabled = true;
    try {
      await editItem(d.id, { [d.state]: on });
      toast(
        d.state === 'archived'
          ? on
            ? '已读完并归档'
            : '已取消归档，保留已读状态'
          : on
            ? '已加入稍后读'
            : '已移出稍后读',
      );
    } finally {
      el.disabled = false;
    }
    return;
  }
  if (el.closest('#nav,#bottom')) menu(false);
  if (d.undoBatch) {
    el.disabled = true;
    const result = await request('/api/bulk', 'POST', { action: 'undo', undo: d.undoBatch });
    if (result.expired) {
      toast('这批操作已经失效');
      return;
    }
    if (dialog.open) nextReload = true;
    else await displayPage({ reset: false, keepLimit: true });
    toast(
      `已撤销 ${result.restored} 条${result.skipped ? '，另有 ' + result.skipped + ' 条已变更，保留最新状态' : ''}`,
    );
    return;
  }
  if (d.revoke) {
    if (!confirm(d.revoke === 'others' ? '让其他所有设备退出登录？' : '让这台设备退出登录？')) return;
    await request('/api/account/revoke', 'POST', { id: d.revoke });
    openModal(R.devices(await request('/api/account/devices'), status.account));
    toast('设备已退出登录');
    return;
  }
  if (el.matches('a.out')) {
    const id = el.closest('[data-row]')?.dataset.row;
    if (id && !allRows.get(id)?.read_at)
      await editItem(id, allRows.get(id)?.kind === 'paper' ? { opened: true } : { opened: true, read: true });
    return;
  }
  if (d.open) {
    const hash = link(view, { ...params, item: d.open });
    if (dialog.open) {
      history.replaceState(history.state, '', hash);
      await showItem(d.open);
    } else location.hash = hash;
    return;
  }
  if (d.save) {
    el.disabled = true;
    try {
      const r = await editItem(d.save, { saved: el.getAttribute('aria-pressed') !== 'true' });
      if (r.saved_at) effects.feedback($(dialog.open ? '#drawer [data-save]' : `[data-save="${d.save}"]`));
      toast(r.saved_at ? '已加入收藏' : '已取消收藏');
    } finally {
      el.disabled = false;
    }
    return;
  }
  if (d.read) {
    const checked = d.value === '1';
    await editItem(d.read, { read: checked });
    toast(checked ? '已标为已读' : '已标为未读');
    return;
  }
  if (d.hide || d.restore) {
    const id = d.hide || d.restore;
    if (active) await persistNote();
    await editItem(id, { hidden: !!d.hide });
    if (dialog.open) await close();
    toast(d.hide ? '已隐藏这条内容' : '已恢复', d.hide ? id : '');
    return;
  }
  if (d.choose) {
    setFilter(d.choose, d.value);
    return;
  }
  if (d.jump) {
    document.getElementById('edition-' + d.jump)?.scrollIntoView({ block: 'start' });
    return;
  }
  if (d.copy) {
    await copy(d.copy);
    return;
  }
  switch (d.do) {
    case 'new-folder':
      if (active) {
        const form = $('#drawer .folder-form');
        form.hidden = !form.hidden;
        if (!form.hidden) form.querySelector('input').focus();
      } else {
        focusTarget = el;
        openModal(library.folderForm());
      }
      break;
    case 'rename-folder':
      focusTarget = el;
      openModal(library.folderForm(book.shelf.folders.find((f) => f.id === params.folder)));
      break;
    case 'delete-folder':
      if (confirm('删除这个收藏夹？已收藏的资料和笔记都会保留。')) {
        await request('/api/folders/' + params.folder, 'DELETE', {});
        location.hash = '#saved';
        toast('收藏夹已删除，资料仍保留');
      }
      break;
    case 'select-close':
      $('[data-do=select]').click();
      break;
    case 'select': {
      if (!total) {
        toast('当前列表中没有资料');
        break;
      }
      if (!$('.bulk-tools')) {
        const list = $('#list');
        el.disabled = true;
        let folders;
        try {
          folders = view === 'library' ? book.shelf : await request('/api/shelf');
        } finally {
          el.disabled = false;
        }
        if (!list.isConnected) break;
        list.insertAdjacentHTML('beforebegin', library.bulkTools(folders, null, true));
        $('#bulk-action').value = 'saved';
      }
      const bar = $('.bulk-tools');
      bar.hidden = !bar.hidden;
      $('#list').classList.toggle('select-mode', !bar.hidden);
      if (!el.classList.contains('plain')) el.textContent = bar.hidden ? '批量整理' : '取消选择';
      el.setAttribute('aria-expanded', String(!bar.hidden));
      if (bar.hidden) {
        $$('.batch-box').forEach((c) => {
          c.checked = false;
        });
        recount();
      }
      break;
    }
    case 'apply-bulk': {
      const ids = $$('.batch-box:checked').map((x) => x.value);
      if (!ids.length) {
        toast('请先勾选资料');
        break;
      }
      const [action, folder] = $('#bulk-action').value.split(':');
      if (action === 'archived' && !confirm(`把选中的 ${ids.length} 条标为已读并归档？`)) break;
      const label = $('#bulk-label').value.trim();
      if (['label', 'new-folder'].includes(action) && !label) {
        toast(action === 'label' ? '请先输入标签' : '请先输入收藏夹名称');
        break;
      }
      if (ids.length > 200) {
        toast('一次最多整理 200 条，请减少选择');
        break;
      }
      if (action === 'citations') {
        const papers = ids.filter((id) => allRows.get(id)?.kind === 'paper');
        if (!papers.length) {
          toast('选中项里没有可导出的论文');
          break;
        }
        const a = document.createElement('a');
        a.href = '/api/citations.bib?' + new URLSearchParams({ ids: papers.join(','), scope: 'papers' });
        a.download = '';
        a.click();
        toast(`正在导出 ${papers.length} 篇论文`);
        break;
      }
      el.disabled = true;
      let batch;
      try {
        batch = await request('/api/bulk', 'POST', { ids, action, folder, label });
      } finally {
        el.disabled = false;
      }
      await displayPage({ reset: false, keepLimit: true });
      toast('已整理 ' + ids.length + ' 条资料', '', batch.undo);
      break;
    }
    case 'queue-route': {
      const list = await request(
        '/api/items?' +
          new URLSearchParams({ topic: params.topic, catalog: 'curated', shelf: 'unread', limit: '80' }),
      );
      const ids = list.items.filter((r) => !r.queued_at).map((r) => r.id);
      if (!ids.length) {
        toast('没有需要新加入的未读条目');
        break;
      }
      const batch = await request('/api/bulk', 'POST', { ids, action: 'queued' });
      await displayPage({ reset: false });
      toast('已加入稍后读 · ' + ids.length + ' 篇', '', batch.undo);
      break;
    }
    case 'devices':
      focusTarget = el;
      openModal(R.devices(await request('/api/account/devices'), status.account));
      break;
    case 'logout':
      await request('/api/account/logout', 'POST', {});
      location.replace('/auth/login');
      break;
    case 'skip':
      $('#main').focus();
      break;
    case 'ack':
      checkpoint = overview.counts.last_seen;
      $('#arrivals').innerHTML = '';
      break;
    case 'search-open':
      document.body.classList.add('searching');
      $('#query').focus();
      break;
    case 'search-close':
      document.body.classList.remove('searching');
      break;
    case 'menu':
      menu(true);
      break;
    case 'close-menu':
      menu(false);
      break;
    case 'close':
      await close();
      break;
    case 'theme':
      applyTheme(d.mode, el);
      break;
    case 'motion': {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        toast('已遵循系统的减少动态效果设置');
        break;
      }
      const was = localStorage.getItem('infra-motion') || 'auto';
      if (was !== 'still') localStorage.setItem('infra-motion-last', was);
      window.setMotion(was === 'still' ? localStorage.getItem('infra-motion-last') || 'auto' : 'still');
      toast(reduced() ? '已关闭自动动效，仍可手动操作' : '已开启动效');
      break;
    }
    case 'theme-next':
      applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light', el);
      break;
    case 'rss':
      focusTarget = el;
      openModal(R.subscriptions(query()));
      break;
    case 'sources':
      location.hash = '#sources';
      break;
    case 'copy-current':
      await copy(location.href);
      break;
    case 'filter':
      openFilter = !openFilter;
      $('.filter-options').hidden = !openFilter;
      if (openFilter)
        tween(
          $('.filter-options'),
          [
            { opacity: 0.2, transform: 'translateY(-6px)' },
            { opacity: 1, transform: 'none' },
          ],
          230,
        );
      el.setAttribute('aria-expanded', openFilter);
      break;
    case 'more': {
      const seq = rendering;
      loadingMore = true;
      el.disabled = true;
      try {
        const result = await apiList(received);
        if (seq === rendering) libraryBody(result, true);
      } finally {
        loadingMore = false;
        el.disabled = false;
      }
      break;
    }
    case 'sync': {
      el.disabled = true;
      try {
        const res = await request('/api/sync', 'POST', {});
        toast(
          { queued: '正在检查信源…', recent: '近期已检查过，稍后会自动同步', running: '正在同步…' }[
            res.state
          ],
        );
        await checkStatus(true);
      } finally {
        el.disabled = !!status?.running;
      }
      break;
    }
  }
}

function routeFailure(err) {
  failed(err);
  if (!overview)
    $('#content').innerHTML = `<div class="blank-state panel"><h2>暂时无法读取本机资料</h2>
        <p>请确认阅读站和网络连接正常，然后重试。</p><a class="primary" href="/" data-retry>重新加载</a></div>`;
  if (locationState().id) history.replaceState(null, '', link(view, params));
}
function filterSources() {
  const term = $('#filter-sources').value.trim().toLowerCase(),
    type = $('#source-kind').value;
  let visible = 0;
  for (const row of $$('.source-table tbody tr')) {
    const anchor = row.querySelector('a');
    const match =
      !type ||
      (type === 'watched'
        ? !!row.querySelector('[data-unfollow]')
        : type === 'error'
          ? row.dataset.failed === 'true'
          : row.dataset.category === type);
    row.hidden = !match || !(anchor.textContent + ' ' + anchor.href).toLowerCase().includes(term);
    if (!row.hidden) visible++;
  }
  $('#source-tally').textContent = visible + ' 个信源';
}
$$('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
document.addEventListener('click', (e) => click(e).catch(failed));
dialog.addEventListener('scroll', () => effects.readingProgress(dialog), { passive: true });
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  close().catch(failed);
});
async function saveFolder(form) {
  const name = form.elements.name.value.trim();
  if (!name) return;
  const fid = form.dataset.fid;
  const result = await request('/api/folders' + (fid ? '/' + fid : ''), fid ? 'PATCH' : 'POST', { name });
  book.shelf = result;
  if (active) {
    form.hidden = true;
    const key = active.id;
    await persistNote();
    await editItem(key, { folders: [...active.folders, result.id] });
    toast('已加入 ' + name);
  } else {
    await dismiss();
    if (fid) await displayPage({ reset: false });
    else location.hash = link('saved', { folder: result.id });
    toast(fid ? '收藏夹已改名' : '已创建收藏夹');
  }
}
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.matches(work.formSelector)) {
    work.submit(e.target).catch(failed);
    return;
  }
  if (e.target.id === 'library-query') {
    const q = e.target.elements.q.value.trim();
    if (view === 'library')
      location.hash = link(view, { ...(atDirectory() ? {} : params), catalog: 'curated', q });
    else location.hash = link(view, { ...params, q });
    return;
  }
  if (e.target.matches('.folder-form')) {
    saveFolder(e.target).catch(() => toast('请检查收藏夹名称是否已经存在'));
    return;
  }
  if (e.target.id === 'search') {
    const q = $('#query').value.trim();
    $('#query').blur();
    document.body.classList.remove('searching');
    location.hash = link('feed', { q });
  } else if (e.target.id === 'notes') persistNote(true).catch(failed);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'filter-sources') filterSources();
  if (e.target.id === 'note') {
    if ($('#notes').dataset.conflict) return;
    $('#note-status').textContent = '编辑中…';
    $('#notes').dataset.dirty = '1';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => persistNote().catch(failed), 1100);
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'source-kind') filterSources();
  if (e.target.id === 'choose-all')
    $$('.batch-box').forEach((c) => {
      c.checked = e.target.checked;
    });
  if (e.target.matches('#choose-all,.batch-box')) recount();
  if (e.target.matches('select[name]') && !e.target.closest('.work-form'))
    setFilter(e.target.name, e.target.value);
});
function recount() {
  const n = $$('.batch-box:checked').length;
  $('#selection-size').textContent = n + ' 项';
  $('#choose-all').checked = n === $$('.batch-box').length;
  $('#choose-all').indeterminate = n > 0 && !$('#choose-all').checked;
}
document.addEventListener('keydown', (e) => {
  if (
    dialog.open ||
    document.querySelector('dialog[open]') ||
    document.body.classList.contains('big-map') ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey
  )
    return;
  if (e.key === 'Escape') {
    menu(false);
    $('#query').blur();
    document.body.classList.remove('searching');
  } else if (e.key === '/' && !e.target.closest('input,textarea,select')) {
    e.preventDefault();
    document.body.classList.add('searching');
    $('#query').focus();
    $('#query').select();
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) checkStatus(true);
});
window.addEventListener('storage', (event) => {
  if (event.key === 'infra-refresh' && !document.hidden) {
    clearTimeout(timer);
    timer = setTimeout(() => checkStatus(true), 180);
  }
});
window.addEventListener('hashchange', () => route().catch(routeFailure));
window.addEventListener('beforeunload', (e) => {
  if (
    work.unsavedCard() ||
    $('#notes')?.dataset.pending ||
    $('#notes')?.dataset.conflict ||
    $('#notes')?.dataset.dirty === '1'
  ) {
    e.preventDefault();
    e.returnValue = true;
  }
});
window.addEventListener('pagehide', () => {
  if ($('#notes')?.dataset.dirty === '1' && !$('#notes').dataset.conflict) {
    const note = $('#note').value.trim();
    fetch('/api/items/' + $('#notes').dataset.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Reader': 'local' },
      body: JSON.stringify({
        note,
        ...(note ? { saved: true } : {}),
        revision: Number($('#notes').dataset.revision),
      }),
      keepalive: true,
    }).catch(() => {});
  }
});
setupWindow();
setupSearch({ state, request, fail: failed, open: openModal, save: () => persistNote(true) });
await route().catch(routeFailure);
timer = setTimeout(checkStatus, status?.running ? 2500 : 30000);
