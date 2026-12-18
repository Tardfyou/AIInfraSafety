// Loaded only for the authenticated owner's catalog workspace.
import * as view from './curate-view.js';
import { h, link } from './render.js';
import { icon } from './icons.js';
import { bibEntries, risEntries } from './imports.js';
import { diagrams } from './diagrams.js';
import { tween, reduced } from './motion.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const splitAuthors = (v) =>
  String(v || '')
    .split(/\r?\n|[;；]|\s+·\s+|\s+and\s+/i)
    .map((s) => s.trim())
    .filter(Boolean);
const draftKey = 'infra-editor-drafts';
const getDrafts = () => {
  try {
    const obj = JSON.parse(sessionStorage.getItem(draftKey) || '[]');
    return Array.isArray(obj) ? obj.filter((d) => d && typeof d === 'object' && d.data) : [];
  } catch {
    return [];
  }
};
function stash(drafts) {
  try {
    sessionStorage.setItem(draftKey, JSON.stringify(drafts));
    return true;
  } catch {
    return false;
  }
}
function values(form) {
  const result = Object.fromEntries(new FormData(form));
  if (form.id === 'route-editor') {
    result.next_topics = $$('[data-neighbor]').map((n) => n.dataset.neighbor);
  }
  return result;
}
function record(form, routes) {
  const id = form.dataset.editId || undefined;
  const data = values(form);
  if (form.id === 'route-editor') {
    data.track = routes.find((r) => r.group === data.group)?.track;
    data.terms = data.terms
      .split(/[,，;；\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    return { action: 'route', topic: id, route: data };
  }
  const { topic, stage, position, ...paper } = data;
  paper.authors = splitAuthors(paper.authors);
  paper.publication_authors = splitAuthors(paper.publication_authors);
  paper.year = Number(paper.year);
  return { action: 'paper', id, topic, stage: Number(stage), position: Number(position), paper };
}

export function mount(root, data, { request, open, refresh, toast, pick }) {
  const { current: guide, routes, version } = data;
  const topic = guide.slug;
  const papers = guide.papers;
  const find = (id) => papers.find((p) => p.id === id);
  const cancel = new AbortController();
  const on = (node, event, fn) => node.addEventListener(event, fn, { signal: cancel.signal });
  const dialog = $('#drawer');
  let requestNo = 0,
    searchTimer,
    scope = 'any',
    results = [],
    pending = null,
    busy = false,
    dragging = null,
    drop = null;
  root.innerHTML = view.page(data);
  const stopArt = diagrams(root);
  const body = $('#curator');
  const checked = () => $$('[data-paper-check]:checked').map((el) => el.value);
  const order = () => papers.map((p) => p.id);
  const active = () => !cancel.signal.aborted;

  function alertUser(error) {
    if (!active()) return;
    const box = $('#drawer .editor-error');
    if (!box || !dialog.open) {
      toast(error.message);
      return;
    }
    box.hidden = false;
    box.textContent = error.message;
    if (error.code === 'edition_conflict')
      box.insertAdjacentHTML(
        'beforeend',
        '<button type="button" data-editor="latest" class="border-btn">载入最新目录</button>',
      );
    if (error.duplicate) {
      const { topic, id, removed } = error.duplicate;
      box.insertAdjacentHTML(
        'beforeend',
        removed
          ? '<button type="button" class="border-btn" data-editor="trash">打开回收站</button>'
          : `<a class="border-btn" href="${h(link('curate', { topic, pick: id }))}">定位到已收录论文</a>`,
      );
    }
    box.scrollIntoView({ block: 'nearest' });
  }
  function announceDrafts() {
    const box = $('#curate-drafts');
    const items = getDrafts().filter((d) => d.topic === topic);
    box.hidden = !items.length;
    box.innerHTML = items
      .map(
        (
          d,
          i,
        ) => `<div>${icon('note', 15)}<span>本页草稿　${h(d.data.name || d.data.title || (d.type === 'paper' ? '新论文' : '新路线'))}${d.version === version ? '' : ' · 目录已更新'}</span>
      <button class="link-btn" data-draft="${i}" data-editor="resume">继续编辑</button>
      <button class="link-btn" data-draft="${i}" data-editor="discard">丢弃</button></div>`,
      )
      .join('');
  }
  function saveDraft(form) {
    if (!form) return;
    const type = form.id === 'paper-editor' ? 'paper' : 'route';
    const id = form.dataset.editId;
    const key = form.dataset.draft || [topic, type, id || 'new-' + Date.now()].join('/');
    const draft = { key, topic, type, id, version: Number(form.dataset.editorVersion), data: values(form) };
    form.dataset.draft = key;
    const ok = stash([draft, ...getDrafts().filter((d) => d.key !== key)]);
    form.querySelector('.draft-note').textContent = ok ? '已暂存到此标签页' : '草稿未保存';
    announceDrafts();
  }
  const clearDraft = (key) => {
    if (!key) return;
    stash(getDrafts().filter((d) => d.key !== key));
    announceDrafts();
  };
  function resumeDraft(d) {
    if (!d) return;
    const id = d.id || '';
    if (d.type === 'paper') {
      if (id && !find(id)) {
        toast('原论文已经移动或移出，请先核对回收站或其他路线');
        return;
      }
      if (!routes.some((r) => r.slug === d.data.topic)) {
        toast('原目标路线不存在，请先核对目录');
        return;
      }
      open(view.paperForm(data, d.data, id));
    } else {
      openRoute(d.data, id);
    }
    const form = $('.editorial-form');
    form.dataset.draft = d.key;
    form.querySelector('.draft-note').textContent = '已恢复本页草稿';
    if (d.version !== version) {
      form.insertAdjacentHTML(
        'afterbegin',
        `<p class="draft-warn">草稿来自第 ${Number(d.version)} 版，当前为第 ${version} 版。发布前请核对新版本与草稿的差异。</p>`,
      );
    }
  }
  announceDrafts();
  function mark(pid, focus = false) {
    const el = $(`.editor-row[data-pid="${pid}"]`);
    if (!el) return;
    if (focus) el.querySelector('[data-editor=edit]')?.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'instant' : 'smooth' });
    tween(el, [{ backgroundColor: 'var(--b-soft)' }, { backgroundColor: 'transparent' }], 1000);
  }
  async function submit(bodyArgs, form = null) {
    if (busy || !active()) return;
    const command = bodyArgs.action;
    const isOrder = command === 'order';
    const before = isOrder
      ? new Map($$('.editor-row').map((el) => [el.dataset.pid, el.getBoundingClientRect().top]))
      : null;
    const job = form?.querySelector('[type=submit]');
    busy = true;
    body.setAttribute('aria-busy', 'true');
    if (job) job.disabled = true;
    try {
      const reply = await request('/api/curation', 'POST', { ...bodyArgs, version });
      if (!active()) return;
      if (form) clearDraft(form.dataset.draft);
      const dest = reply.topic || topic;
      await refresh(dest, dest !== topic);
      if (before && $('#curator')) {
        for (const row of $$('.editor-row')) {
          const delta = before.get(row.dataset.pid) - row.getBoundingClientRect().top;
          if (delta)
            tween(row, [{ transform: 'translateY(' + delta + 'px)' }, { transform: 'translateY(0)' }], 330);
        }
      }
      if (reply.id && $('#curator')) mark(reply.id);
      toast(reply.label);
    } catch (error) {
      if (active()) alertUser(error);
      else toast('修改已提交，请刷新目录核对');
    } finally {
      busy = false;
      body.removeAttribute('aria-busy');
      if (job) job.disabled = false;
    }
  }
  function collect() {
    const n = checked().length;
    const all = $('#all-papers');
    all.checked = n === papers.length;
    all.indeterminate = n > 0 && n < papers.length;
    $('#remove-selected').hidden = !n;
    $('#remove-selected').textContent = '移出 ' + n + ' 篇';
    $('#reorder-tip').textContent = n ? '已选 ' + n + ' 篇' : '拖动左侧手柄或使用箭头排序';
    const undo = $('[data-editor=undo]');
    undo.hidden = !!n || !data.version;
  }
  function remove(ids) {
    if (!ids.length) return;
    pending = { action: 'remove', topic, ids };
    open(
      view.confirmation(
        '移出 ' + ids.length + ' 篇论文？',
        '先从本路线和相关学习计划移出。书架、收藏、笔记、阅读进度及复习卡都会保留，可在回收站恢复。',
        ids.map((id) => find(id).name),
        'confirm',
        '确认移出',
      ),
    );
  }
  function undo(v) {
    const changes = data.history.filter((r) => r.version >= v);
    pending = { action: 'undo', before: v };
    open(
      view.confirmation(
        '撤销 ' + changes.length + ' 次目录修改？',
        '恢复到第 ' + v + ' 版保存之前。以下修改会一起撤销，当前目录仍可从版本记录找回。',
        changes.map((r) => r.label),
        'confirm',
        '确认撤销',
      ),
    );
  }
  function neighbors(values) {
    const input = $('#choose-neighbor');
    const list = [...new Set(values)].filter((s) => routes.some((g) => g.slug === s));
    $('#picked-neighbors').innerHTML = view.neighbors(routes, list);
    for (const opt of input.options) opt.disabled = list.includes(opt.value);
    input.disabled = list.length >= 6;
    input.value = '';
  }
  function openRoute(g = {}, id = '') {
    open(view.routeForm(data, g, id));
    neighbors(g.next_topics || []);
  }
  async function search() {
    const no = ++requestNo;
    const box = $('#candidates');
    if (!box) return;
    const query = $('#candidate-query').value.trim();
    const res = await request('/api/curation/search?' + new URLSearchParams({ q: query, scope }));
    if (no !== requestNo || !box.isConnected || !active()) return;
    results = res.items;
    box.innerHTML = view.searchResults(results);
  }
  function parse() {
    const source = $('#editor-citation').value.trim();
    const out = $('#citation-status');
    if (source.length > 60000) {
      out.textContent = '请粘贴一条不超过 6 万字的题录';
      return;
    }
    const rows = /^TY\s*-/im.test(source) ? risEntries(source) : bibEntries(source);
    if (rows.length !== 1 || !rows[0].title) {
      out.textContent = '请选择一条包含题名的 BibTeX 或 RIS 记录';
      return;
    }
    const form = $('#paper-editor');
    for (const key of ['url', 'authors', 'title', 'year', 'venue']) {
      const input = form.elements.namedItem(key);
      if (rows[0][key] && !input.value) input.value = rows[0][key];
    }
    out.textContent = '已填入空白字段，请核对后补充导读。';
    saveDraft(form);
  }

  function fromSource(item) {
    if (item.topic) {
      if (item.topic === topic && find(item.id)) open(view.paperForm(data, find(item.id), item.id));
      else location.hash = link('curate', { topic: item.topic, pick: item.id });
      return;
    }
    if (data.removed.some((p) => p.id === item.id)) {
      open(view.bin(data));
      return;
    }
    open(view.paperForm(data, item));
  }
  async function openInitial(id) {
    if (!id || !active()) return;
    const curated = find(id);
    if (curated) {
      fromSource(curated);
      return;
    }
    const r = await request('/api/items/' + id);
    if (!active() || r.kind !== 'paper') return;
    const defaultTopic = routes.find((g) => g.track === r.track)?.slug;
    const seed = {
      id: r.id,
      topic: r.topic,
      url: r.url,
      authors: r.authors,
      private: r.seen < 0,
      title: r.original || r.title,
      zh: r.zh_title || (r.original ? r.title : ''),
      venue: r.venue || (r.url.includes('arxiv.org/') ? 'arXiv' : r.source),
      year: r.year || (r.precision === 'added' ? '' : r.day.slice(0, 4)),
    };
    if (!r.topic && r.track !== guide.track && defaultTopic) seed.target = defaultTopic;
    fromSource(seed);
  }
  async function handle(button) {
    if (busy) return;
    const d = button.dataset;
    const pid = button.closest('[data-pid]')?.dataset.pid;
    const action = d.editor;
    if (action === 'switch') open(view.picker(data));
    if (action === 'jump') mark(pid, true);
    if (action === 'edit') open(view.paperForm(data, find(pid), pid));
    if (action === 'add') open(view.paperForm(data));
    if (action === 'route') openRoute(guide, topic);
    if (action === 'new-route') openRoute();
    if (action === 'trash') open(view.bin(data));
    if (action === 'history') open(view.historyPanel(data));
    if (action === 'rollback') undo(Number(d.before));
    if (action === 'undo') undo(version);
    if (action === 'latest') await refresh(topic);
    if (action === 'restore') await submit({ action: 'restore', id: pid });
    if (action === 'remove') remove([pid]);
    if (action === 'remove-selected') remove(checked());
    if (action === 'confirm' && pending) await submit(pending);
    if (action === 'up' || action === 'down') {
      const ids = order();
      const i = ids.indexOf(pid),
        next = i + (action === 'up' ? -1 : 1);
      if (next < 0 || next >= ids.length) return;
      [ids[next], ids[i]] = [ids[i], ids[next]];
      await submit({ action: 'order', topic, ids });
      const row = $(`.editor-row[data-pid="${pid}"]`);
      const btn = row?.querySelector(`[data-editor="${action}"]`);
      if (btn && !btn.disabled) btn.focus({ preventScroll: true });
      else row?.querySelector('[data-editor=edit]')?.focus({ preventScroll: true });
    }
    if (action === 'lookup') {
      scope = 'any';
      open(view.lookup());
      await search();
    }
    if (action === 'scope') {
      scope = d.scope;
      $$('.lookup-options button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      await search();
    }
    if (action === 'candidate' && results[d.index]) fromSource(results[d.index]);
    if (action === 'parse') parse();
    if (action === 'detach') {
      neighbors(
        $$('[data-neighbor]')
          .map((n) => n.dataset.neighbor)
          .filter((v) => v !== d.neighbor),
      );
      saveDraft($('#route-editor'));
    }
    if (action === 'resume' || action === 'discard') {
      const draft = getDrafts().filter((d) => d.topic === topic)[Number(d.draft)];
      if (action === 'resume') resumeDraft(draft);
      else clearDraft(draft.key);
    }
  }
  const click = (e) => {
    const btn = e.target.closest('[data-editor]');
    if (!btn) return;
    e.preventDefault();
    handle(btn).catch(alertUser);
  };
  on(body, 'click', click);
  on(dialog, 'click', click);
  on(dialog, 'input', (e) => {
    const el = e.target;
    if (el.id === 'editor-filter') {
      const v = el.value.toLowerCase().trim();
      const all = $$('#route-options a');
      for (const item of all) item.hidden = !item.dataset.term.toLowerCase().includes(v);
      $('#editor-empty').hidden = all.some((a) => !a.hidden);
    } else if (el.id === 'candidate-query') {
      clearTimeout(searchTimer);
      requestNo++;
      searchTimer = setTimeout(() => search().catch(alertUser), 190);
    } else if (el.closest('.editorial-form') && el.name) {
      saveDraft(el.form);
    }
  });
  on(dialog, 'change', (e) => {
    const el = e.target;
    if (el.id === 'choose-neighbor' && el.value) {
      neighbors([...$$('[data-neighbor]').map((n) => n.dataset.neighbor), el.value]);
      saveDraft($('#route-editor'));
    } else if (el.name === 'topic' && el.form?.id === 'paper-editor') {
      const old = find(el.form.dataset.editId);
      const n = routes.find((r) => r.slug === el.value).n + Number(old?.topic !== el.value);
      el.form.elements.position.innerHTML = view.positions(n, old?.topic === el.value ? old.position : n);
      saveDraft(el.form);
    }
  });
  on(body, 'change', (e) => {
    if (e.target.id === 'all-papers') {
      for (const box of $$('[data-paper-check]')) box.checked = e.target.checked;
    }
    if (e.target.matches('#all-papers,[data-paper-check]')) collect();
  });
  on(dialog, 'submit', (e) => {
    if (!e.target.matches('.editorial-form')) return;
    e.preventDefault();
    const form = e.target;
    const payload = record(form, routes);
    submit(payload, form).catch(alertUser);
  });
  on(dialog, 'keydown', (e) => {
    if (e.isComposing || e.key !== 'Enter') return;
    const form = e.target.closest('.editorial-form');
    if (form && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      form.requestSubmit();
    }
    if (e.target.id === 'editor-filter') $('#route-options a:not([hidden])')?.click();
  });
  function clearDrag() {
    dragging = null;
    drop = null;
    body.classList.remove('is-dragging');
    for (const node of $$('.editor-row')) node.classList.remove('dragging', 'insert-before', 'insert-after');
  }
  on(body, 'dragstart', (e) => {
    const handle = e.target.closest('.drag');
    if (!handle || busy) return;
    const row = handle.closest('.editor-row');
    dragging = row.dataset.pid;
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', dragging);
    body.classList.add('is-dragging');
    row.classList.add('dragging');
  });
  on(body, 'dragover', (e) => {
    const row = e.target.closest('.editor-row');
    if (!dragging || !row) return;
    e.preventDefault();
    const rect = row.getBoundingClientRect();
    const after = e.clientY >= rect.top + rect.height * 0.5;
    if (drop?.row === row && drop.after === after) return;
    drop?.row.classList.remove('insert-before', 'insert-after');
    drop = { row, after };
    if (row.dataset.pid !== dragging) row.classList.add(after ? 'insert-after' : 'insert-before');
  });
  on(body, 'drop', (e) => {
    if (!dragging || !drop) return;
    e.preventDefault();
    const pid = dragging,
      at = drop.row.dataset.pid;
    const ids = order().filter((k) => k !== pid);
    ids.splice(ids.indexOf(at) + Number(drop.after), 0, pid);
    clearDrag();
    if (at !== pid && ids.some((id, i) => id !== papers[i].id))
      submit({ action: 'order', topic, ids }).catch(alertUser);
  });
  on(body, 'dragend', clearDrag);
  if (pick) openInitial(pick).catch(alertUser);
  return () => {
    requestNo++;
    clearTimeout(searchTimer);
    stopArt();
    cancel.abort();
  };
}
