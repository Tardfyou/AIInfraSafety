// Local parser for ordinary bibliography exports. Neither the file nor its links are fetched remotely.
import { h, drawerHeader } from './render.js';
import { icon } from './icons.js';

const flatten = (s) =>
  String(s || '')
    .replace(/\\([%#&_{}$])/g, '$1')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export function bibEntries(source) {
  const list = [];
  const entry = /@([a-zA-Z]+)\s*([({])/g;
  let start;
  while ((start = entry.exec(source)) && list.length < 501) {
    let i = entry.lastIndex,
      depth = 0,
      quoted = false;
    const end = start[2] === '(' ? ')' : '}';
    const fields = Object.create(null);
    const startKey = source.indexOf(',', i);
    if (startKey < 0) break;
    i = startKey + 1;
    const key = /[\s,]*([a-zA-Z_][\w-]*)\s*=\s*/y;
    while (i < source.length) {
      key.lastIndex = i;
      const found = key.exec(source);
      if (!found) break;
      i = key.lastIndex;
      const left = source[i];
      const begin = i;
      quoted = left === '"';
      depth = 0;
      for (; i < source.length; i++) {
        const ch = source[i];
        if (ch === '\\') {
          i++;
          continue;
        }
        if (ch === '{') depth++;
        else if (ch === '}' && depth) {
          depth--;
          if (!depth && left === '{') {
            i++;
            break;
          }
        } else if (quoted && ch === '"' && i > begin && !depth) {
          i++;
          break;
        } else if (!depth && !quoted && (ch === ',' || ch === end)) break;
      }
      const s = source.slice(begin, i);
      fields[found[1].toLowerCase()] = flatten(quoted ? s.slice(1, -1) : s);
    }
    entry.lastIndex = Math.max(i, entry.lastIndex);
    if (['comment', 'string', 'preamble'].includes(start[1].toLowerCase())) continue;
    list.push({
      title: fields.title || '',
      authors: (fields.author || '').split(/\s+and\s+/i).join(' · '),
      year: fields.year || fields.date?.slice(0, 4) || '',
      venue: fields.booktitle || fields.journal || fields.howpublished || '',
      url: fields.doi || fields.url || fields.eprint || '',
      summary: fields.abstract || '',
    });
  }
  return list;
}

export function risEntries(source) {
  const rows = [];
  let current;
  for (const line of source.split(/\r?\n/)) {
    const m = /^\s*(\w\w)\s*-\s*(.+)/.exec(line);
    if (!m) continue;
    const [, field, value] = m;
    if (field === 'TY') {
      current = {};
      rows.push(current);
      if (rows.length > 500) break;
    }
    if (!current) continue;
    const map = {
      TI: 'title',
      T1: 'title',
      PY: 'year',
      Y1: 'year',
      DO: 'doi',
      UR: 'url',
      AB: 'summary',
      JO: 'venue',
      T2: 'venue',
      JF: 'venue',
    };
    if (field === 'AU' || field === 'A1')
      current.authors = [current.authors, value].filter(Boolean).join(' · ');
    else if (map[field]) current[map[field]] = value;
  }
  return rows.map((r) => ({ ...r, year: r.year?.slice(0, 4), url: r.doi || r.url }));
}

export function form(folders, chosen) {
  return `${drawerHeader('个人书架')}<div class="drawer-body">
  <h2 id="drawer-title">导入文献</h2>
  <p class="fine">添加题录，或从 Zotero 等工具导出 BibTeX / RIS 文件。只在本站保存，不会请求你填写的网址。</p>
  <div class="watch-filters import-tabs"><button data-format="manual" aria-pressed="true">单篇添加</button><button data-format="file" aria-pressed="false">批量导入</button></div>
  <form class="work-form" id="import-form" data-format="manual">
   <div class="manual-import">
    <label>论文标题<input name="title" maxlength="700" required autofocus placeholder="输入原论文标题"></label>
    <label>原文链接或编号<input name="url" required maxlength="2500" placeholder="https://…、DOI 或 arXiv 编号"></label>
    <label>作者<input name="authors" maxlength="3000" placeholder="多位作者用 · 分隔（可选）"></label>
    <div class="form-pair"><label>年份<input name="year" type="number" min="1800" max="${new Date().getFullYear()}" placeholder="可选"></label><label>会议或期刊<input name="venue" maxlength="120" placeholder="可选"></label></div>
    <label>摘要<textarea name="summary" rows="3" maxlength="5000" placeholder="可选"></textarea></label>
   </div>
   <div class="batch-import" hidden>
    <label>读取本地文件<input type="file" id="source-file" accept=".bib,.bibtex,.ris,.txt"></label>
    <label>粘贴题录<textarea id="source-text" rows="7" placeholder="@article{… 或 RIS 内容"></textarea></label>
    <p>每批最多 500 条、4 MB。支持常见 BibTeX 和 RIS 字段。请在预览中检查解析结果。</p>
   </div>
   <div class="form-pair"><label>研究方向<select name="track"><option value="infra">AI Infra 安全</option><option value="agent">Agent 安全</option></select></label>
    <label>收藏到<select name="folder"><option value="">全部收藏</option>${folders.map((f) => `<option value="${f.id}" ${chosen === f.id ? 'selected' : ''}>${h(f.name)}</option>`).join('')}</select></label></div>
   <button class="primary" type="submit">预览与查重 ${icon('next', 16)}</button></form>
   <section class="import-preview" hidden aria-live="polite"></section></div>`;
}
const status = {
  new: '新文献',
  exists: '站内已有',
  saved: '已收藏',
  duplicate: '重复',
  hidden: '已隐藏',
  invalid: '无效',
};
const sizeLimit = 4 * 1024 * 1024;
const byteSize = (s) => new TextEncoder().encode(s).length;
const notice = '请输入有效的题录，每次最多 500 条、4 MB';
function prepared(items) {
  const batch = [];
  let current = [],
    n = 0;
  for (const item of items) {
    const size = byteSize(JSON.stringify(item)) + 1;
    if (size > 29500) throw new Error('单条题录太长，请移除摘要后重试');
    if (size + n > 30000 || current.length >= 80) {
      batch.push(current);
      current = [];
      n = 0;
    }
    n += size;
    current.push(item);
  }
  if (current.length) batch.push(current);
  return batch;
}
function read(form) {
  const data = Object.fromEntries(new FormData(form));
  if (form.dataset.format === 'manual') return [data];
  const text = document.querySelector('#source-text').value;
  if (text.length > sizeLimit || byteSize(text) > sizeLimit) throw new Error(notice);
  const rows = /^\s*TY\s*-/m.test(text) ? risEntries(text) : bibEntries(text);
  if (!rows.length || rows.length > 500) throw new Error(notice);
  return rows.map((r) => ({
    ...r,
    track: data.track,
    authors: r.authors?.slice(0, 3000),
    summary: r.summary?.slice(0, 5000),
  }));
}

export function importer({ request, toast, close, reload }) {
  let staged = [];
  async function preview(form) {
    const items = read(form);
    const batches = prepared(items);
    const box = document.querySelector('.import-preview');
    const results = [];
    box.hidden = false;
    form.querySelector('button[type=submit]').disabled = true;
    const folder = form.elements.folder.value;
    try {
      for (const entries of batches) {
        box.textContent = `正在核对 ${results.length} / ${items.length} 条题录…`;
        const response = await request('/api/imports', 'POST', { entries, folder });
        results.push(...response.entries);
      }
    } catch (err) {
      box.hidden = true;
      throw err;
    } finally {
      form.querySelector('button[type=submit]').disabled = false;
    }
    staged = items;
    const used = new Set();
    box.innerHTML = `<div class="work-head"><h3>查重结果 · ${items.length} 条</h3></div>
   <p class="fine">已有题录仅加入收藏，保留原笔记和进度。无效、重复及隐藏项跳过。</p>
   <div class="preview-list">${results
     .map((r, i) => {
       const item = items[i];
       const key = r.id || item.url.toLowerCase();
       if (used.has(key) && r.status !== 'invalid') r.status = 'duplicate';
       used.add(key);
       const skip = ['hidden', 'invalid', 'duplicate'].includes(r.status);
       return `<label><input type="checkbox" value="${i}" ${skip ? 'disabled' : 'checked'}>
       <span><strong>${h(item.title || '缺少标题')}</strong><small>${h(r.error || [item.authors, item.venue, item.year, item.url].filter(Boolean).join(' · '))}</small>
       ${r.title && r.title !== item.title ? `<small>匹配到 · ${h(r.title)}</small>` : ''}</span><b>${status[r.status]}</b></label>`;
     })
     .join(
       '',
     )}</div><div class="form-actions"><button class="border-btn" data-work="back-import">返回修改</button>
     <button class="primary" data-work="commit-import" data-folder="${h(folder)}">确认收藏</button></div>`;
    form.hidden = true;
    document.querySelector('.import-tabs').hidden = true;
    box.scrollIntoView({ block: 'start' });
  }
  async function commit(el) {
    const keys = Array.from(document.querySelectorAll('.preview-list input:checked'), (n) => Number(n.value));
    if (!keys.length) throw new Error('请勾选要导入的题录');
    const folder = el.dataset.folder;
    const batches = prepared(keys.map((i) => staged[i]));
    const kept = new Set();
    el.disabled = true;
    try {
      for (const entries of batches) {
        el.textContent = `导入中 · ${kept.size} / ${keys.length}`;
        const out = await request('/api/imports', 'POST', { entries, folder, commit: true });
        out.entries.forEach((r) => {
          if (r.id && r.status !== 'hidden') kept.add(r.id);
        });
      }
    } catch (err) {
      throw new Error(`已处理 ${kept.size} 条，重试会继续查重。${err.message}`);
    } finally {
      el.textContent = '确认收藏';
      el.disabled = false;
    }
    staged = [];
    if (el.isConnected) {
      await close();
      const dest = folder ? '#saved?folder=' + folder : '#saved';
      if (location.hash === dest) await reload();
      else location.hash = dest;
    }
    toast(`已收藏 ${kept.size} 条文献`);
  }
  function switchTab(mode) {
    const form = document.querySelector('#import-form');
    form.dataset.format = mode;
    document.querySelector('.manual-import').hidden = mode === 'file';
    document.querySelector('.batch-import').hidden = mode !== 'file';
    for (const input of [form.elements.title, form.elements.url]) input.required = mode === 'manual';
    document
      .querySelectorAll('.import-tabs button')
      .forEach((el) => el.setAttribute('aria-pressed', el.dataset.format === mode));
  }
  function back() {
    document.querySelector('#import-form').hidden = false;
    document.querySelector('.import-tabs').hidden = false;
    document.querySelector('.import-preview').hidden = true;
  }
  async function file(file) {
    if (!file) return;
    if (file.size > sizeLimit) throw new Error(notice);
    const box = document.querySelector('#source-text');
    box.value = await file.text();
  }
  return { preview, commit, switchTab, back, file };
}
