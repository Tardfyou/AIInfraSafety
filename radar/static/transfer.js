import { h, drawerHeader, num } from './render.js';
import { icon } from './icons.js';

const max = 12 * 1024 * 1024;
const labels = [
  ['records', '新增阅读记录'],
  ['notes', '其中含笔记'],
  ['kept', '保留本站记录'],
  ['copies', '补齐私人题录'],
  ['folders', '新增收藏夹'],
  ['follows', '新增关注'],
  ['plans', '新增计划'],
  ['cards', '新增复习卡'],
  ['reviews', '恢复复习记录'],
  ['kept_cards', '保留本站卡片'],
  ['comparison', '加入对比'],
  ['goal', '恢复每周目标'],
  ['unavailable', '不再可用的设置'],
];

export function backupPanel() {
  return `${drawerHeader('我的书架')}<div class="drawer-body"><h2 id="drawer-title">个人数据备份</h2>
  <p class="fine">导出当前账号的阅读记录、笔记、标签、收藏夹、关注、计划和复习进度。备份含私人资料，请妥善保管。</p>
  <div class="chip-row"><a href="/api/reading.json" class="primary" download>${icon('download', 16)}下载 JSON 备份</a>
    <a href="/api/notebook.md" class="border-btn" download>仅下载笔记</a></div>
  <div class="backup-form">
    <h3>合并以前的备份</h3>
    <p>仅使用自己导出的 JSON 文件，最大 12 MB。本站已有的阅读和笔记优先保留，缺少的题录只添加到私人书架。笔记历史、登录设备与外观偏好不随文件迁移。</p>
    <label for="backup-file">选择备份文件</label>
    <input type="file" id="backup-file" accept="application/json,.json"/>
    <p>仅将所选文件发送到当前阅读站。先预览，再确认合并。</p>
    <button class="border-btn" data-work="preview-backup" disabled>检查并预览</button>
    <div id="transfer-result" role="status" aria-live="polite"></div>
  </div>
 </div>`;
}

function summary(counts, done = false) {
  const extras = labels.filter(([k], i) => i < 3 || counts[k]);
  return `<h3>${done ? '合并完成' : '合并预览'}</h3>
  <dl>${extras.map(([key, label]) => `<div><dt>${label}</dt><dd>${num(counts[key])}</dd></div>`).join('')}</dl>
  ${
    done
      ? '<p>阅读资料已经保存在本站，原有记录未被覆盖。</p><a href="#desk" class="primary" data-work="after-merge">回到研究台</a>'
      : `<p>若同一篇资料已有阅读记录，将整条保留本站版本。同名计划和已有的卡片不会被替换。关注从本站当前时间起提醒。</p>
     <div class="form-actions"><button data-work="import-backup" class="primary">确认合并</button>
     <button class="link-btn" data-work="cancel-backup">取消</button></div>`
  }
 `;
}

export function transfer({ request, toast, close, reload, markChanged }) {
  const send = (action, data) => request('/api/reading/transfer', 'POST', { action, ...data });
  let pending = '',
    loading = false;
  function forget() {
    if (pending) send('cancel', { id: pending }).catch(() => {});
    pending = '';
  }
  function reset() {
    forget();
    const box = document.querySelector('#transfer-result');
    const file = document.querySelector('#backup-file');
    if (!box || !file) return;
    box.replaceChildren();
    file.disabled = false;
    document.querySelector('[data-work=preview-backup]').disabled = !file.files.length;
  }
  document.addEventListener('change', (e) => {
    if (e.target.id === 'backup-file') reset();
  });
  async function preview() {
    const fileEl = document.querySelector('#backup-file');
    const file = fileEl.files[0];
    const result = document.querySelector('#transfer-result');
    if (!file || !file.size || file.size > max) throw new Error('请选取 12 MB 内的阅读备份');
    result.textContent = '正在检查文件…';
    fileEl.disabled = true;
    loading = true;
    let id = '';
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const obj = JSON.parse(new TextDecoder().decode(bytes));
      if (!Array.isArray(obj?.records) || !Array.isArray(obj.folders))
        throw new Error('文件不包含阅读资料和收藏夹');
      if (!result.isConnected) return;
      id = (await send('begin', { size: bytes.length })).id;
      const block = 22000;
      for (let offset = 0; offset < bytes.length; offset += block) {
        if (!result.isConnected) return;
        result.textContent = '正在发送到本站 · ' + Math.floor((100 * offset) / bytes.length) + '%';
        const part = btoa(String.fromCharCode(...bytes.subarray(offset, offset + block)));
        await send('part', { id, offset, part });
      }
      if (!result.isConnected) return;
      result.textContent = '检查记录和重复项…';
      const report = await send('preview', { id });
      if (!result.isConnected) return;
      pending = id;
      result.innerHTML = summary(report.counts);
      result.scrollIntoView({ block: 'center' });
      document.querySelector('[data-work=preview-backup]').hidden = true;
    } catch (error) {
      if (result.isConnected) {
        fileEl.disabled = false;
        result.textContent =
          error instanceof SyntaxError ? '无法解析 JSON，请重新选择备份文件。' : error.message;
      }
    } finally {
      if (id && id !== pending) send('cancel', { id }).catch(() => {});
      loading = false;
    }
  }
  async function commit() {
    if (!pending || loading) return;
    const id = pending;
    pending = '';
    const result = document.querySelector('#transfer-result');
    result.textContent = '正在合并，请稍候…';
    loading = true;
    try {
      const data = await send('merge', { id });
      markChanged();
      if (result.isConnected) {
        result.innerHTML = summary(data.counts, true);
        result.scrollIntoView({ block: 'center' });
      } else await reload();
      toast('合并完成，已保留本站原有记录');
    } catch (err) {
      if (result.isConnected)
        result.innerHTML = `<p>${h(err.message)}</p><button class="link-btn" data-work="cancel-backup">重新预览</button>`;
      else throw err;
    } finally {
      loading = false;
    }
  }
  async function handle(action) {
    switch (action) {
      case 'preview-backup':
        return preview();
      case 'import-backup':
        return commit();
      case 'cancel-backup':
        document.querySelector('[data-work=preview-backup]').hidden = false;
        reset();
        return;
      case 'after-merge':
        await close();
        location.hash = '#desk';
        break;
    }
  }
  return { handle, forget };
}
