import * as R from './render.js';
import { icon } from './icons.js';
import { orbit } from './orbit.js';
import { river, paperTrend } from './charts.js';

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
]);
let checkpoint = Number(localStorage.getItem('infra-checkpoint')) || 0;
const loadOverview = () => request('/api/overview?since=' + checkpoint);

async function request(path, method = 'GET', data) {
  const opts = { method, cache: 'no-store' };
  if (data !== undefined) {
    opts.headers = { 'Content-Type': 'application/json', 'X-Reader': 'local' };
    opts.body = JSON.stringify(data);
  }
  const res = await fetch(path, opts);
  if (res.status === 401) {
    location.replace('/auth/login');
    throw new Error('请使用 GitHub 登录');
  }
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || '读取失败，请稍后重试');
  return res.json();
}
function toast(text, undo = '') {
  const box = $('#toast');
  if (dialog.open) dialog.append(box);
  else document.body.append(box);
  box.innerHTML = h(text) + (undo ? ` <button data-restore="${undo}">撤销</button>` : '');
  box.hidden = false;
  clearTimeout(notices);
  notices = setTimeout(
    () => {
      box.hidden = true;
    },
    undo ? 5200 : 2600,
  );
}
function failed(error) {
  console.error(error);
  toast(error.message || '连接失败，请检查本地服务');
}
function locationState() {
  const [name = '', query = ''] = location.hash.slice(1).split('?');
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
  return { v, args, id, key: link(v, args) };
}
function query() {
  const filter = { ...params };
  if (view === 'home' && !filter.kind && !filter.sort) filter.sort = 'mixed';
  if (R.fixedKinds[view]) filter.kind = R.fixedKinds[view];
  if (view === 'saved') {
    filter.saved = '1';
    filter.sort = filter.sort || 'saved';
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
  const [nav, bottom, mobile] = R.navigation(view, params, overview, status);
  $('#nav').innerHTML = nav;
  $('#bottom').innerHTML = bottom;
  $('#dock').innerHTML = mobile;
  document.body.dataset.page = view;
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
}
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
async function apiList(offset = 0) {
  const q = new URLSearchParams({ ...query(), limit: '20', offset: String(offset) });
  return request((view === 'hot' ? '/api/hot?' : '/api/items?') + q);
}
function libraryBody(result, append = false) {
  total = result.total;
  received = (append ? received : 0) + result.items.length;
  result.items.forEach((row) => allRows.set(row.id, row));
  const html = result.items
    .map((row, i) => R.itemRow(row, { view, rank: view === 'hot' ? i + 1 : 0, hidden: view === 'hidden' }))
    .join('');
  const container = $('#list');
  if (!append) container.innerHTML = '';
  container.insertAdjacentHTML('beforeend', html);
  $('#hits').textContent = `${num(received)} / ${num(total)} 条`;
  if (!total) {
    if (view === 'saved' && !Object.keys(params).length)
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
function mountList(result) {
  const home = view === 'home';
  const highlights = home
    ? `<div class="hero">${R.hotList(overview.hot, overview)}${R.sky(overview)}</div>${river(overview)}`
    : view === 'papers'
      ? paperTrend(overview)
      : '';
  const hasSidebar = !['saved', 'hidden'].includes(view);
  const timeline = !['hot', 'saved', 'hidden'].includes(view);
  $('#content').innerHTML =
    `${highlights}<div class="${hasSidebar ? 'feed-frame' : 'full-frame'}"><section class="panel feed-panel">
    ${R.filters(view, params, overview, openFilter)}<div id="list" class="${timeline ? 'timeline' : ''}"></div>
    <div class="paging"><span id="hits"></span><div id="pager"></div></div>
    </section>${hasSidebar ? R.week(overview, view) : ''}</div>`;
  libraryBody(result);
  if (home) stopped = orbit($('#orbit'), R.skyTopics(overview), overview.nodes.slice(0, 500));
}

async function displayPage({ reset = true, keepLimit = false } = {}) {
  const seq = ++rendering;
  const page =
    view === 'daily'
      ? request('/api/daily?' + new URLSearchParams(params))
      : ['sources', 'about'].includes(view)
        ? request('/api/status?full=1')
        : keepLimit && received > 20 && view !== 'hot'
          ? request(
              '/api/items?' + new URLSearchParams({ ...query(), limit: String(Math.min(received, 80)) }),
            )
          : apiList();
  const response = await Promise.all([loadOverview(), request('/api/status'), page]);
  if (seq !== rendering) return;
  overview = response[0];
  status = response[1];
  const result = response[2];
  stopped();
  stopped = () => {};
  allRows.clear();
  overview.hot.forEach((r) => allRows.set(r.id, r));
  drawNav();
  document.title = R.views[view][1] + ' · AIInfraSafety';
  if (document.activeElement !== $('#query')) $('#query').value = params.q || '';
  if (view === 'daily') {
    result.items.forEach((r) => allRows.set(r.id, r));
    $('#content').innerHTML = R.report(result, params);
  } else if (view === 'about') {
    $('#content').innerHTML = R.about(result, overview);
  } else if (view === 'sources') {
    $('#content').innerHTML = R.sources(result);
  } else mountList(result);
  if (reset) window.scrollTo({ top: 0, behavior: 'instant' });
  lastTranslation = status.translation.count;
  nextReload = false;
}

async function updateOverview() {
  overview = await loadOverview();
  drawNav();
  if (view === 'home') {
    const panel = $('.hot-panel');
    if (panel) panel.outerHTML = R.hotList(overview.hot, overview);
  }
}
function updateRow(item) {
  const prior = allRows.get(item.id);
  const merged = { ...prior, ...item };
  allRows.set(item.id, merged);
  const node = $(`[data-row="${item.id}"]`);
  if (node)
    node.outerHTML = R.itemRow(merged, {
      view,
      hidden: view === 'hidden',
      compact: view === 'daily',
      rank: node.querySelector('.rank')?.textContent,
    });
  if (active?.id === item.id) {
    active = { ...active, ...item };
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
  if ('hidden' in payload || view === 'saved' || params.unread) nextReload = true;
  if (!dialog.open && nextReload) await displayPage({ reset: false, keepLimit: true });
  else await updateOverview();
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
  if (!msg && active?.note === note && form.dataset.dirty !== '1') return saving;
  form.dataset.dirty = '0';
  const el = $('#note-status');
  el.textContent = '正在保存…';
  const payload = note ? { note, saved: true } : { note };
  saving = saving
    .catch(() => {})
    .then(() => editItem(id, payload))
    .then(() => {
      el.textContent = '已保存至本机';
      if (msg) toast('笔记已保存');
    })
    .catch((err) => {
      form.dataset.dirty = '1';
      el.textContent = '保存失败，请重试';
      throw err;
    });
  return saving;
}
function openModal(html) {
  if (dialog.contains($('#toast'))) document.body.append($('#toast'));
  dialog.innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  document.body.classList.add('has-dialog');
}
async function showItem(id) {
  const seq = ++itemSeq;
  if (active?.id) await persistNote();
  if (!dialog.open) focusTarget = document.activeElement;
  const row = await request('/api/items/' + id);
  if (seq !== itemSeq) return;
  active = row;
  openModal(R.detail(row));
  if (!row.read_at) await editItem(id, { read: true });
}
async function dismiss() {
  ++itemSeq;
  if (!dialog.open) return;
  await persistNote();
  if (dialog.contains($('#toast'))) document.body.append($('#toast'));
  active = null;
  dialog.close();
  document.body.classList.remove('has-dialog');
  if (focusTarget?.isConnected) focusTarget.focus({ preventScroll: true });
  focusTarget = null;
}
async function close() {
  if (active) {
    history.replaceState(null, '', link(view, params));
  }
  await dismiss();
  if (nextReload) await displayPage({ reset: false, keepLimit: true });
}
function menu(open) {
  document.body.classList.toggle('menu-open', open);
  $('#shade').hidden = !open;
  $('[data-do="menu"]').setAttribute('aria-expanded', open);
  if (open) $('#side .brand').focus();
}
async function route() {
  const { v, args, id, key } = locationState();
  menu(false);
  const changed = key !== displayedKey;
  if (changed || !id) await dismiss();
  const reset = view !== v || params.q !== args.q;
  if (view !== v) openFilter = false;
  view = v;
  params = args;
  if (changed || !overview || (!id && nextReload)) {
    displayedKey = key;
    await displayPage({ reset, keepLimit: !changed });
  }
  if (id && locationState().id === id) await showItem(id);
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('链接已复制');
  } catch {
    const input = document.createElement('textarea');
    (dialog.open ? dialog : document.body).append(input);
    input.value = text;
    input.select();
    const ok = document.execCommand('copy');
    input.remove();
    toast(ok ? '链接已复制' : '请选中链接手动复制');
  }
}
function applyTheme(pref) {
  window.setAppearance(pref);
  drawNav();
}
async function checkStatus(force = false) {
  clearTimeout(timer);
  try {
    if (!document.hidden || force) {
      const prev = status;
      status = await request('/api/status');
      syncIndicator();
      const changed =
        prev &&
        (status.day !== prev.day ||
          status.last_run.id !== prev.last_run.id ||
          (prev.running && !status.running));
      const translated = status.translation.count !== lastTranslation;
      if (
        !dialog.open &&
        document.activeElement !== $('#query') &&
        !loadingMore &&
        !openFilter &&
        (changed || (translated && scrollY < 500) || nextReload)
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
  if (el.closest('#nav,#bottom')) menu(false);
  if (d.revoke) {
    if (!confirm(d.revoke === 'others' ? '让其他所有设备退出登录？' : '让这台设备退出登录？')) return;
    await request('/api/account/revoke', 'POST', { id: d.revoke });
    openModal(R.devices(await request('/api/account/devices'), status.account));
    toast('设备已退出登录');
    return;
  }
  if (el.matches('a.out')) {
    const id = el.closest('[data-row]')?.dataset.row;
    if (id && !allRows.get(id)?.read_at) await editItem(id, { read: true });
    return;
  }
  if (d.open) {
    const hash = link(view, { ...params, item: d.open });
    if (dialog.open) {
      history.replaceState(null, '', hash);
      await showItem(d.open);
    } else location.hash = hash;
    return;
  }
  if (d.save) {
    el.disabled = true;
    try {
      const r = await editItem(d.save, { saved: el.getAttribute('aria-pressed') !== 'true' });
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
      applyTheme(d.mode);
      break;
    case 'theme-next':
      applyTheme(document.documentElement.dataset.theme === 'light' ? 'dark' : 'light');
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
    $('#content').innerHTML = R.empty('暂时无法读取本地资料', '请检查服务状态后刷新页面。', false);
  if (locationState().id) history.replaceState(null, '', link(view, params));
}
$$('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));
document.addEventListener('click', (e) => click(e).catch(failed));
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  close().catch(failed);
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.target.id === 'search') {
    const q = $('#query').value.trim();
    $('#query').blur();
    document.body.classList.remove('searching');
    location.hash = link('feed', { q });
  } else if (e.target.id === 'notes') persistNote(true).catch(failed);
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'note') {
    $('#note-status').textContent = '编辑中…';
    $('#notes').dataset.dirty = '1';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => persistNote().catch(failed), 1100);
  }
});
document.addEventListener('change', (e) => {
  if (e.target.matches('select[name]')) setFilter(e.target.name, e.target.value);
});
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.ctrlKey || e.altKey || e.metaKey) return;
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
window.addEventListener('hashchange', () => route().catch(routeFailure));
window.addEventListener('pagehide', () => {
  if ($('#notes')?.dataset.dirty === '1') {
    const note = $('#note').value.trim();
    fetch('/api/items/' + $('#notes').dataset.id, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'X-Reader': 'local' },
      body: JSON.stringify(note ? { note, saved: true } : { note }),
      keepalive: true,
    }).catch(() => {});
  }
});
await route().catch(routeFailure);
timer = setTimeout(checkStatus, status?.running ? 2500 : 30000);
