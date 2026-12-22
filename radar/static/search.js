import { h, link, title, kinds, views, tracks } from './render.js';
import { icon } from './icons.js';
import { shortcuts } from './workviews.js';

// Type-ahead stays in the browser and on the authenticated local service.
export function setupSearch({ request, state, fail, open, save }) {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const input = $('#query'),
    box = $('#suggestions');
  let selected = -1,
    timer,
    querySeq = 0;
  function dismiss() {
    box.hidden = true;
    clearTimeout(timer);
    querySeq++;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    selected = -1;
  }
  function select(index) {
    const nodes = $$('#suggestions [role=option]');
    nodes.forEach((n, i) => n.setAttribute('aria-selected', index === i));
    selected = index;
    if (nodes[index]) {
      input.setAttribute('aria-activedescendant', nodes[index].id);
      nodes[index].scrollIntoView({ block: 'nearest' });
    } else input.removeAttribute('aria-activedescendant');
  }
  function show(links, bottom = '↑ ↓ 选择　Enter 打开　Esc 关闭') {
    if (document.activeElement !== input || !links.length) return;
    box.innerHTML =
      links
        .map(
          ([destination, symbol, caption, context], idx) =>
            `<a role="option" aria-selected="false" tabindex="-1" id="suggest-${idx}" href="${h(destination)}">${icon(symbol, 16)}<span>${caption}</span><small>${h(context)}</small></a>`,
        )
        .join('') + `<div class="search-tips">${bottom}</div>`;
    input.setAttribute('aria-expanded', 'true');
    box.hidden = false;
    select(-1);
  }
  function suggest() {
    dismiss();
    const q = input.value.trim();
    if (!q) {
      const custom = (state().overview?.workspace.follows || [])
        .slice(0, 2)
        .map((f) => [link('following', { follow: f.id }), 'bell', h(f.label), '我的关注']);
      const quick = [
        ['desk', {}, '研究台'],
        ['saved', { shelf: 'queued' }, '稍后读'],
        ['saved', { shelf: 'notes' }, '我的笔记'],
        ['library', { track: 'infra' }, tracks.infra],
        ['library', { track: 'agent' }, tracks.agent],
      ];
      show(
        [...custom, ...quick.map(([key, p, label]) => [link(key, p), views[key][0], label, '快速打开'])],
        '试试 author:&quot;Ion Stoica&quot;、year:2024、-综述，或直接粘贴论文编号',
      );
      return;
    }
    const seq = querySeq;
    timer = setTimeout(async () => {
      try {
        const result = await request('/api/items?' + new URLSearchParams({ q, limit: '6' }));
        if (seq !== querySeq || q !== input.value.trim()) return;
        const topics = [
          ...new Map(result.items.filter((r) => r.topic).map((r) => [r.topic, r])).values(),
        ].slice(0, 2);
        const links = [
          [link('feed', { q }), 'search', `搜索「${h(q)}」`, result.total + ' 条'],
          ...topics.map((r) => [link('library', { topic: r.topic }), 'book', h(r.route_title), '精选路线']),
          ...result.items
            .slice(0, 4)
            .map((r) => [
              link('feed', { q, item: r.id }),
              r.kind === 'paper' ? 'paper' : r.kind === 'news' ? 'bolt' : 'shield',
              title(r),
              r.year || kinds[r.kind],
            ]),
        ];
        show(links, result.total ? '↑ ↓ 选择　Enter 打开　Esc 关闭' : '试试减少关键词，或用引号精确匹配');
      } catch (err) {
        if (seq === querySeq) fail(err);
      }
    }, 180);
  }
  input.addEventListener('focus', suggest);
  input.addEventListener('input', (e) => {
    if (!e.isComposing) suggest();
  });
  input.addEventListener('compositionend', suggest);
  input.addEventListener('keydown', (e) => {
    if (box.hidden || e.isComposing) return;
    const size = box.querySelectorAll('a').length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      select(
        selected < 0
          ? e.key === 'ArrowDown'
            ? 0
            : size - 1
          : (selected + (e.key === 'ArrowDown' ? 1 : -1) + size) % size,
      );
    } else if (e.key === 'Enter' && selected >= 0) {
      e.preventDefault();
      $('#suggest-' + selected)?.click();
    }
  });
  box.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  box.addEventListener('click', (event) => {
    if (!event.target.closest('a')) return;
    dismiss();
    input.blur();
    document.body.classList.remove('searching');
  });
  input.addEventListener('blur', () =>
    setTimeout(() => {
      if (!$('#search').contains(document.activeElement)) dismiss();
    }, 140),
  );
  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('#search')) dismiss();
  });
  document.addEventListener('submit', (e) => {
    if (e.target.id === 'search') dismiss();
  });
  window.addEventListener('hashchange', dismiss);

  function nextItem(delta) {
    const rows = $$('#list [data-row] h3 [data-open]');
    const previous = rows.findIndex((r) => r === document.activeElement);
    if (!rows.length) return;
    const visible = rows.findIndex((r) => r.getBoundingClientRect().top > 0);
    const index =
      previous < 0 ? Math.max(visible, 0) : Math.min(rows.length - 1, Math.max(0, previous + delta));
    const el = rows[index];
    el.focus({ preventScroll: true });
    el.closest('[data-row]').scrollIntoView({ block: 'center' });
  }
  document.addEventListener('keydown', (e) => {
    if (e.isComposing || e.defaultPrevented || e.altKey) return;
    const key = e.key.toLowerCase();
    const dialog = $('#drawer').open;
    if (!dialog && (document.querySelector('dialog[open]') || document.body.classList.contains('big-map')))
      return;
    if (e.ctrlKey || e.metaKey) {
      if (key === 'k' && !dialog) {
        e.preventDefault();
        document.body.classList.add('searching');
        input.focus();
        input.select();
        suggest();
      } else if (key === 'enter' && e.target.id === 'note') {
        e.preventDefault();
        save().catch(fail);
      }
      return;
    }
    if (key === 'escape') {
      dismiss();
      return;
    }
    if (e.target.closest('input,textarea,select,[contenteditable=true]')) return;
    if (!dialog) {
      if (key === '?') {
        e.preventDefault();
        open(shortcuts());
        return;
      }
      if (['j', 'k'].includes(key)) {
        e.preventDefault();
        nextItem(key === 'j' ? 1 : -1);
        return;
      }
      if (state().view === 'review' && $('#review-one')) {
        const reveal = $('[data-work="reveal"]');
        if (e.key === ' ' && !reveal.hidden) {
          e.preventDefault();
          reveal.click();
        } else if (reveal.hidden && /^[1-4]$/.test(e.key) && !e.repeat) {
          e.preventDefault();
          $$('.ratings button')[Number(e.key) - 1]?.click();
        }
        return;
      }
    }
    if (e.repeat) return;
    const scope = dialog ? $('#drawer') : document.activeElement.closest('[data-row]');
    if (!scope) return;
    const controls = {
      s: '[data-save]',
      q: '[data-state="queued"]',
      n: dialog ? '[data-work="go-notes"]' : '[data-annotate]',
    };
    const target = Object.hasOwn(controls, key) ? scope.querySelector(controls[key]) : null;
    if (target) {
      e.preventDefault();
      target.click();
    }
  });
}
