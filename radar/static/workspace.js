import { readingTop, scrollReading } from './window.js';
import * as W from './workviews.js';
import { icon } from './icons.js';
import { link } from './render.js';
import * as imports from './imports.js';
import * as plans from './plans.js';
import { transfer, backupPanel } from './transfer.js';
import { revealAnswer, turnCard, feedback } from './experience.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
const toForm = (form) => Object.fromEntries(new FormData(form));
const templateText = {
  paper: ['研究问题', '方法与关键假设', '证据、数据与基线', '局限与适用范围', '下一步'],
  experiment: ['要验证的结论', '版本、环境与数据', '基线与控制变量', '指标与观察', '差异与可能原因'],
  talk: ['一句话结论', '值得展示的图表', '与已有方法的区别', '讨论问题'],
};

export function workspace({
  request,
  toast,
  state,
  reload,
  refresh,
  edit,
  close,
  open,
  copy,
  persist,
  fail,
  markChanged,
}) {
  let current,
    undo,
    annotateId,
    history = [],
    otherDraft;
  const importer = imports.importer({ request, toast, close, reload });
  const backups = transfer({ request, toast, close, reload, markChanged });
  const planner = plans.controller({ getData: () => current, request, toast, close, reload, open, state });
  function mount(result) {
    current = result;
    const { view, params, overview } = state();
    const w = overview.workspace;
    const html =
      view === 'plans'
        ? plans.plans(result, params)
        : view === 'desk'
          ? W.desk(result)
          : view === 'review'
            ? W.review(result, params, undo)
            : view === 'compare'
              ? W.comparison(result)
              : W.following(result, params);
    $('#content').innerHTML = W.tabs(view, w) + html;
  }
  function paint() {
    const { overview, view } = state();
    if (!overview) return;
    const ids = overview.workspace.compared;
    for (const node of $$('.compare-button')) {
      const present = ids.includes(node.dataset.compare);
      node.setAttribute('aria-pressed', present);
      node.querySelector('span').textContent = present ? '已选对比' : '对比';
    }
    $('#float-tools').innerHTML =
      `${ids.length && view !== 'compare' ? `<a class="compare-tray" href="#compare" aria-label="打开对比，已选 ${ids.length} 篇">${icon('compare', 17)}<span>对比</span><b>${ids.length}</b></a>` : ''}
   <button data-work="top" class="to-top" title="回到顶部" aria-label="回到顶部" ${readingTop() < 700 ? 'hidden' : ''}>${icon('up', 18)}</button>`;
  }
  for (const scroller of [window, $('#stage')])
    scroller.addEventListener(
      'scroll',
      () => {
        if ($('.to-top')) $('.to-top').hidden = readingTop() < 700;
      },
      { passive: true },
    );
  function afterDetail(row) {
    otherDraft = null;
    history = [];
    $('.note-commands')?.remove();
    $('#notes').insertAdjacentHTML('beforebegin', W.noteCommands());
    if (annotateId === row.id) goNotes();
    annotateId = null;
  }
  function goNotes() {
    $('#note')?.focus({ preventScroll: true });
    $('.note-commands')?.scrollIntoView({ block: 'center' });
  }
  function announceConflict(row) {
    const form = $('#notes');
    if (!form || form.dataset.id !== row.id) return;
    otherDraft = row;
    form.dataset.conflict = '1';
    form.dataset.dirty = '1';
    $('#note-status').textContent = '保存暂停 · 请选择要保留的内容';
    $('#note-conflict').innerHTML = W.conflict(row);
    $('#note-conflict').hidden = false;
    $('#note-conflict').scrollIntoView({ block: 'center' });
  }
  async function resolveNote(mode) {
    const current = $('#note').value.trim();
    const form = $('#notes');
    const proposed =
      mode === 'merge'
        ? [otherDraft.note, current].filter(Boolean).join('\n\n')
        : mode === 'theirs'
          ? otherDraft.note
          : current;
    if (proposed.length > 6000) throw new Error('合并后超过 6000 字，请先精简草稿');
    if (mode === 'theirs' && !confirm('使用其他设备的版本？这将放弃当前未保存的草稿。')) return;
    $('#note').value = proposed;
    const active = state().active;
    active.note = otherDraft.note;
    active.revision = otherDraft.revision;
    form.dataset.revision = String(otherDraft.revision);
    form.dataset.conflict = '';
    form.dataset.dirty = mode === 'theirs' ? '0' : '1';
    $('#note-conflict').hidden = true;
    otherDraft = null;
    if (mode === 'mine') await persist(true);
    else $('#note-status').textContent = mode === 'theirs' ? '已加载最新版本' : '已合并，请检查后保存';
    goNotes();
  }
  function template(key) {
    if (!key) return;
    const { active } = state();
    const lines =
      key === 'question' ? [active.question || '最想解决的问题', '我的回答', '原文证据'] : templateText[key];
    const content = lines.map((k) => '## ' + k + '\n\n').join('\n');
    const note = $('#note');
    const text = note.value.trimEnd() + (note.value.trimEnd() ? '\n\n' : '') + content;
    if (text.length > 6000) {
      toast('剩余空间不足，笔记最多 6000 字');
      return;
    }
    note.value = text;
    goNotes();
    const cursor = text.length - content.length + lines[0].length + 4;
    note.setSelectionRange(cursor, cursor);
    note.dispatchEvent(new Event('input', { bubbles: true }));
  }
  async function changeLabels(labels) {
    if (labels.length > 12) throw new Error('最多 12 个标签');
    if (labels.some((v) => !v || v.length > 28)) throw new Error('标签为 1 至 28 字');
    const id = state().active.id;
    const row = await edit(id, { labels });
    if (state().active?.id === id) {
      $('#label-list').innerHTML = W.labelList(row.labels);
      $('#label-form').reset();
      toast('标签已更新');
    }
  }
  async function follow(filters) {
    if (!Object.values(filters).some((v) => v.trim())) throw new Error('请先输入关键词或选择方向');
    const { id, created } = await request('/api/following', 'POST', filters);
    if ($('#follow-form')) {
      await close();
      location.hash = link('following', { follow: id });
    } else if (state().active) {
      await refresh();
      if ($('#people')) $('#people').innerHTML = W.authors(state().active, state().overview.workspace);
      markChanged();
    } else await reload();
    toast(created ? '已关注，新收录可在「我的关注」查看' : '已经关注该条件');
  }
  async function unfollow(id) {
    if (!confirm('取消此关注？已收藏和阅读过的内容会保留。')) return;
    await request('/api/following/' + id, 'DELETE', {});
    if (state().params.follow === id) location.hash = '#following';
    else if (state().active) {
      await refresh();
      if ($('#people')) $('#people').innerHTML = W.authors(state().active, state().overview.workspace);
      markChanged();
    } else await reload();
    toast('已取消关注');
  }
  async function toggleCompare(el) {
    const selected = el.getAttribute('aria-pressed') !== 'true';
    const id = el.dataset.compare;
    if (state().overview.workspace.compared.length >= 4 && selected)
      throw new Error('已选 4 篇，请先在对比页移出一篇');
    const data = await request('/api/comparison', 'PATCH', { id, selected });
    if (state().active?.id === id) state().active.comparing = selected;
    if (state().view === 'compare') {
      if (state().active) markChanged();
      else await reload();
    }
    await refresh();
    toast(selected ? '已加入对比 · ' + data.items.length + ' / 4' : '已移出对比');
  }
  function showCard(id = '') {
    const { active } = state();
    if (active) {
      if (unsavedCard() && !confirm('放弃还没有保存的复习卡？')) return;
      const editor = $('#card-editor');
      editor.innerHTML = W.cardForm(
        active,
        active.cards.find((c) => c.id === id),
      );
      editor.querySelector(id ? 'textarea' : 'textarea[name=back]').focus({ preventScroll: true });
      editor.scrollIntoView({ block: 'center' });
    } else open(W.cardEditor(current.cards.find((c) => c.id === id)));
  }
  function unsavedCard() {
    return $('.card-form')?.dataset.dirty === '1';
  }
  async function saveCard(form) {
    const key = form.dataset.card;
    const { front, back } = toForm(form);
    if (!front.trim() || !back.trim()) throw new Error('问题与答案不能为空');
    const row = await request('/api/cards' + (key ? '/' + key : ''), key ? 'PATCH' : 'POST', {
      front,
      back,
      item: form.dataset.item,
      version: Number(form.dataset.version),
    });
    form.dataset.dirty = '';
    await cardChange(row.id, row);
    toast('复习卡已保存');
  }
  async function cardChange(key, row) {
    undo = null;
    const { active } = state();
    if (active) {
      active.cards = active.cards.filter((c) => c.id !== key);
      if (row) active.cards.push(row);
      $('#item-deck').innerHTML = W.itemCards(active.cards);
      $('#card-editor').innerHTML = '';
      markChanged();
      await refresh();
    } else {
      await close();
      await reload();
    }
  }
  async function grade(id, version, rating) {
    try {
      const updated = await request('/api/cards/' + id + '/review', 'POST', {
        rating,
        version: Number(version),
      });
      undo = rating === 'undo' ? null : updated;
      if (rating !== 'undo') await turnCard(rating);
      await reload();
      if (state().view === 'review') turnCard('undo');
      if (undo) toast('下次复习 · ' + W.dueDate(undo.due));
      else toast('已撤销上次评分');
    } catch (err) {
      if (err.code === 'card_conflict') {
        undo = null;
        await reload();
      }
      throw err;
    }
  }
  async function handle(el) {
    const d = el.dataset;
    const { active, overview, view, params } = state();
    if (d.layout) {
      localStorage.setItem('infra-path-layout', d.layout);
      $('#path-directory').dataset.display = d.layout;
      $$('[data-layout]').forEach((n) => n.setAttribute('aria-pressed', n === el));
      return;
    }
    if (d.plan || d.order || d.pickPath) return planner.act(d);
    if (d.follow) return follow(JSON.parse(d.follow));
    if (d.unfollow) return unfollow(d.unfollow);
    if (d.compare) return toggleCompare(el);
    if (d.format) return importer.switchTab(d.format);
    if (d.unlabel) return changeLabels(active.labels.filter((_, i) => i !== Number(d.unlabel)));
    if (d.annotate) {
      annotateId = d.annotate;
      location.hash = link(view, { ...params, item: d.annotate });
      return;
    }
    if (d.pref) {
      if (d.pref === 'motion') window.setMotion(d.value);
      else {
        localStorage.setItem('infra-' + d.pref, d.value);
        if (d.pref !== 'landing') document.documentElement.dataset[d.pref] = d.value;
      }
      el.closest('fieldset')
        .querySelectorAll('button')
        .forEach((b) => b.setAttribute('aria-pressed', b === el));
      if (d.pref === 'language') markChanged();
      return;
    }
    if (d.seed) {
      const box = $('.card-form textarea[name="back"]');
      const val = d.seed === 'note' ? $('#note').value : active.guide;
      if (val.length > 3000) throw new Error('内容超过 3000 字，请选取要复习的片段');
      if (box.value.trim() && !confirm('用选中的提示替换答案？')) return;
      box.value = val;
      box.dispatchEvent(new Event('input', { bubbles: true }));
      box.focus();
      return;
    }
    if (d.resolve) return resolveNote(d.resolve);
    if (d.versionRestore) {
      if (!confirm('将这一版恢复为当前笔记？原笔记会保留在历史版本中。')) return;
      await persist();
      $('#note').value = history.find((r) => r.revision === Number(d.versionRestore)).note;
      $('#notes').dataset.dirty = '1';
      await persist(true);
      $('#note-history').hidden = true;
      goNotes();
      return;
    }
    if (d.editCard) return showCard(d.editCard);
    if (d.deleteCard) {
      if (!confirm('删除这张复习卡与该卡的复习记录？笔记不受影响。')) return;
      await request('/api/cards/' + d.deleteCard, 'DELETE', { version: Number(d.version) });
      $('.card-form').dataset.dirty = '';
      await cardChange(d.deleteCard);
      toast('已删除复习卡');
      return;
    }
    if (d.grade) return grade(d.id, d.version, d.grade);
    if (d.undoCard) return grade(d.undoCard, d.version, 'undo');
    if (d.pauseCard) {
      const row = current.cards.find((r) => r.id === d.pauseCard);
      await request('/api/cards/' + row.id, 'PATCH', { version: row.version, paused: !row.paused });
      undo = null;
      await reload();
      toast(row.paused ? '已恢复复习' : '已暂停这张卡片');
      return;
    }
    switch (d.work) {
      case 'reset-paths':
        $('#path-status').value = '';
        $('#path-filter').value = '';
        filterDirectory();
        break;
      case 'backup':
        return open(backupPanel());
      case 'preview-backup':
      case 'import-backup':
      case 'cancel-backup':
      case 'after-merge':
        return backups.handle(d.work);
      case 'top':
        scrollReading(0);
        break;
      case 'go-notes':
        goNotes();
        break;
      case 'settings':
        open(W.shortcuts());
        break;
      case 'goal':
        open(W.goalForm(current.progress.goal));
        break;
      case 'import': {
        const { folders } = await request('/api/shelf');
        open(imports.form(folders, params.folder));
        break;
      }
      case 'commit-import':
        await importer.commit(el);
        break;
      case 'back-import':
        importer.back();
        break;
      case 'remove-import':
        if (confirm('永久删除这篇个人文献及其笔记、复习卡和阅读记录？')) {
          await persist();
          await request('/api/imports/' + active.id, 'DELETE', {});
          markChanged();
          await close();
          toast('已删除这条个人文献');
        }
        break;
      case 'add-follow':
        open(W.followForm());
        break;
      case 'ack-follow': {
        const ids = current.follows.filter((f) => !params.follow || params.follow === f.id).map((f) => f.id);
        await request('/api/following/ack', 'POST', { until: current.until, ids });
        if (params.new) location.hash = link(view, { ...params, new: '' });
        else await reload();
        toast('提醒已清除，阅读状态不变');
        break;
      }
      case 'pin': {
        const row = await edit(active.id, { pinned: !active.pinned_at });
        feedback(el);
        el.setAttribute('aria-pressed', !!row.pinned_at);
        el.querySelector('span').textContent = row.pinned_at ? '已置顶' : '置顶';
        toast(row.pinned_at ? '已置顶到研究台' : '已取消置顶');
        break;
      }
      case 'new-card':
        showCard();
        break;
      case 'cancel-card':
        if (unsavedCard() && !confirm('放弃还没有保存的复习卡？')) return;
        $('.card-form').dataset.dirty = '';
        if (active) $('#card-editor').innerHTML = '';
        else await close();
        break;
      case 'reveal': {
        $('#review-one .answer-face').hidden = false;
        el.hidden = true;
        revealAnswer();
        $('#review-one .ratings').scrollIntoView({ block: 'nearest' });
        break;
      }
      case 'authors': {
        const area = $('#people');
        area.hidden = !area.hidden;
        if (!area.hidden) area.innerHTML = W.authors(active, overview.workspace);
        break;
      }
      case 'citation': {
        const year = active.year || (active.precision === 'year' ? active.day : '');
        const venue = active.venue || active.source;
        const text = [
          active.publication_authors || active.authors,
          year && '(' + year + ')',
          active.publication_title || active.original || active.title,
          venue === '个人导入' ? '' : venue,
          active.publication || active.url,
        ]
          .filter(Boolean)
          .join('. ');
        await copy(text, '引用已复制');
        break;
      }
      case 'export-note': {
        await persist();
        const a = document.createElement('a');
        a.href = '/api/notebook.md?id=' + active.id;
        a.download = '';
        a.click();
        break;
      }
      case 'focus': {
        const on = $('#drawer').classList.toggle('focus-reading');
        el.querySelector('span').textContent = on ? '退出专注' : '专注';
        if (on) goNotes();
        break;
      }
      case 'history': {
        const holder = $('#note-history');
        if (!holder.hidden) {
          holder.hidden = true;
          break;
        }
        await persist();
        history = (await request('/api/history/' + active.id)).history;
        holder.innerHTML = W.historyList(history);
        holder.hidden = false;
        holder.scrollIntoView({ block: 'center' });
        break;
      }
      case 'erase-history':
        if (confirm('永久清除此条笔记的历史版本？当前版本将保留。')) {
          await request('/api/history/' + active.id, 'DELETE', {});
          history = [];
          $('#note-history').hidden = true;
          toast('已清除历史版本');
        }
        break;
    }
  }
  const bindActions = [
    'layout',
    'plan',
    'order',
    'pickPath',
    'work',
    'follow',
    'unfollow',
    'compare',
    'annotate',
    'unlabel',
    'pref',
    'format',
    'seed',
    'resolve',
    'versionRestore',
    'editCard',
    'deleteCard',
    'grade',
    'undoCard',
    'pauseCard',
  ];
  function takes(el) {
    return bindActions.some((k) => Object.hasOwn(el.dataset, k));
  }
  async function click(el) {
    if (el.disabled) return;
    el.disabled = true;
    try {
      await handle(el);
    } finally {
      el.disabled = false;
    }
  }
  async function submit(form) {
    const data = toForm(form);
    const button = form.querySelector('button[type=submit],button.primary,button.border-btn');
    if (button?.disabled) return;
    if (button) button.disabled = true;
    try {
      if (form.id === 'goal-form') {
        await request('/api/goal', 'PATCH', { goal: Number(data.goal) });
        await close();
        await reload();
        toast('每周目标已保存');
      } else if (form.id === 'follow-form') await follow(data);
      else if (form.id === 'label-form') {
        const labels = data.label
          .split(/[,，]/)
          .map((v) => v.trim())
          .filter(Boolean);
        await changeLabels([...new Set([...state().active.labels, ...labels])]);
      } else if (form.id === 'deck-search')
        location.hash = link('review', { ...state().params, q: data.q.trim(), offset: '' });
      else if (form.id === 'import-form') await importer.preview(form);
      else if (form.id === 'plan-form') await planner.submit(form);
      else if (form.matches('.card-form')) await saveCard(form);
    } finally {
      if (button) button.disabled = false;
    }
  }
  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'source-file') importer.file(el.files[0]).catch(fail);
    if (el.id === 'path-status') filterDirectory();
    if (el.id === 'note-template') {
      template(el.value);
      el.value = '';
    }
    if (el.id === 'bulk-action') {
      const input = $('#bulk-label');
      input.hidden = !['label', 'new-folder'].includes(el.value);
      input.value = '';
      input.placeholder = el.value === 'label' ? '输入标签' : '输入收藏夹名称';
      input.setAttribute('aria-label', input.placeholder);
      input.maxLength = el.value === 'label' ? 28 : 40;
      if (!input.hidden) input.focus();
    }
  });
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.closest('.card-form')) el.closest('.card-form').dataset.dirty = '1';
    if (el.id === 'path-filter') filterDirectory();
  });
  function filterDirectory() {
    const words = $('#path-filter').value.toLowerCase().trim().split(/\s+/);
    const scope = $('#path-status').value;
    const paths = state().book.paths;
    let match = 0;
    for (const card of $$('[data-path]')) {
      const g = paths.find((r) => r.slug === card.dataset.path);
      const text = [
        g.slug,
        g.title,
        g.cluster,
        g.question,
        g.sequence,
        g.current,
        ...(g.keywords || g.anchors),
      ]
        .join(' ')
        .toLowerCase();
      const started = !!g.done || g.states.includes('reading');
      const statusOk =
        !scope ||
        (scope === 'reading' && started && g.done < g.n) ||
        (scope === 'done' && g.done === g.n) ||
        (scope === 'watch' && card.dataset.watch === 'true') ||
        (scope === 'later' && g.queued) ||
        (scope === 'new' && !started);
      const found = statusOk && words.every((w) => text.includes(w));
      card.hidden = !found;
      if (found) match++;
    }
    for (const section of $$('#path-directory .path-group')) {
      section.hidden = !section.querySelector('[data-path]:not([hidden])');
      $(`[data-section="${section.id}"]`).hidden = section.hidden;
    }
    $('#no-paths').hidden = !!match;
    $('#path-matches').textContent = match + ' 条路线';
  }
  return {
    filterDirectory,
    takes,
    click,
    submit,
    paint,
    mount,
    afterDetail,
    announceConflict,
    unsavedCard,
    watches: () => current?.follows || [],
    resetTransfers: backups.forget,
    formSelector: '#follow-form,#label-form,#goal-form,#import-form,#deck-search,.card-form,#plan-form',
  };
}
