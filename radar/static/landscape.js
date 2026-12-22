import { clamp, rich, tween, viewport, hasPageWebGL2 } from './motion.js';
import { icon } from './icons.js';
import { prettyDay, button } from './render.js';
export function dailyCover(o) {
  const date = o.day.split('-');
  const entries = o.nodes.filter((n) => n.day === o.day);
  const count = (kind) => entries.filter((n) => n.kind === kind).length;
  return `<section class="scenery" aria-label="今日日报">
      <div class="terrain" aria-hidden="true"></div>
      <div class="issue-intro">
       <time datetime="${o.day}">${Number(date[1])}月${Number(date[2])}日　${prettyDay(o.day).split('，')[0]}</time>
       <h2>安全日报</h2>
       <p>${entries.length ? `${count('news')} 条动态 <i></i> ${count('paper')} 篇论文 <i></i> ${count('advisory')} 条修复公告` : '今日暂无新收录'}</p>
       <a class="open-issue" href="#daily">阅读日报${icon('right', 14)}</a>
      </div>
      ${controls()}
    </section>`;
}
const places = {
  fuji: { title: '富士山', place: '日本 · 河口湖', bearing: '35.522° N　138.768° E' },
  valley: { title: '优胜美地', place: '美国 · 加利福尼亚', bearing: '37.717° N　119.681° W' },
  sound: { title: '米尔福德峡湾', place: '新西兰 · 峡湾国家公园', bearing: '44.668° S　167.921° E' },
  daybreak: { title: '山湖晨光', place: '原创插画', bearing: '虚构景观' },
};
const $ = (s) => document.querySelector(s);
const choiceKey = 'infra-scenery',
  timeKey = 'infra-scenery-light',
  playKey = 'infra-scenery-pause';
const isSite = (value) => Object.hasOwn(places, value);
const getPlace = () => (isSite(localStorage.getItem(choiceKey)) ? localStorage.getItem(choiceKey) : 'fuji');
function photo(id, dark) {
  return '/assets/scenery/' + id + (dark && id !== 'daybreak' ? '-night' : '') + '.webp';
}
function choiceButton() {
  return `<button class="scene-pick" data-scene="choose" aria-haspopup="dialog" aria-controls="scene-picker">${icon('location', 15)}<span>${places[getPlace()].title}</span>${icon('down', 13)}</button>`;
}
function controls() {
  return `<div class="scene-controls">${choiceButton()}${button('expand', '展开风景', 'data-scene="expand" aria-haspopup="dialog"')}</div>`;
}
const scopeButtons = `<div class="view-controls">
 ${button('minus', '缩小风景', 'data-scene="out"')}<output aria-label="缩放比例">100%</output>${button('plus', '放大风景', 'data-scene="in"')}
 <i></i>${button('reset', '复位视角', 'data-scene="reset"')}${button('pause', '暂停风景', 'data-scene="pause"')}</div>`;
const defaultView = () => ({ yaw: 0, pitch: 0, zoom: 1, x: 0 });

export function mountScenery(login = false) {
  const host = login ? $('.auth-view') : $('.scenery');
  if (!host) return () => {};
  if (login) host.insertAdjacentHTML('beforeend', controls());
  const terrain = host.querySelector('.terrain');
  const glass = $('#landscape');
  const picker = $('#scene-picker');
  const controller = new AbortController();
  const on = (el, type, f, opts = {}) => el.addEventListener(type, f, { ...opts, signal: controller.signal });
  const options = Object.keys(places);
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  terrain.append(canvas);
  const placeholder = document.createComment('landscape');
  terrain.before(placeholder);
  let id = getPlace(),
    light = localStorage.getItem(timeKey) || 'auto',
    paused = localStorage.getItem(playKey) === '1';
  let renderer = null,
    loop = null,
    failed = false,
    loading = null,
    engine = null,
    loaded = '',
    elapsed = 0;
  const contacts = new Map();
  let view = defaultView();
  const dark = () =>
    light === 'auto' ? document.documentElement.dataset.theme === 'dark' : light === 'night';
  const simulated = () => id !== 'daybreak';
  const animate = () => rich() && !paused;
  const move = () => loaded === id && animate() && !contacts.size;
  function showPoster() {
    terrain.style.backgroundImage = 'url("' + photo(id, dark()) + '")';
    terrain.dataset.site = id;
    terrain.classList.toggle('shade', id === 'daybreak' && dark());
    terrain.dataset.state = simulated() ? 'poster' : 'illustration';
    terrain.classList.remove('is-ready');
  }
  function labels() {
    const p = places[id];
    for (const b of document.querySelectorAll('.scene-pick')) {
      b.querySelector('span').textContent = p.title;
      b.title = '选择风景 · ' + p.title;
      b.setAttribute('aria-label', p.title + '，选择风景');
    }
    if (glass.open) {
      const ready = loaded === id && terrain.dataset.state === '3d';
      glass.dataset.site = id;
      glass.querySelector('h2').textContent = p.title;
      glass.querySelector('.place-meta').textContent = p.place + '　' + p.bearing;
      glass.querySelector('.view-controls').hidden = !ready;
      glass.querySelector('output').textContent = Math.round(100 * view.zoom) + '%';
      const playback = glass.querySelector('[data-scene=pause]');
      const desc = animate() ? '暂停风景' : '播放风景';
      playback.setAttribute('aria-label', desc);
      playback.title = desc;
      playback.innerHTML = icon(animate() ? 'pause' : 'play', 15);
      playback.disabled = !rich();
      const caption = ready
        ? '拖动或按方向键调整视角 · 双击复位'
        : simulated()
          ? loading
            ? '正在加载地形…'
            : '静态地形预览'
          : '原创山湖插画';
      glass.querySelector('.scene-caption').textContent = caption;
      terrain.setAttribute(
        'aria-label',
        p.title + '，' + (ready ? '三维地形。拖动或按方向键调整视角，双指或加减键缩放。' : caption),
      );
      glass.querySelector('.attribution').hidden = !simulated();
      glass.classList.toggle('interactive', ready);
    }
  }
  function size() {
    if (!renderer || !terrain.clientWidth) return;
    const w = terrain.clientWidth,
      h = terrain.clientHeight;
    const scale = minScale(w, h);
    renderer.resize(Math.max(2, Math.round(w * scale)), Math.max(2, Math.round(h * scale)));
  }
  function minScale(w, h) {
    const budget = glass.open ? 2420000 : login ? 1360000 : 880000;
    return Math.min(2, Math.max(1.24, devicePixelRatio || 1), Math.sqrt(budget / (w * h)));
  }
  function fallback() {
    failed = true;
    loaded = '';
    contacts.clear();
    loading?.abort();
    loading = null;
    showPoster();
    labels();
    loop?.wake();
  }
  function draw(dt) {
    if (!renderer || loaded !== id || failed) return;
    if (animate()) elapsed += dt * 0.001;
    try {
      renderer.draw(elapsed, { ...view, portrait: login && !glass.open }, dark());
    } catch {
      fallback();
    }
  }
  function rendered(key) {
    if (key !== id || controller.signal.aborted || failed || terrain.dataset.state === '3d') return;
    terrain.dataset.state = '3d';
    terrain.classList.add('is-ready');
    labels();
  }
  async function load() {
    if (
      !simulated() ||
      failed ||
      loaded === id ||
      loading ||
      (!glass.open && (!rich() || navigator.connection?.saveData))
    )
      return;
    const task = (loading = new AbortController()),
      target = id;
    labels();
    try {
      if (!('DecompressionStream' in window) || !hasPageWebGL2()) throw Error('静态模式');
      engine = await import('./terrain.js');
      if (task.signal.aborted) return;
      // A missing mesh need not disable the other locations. Retain the
      // poster and allow a fresh request on the next explicit open or switch.
      const site = await engine.fetchSite(target, task.signal).catch(() => null);
      if (!site) return;
      if (task.signal.aborted || target !== id) return;
      renderer ||= engine.terrainSurface(canvas, rendered, fallback);
      renderer.setSite(site);
      loaded = target;
      loop.refresh();
    } catch {
      if (!task.signal.aborted) fallback();
    } finally {
      if (loading === task) loading = null;
      if (!task.signal.aborted) labels();
    }
  }
  function select(next) {
    if (!isSite(next) || id === next) return;
    loading?.abort();
    loading = null;
    id = next;
    elapsed = 0;
    view = defaultView();
    loaded = '';
    contacts.clear();
    localStorage.setItem(choiceKey, id);
    showPoster();
    labels();
    loop.refresh();
    load();
  }
  function choose(trigger) {
    picker.innerHTML = `<header><h2>选择风景</h2>${button('x', '关闭选择', 'data-scene="done"')}</header>
    <div class="scene-options">${options
      .map(
        (key) => `<button data-site-option="${key}" aria-pressed="${key === id}">
       <img alt="" width="150" height="86" src="${photo(key, dark())}"><span>${places[key].title}</span>${key === id ? icon('check', 15) : ''}
       </button>`,
      )
      .join('')}</div>
    <div class="scene-time" role="group" aria-label="场景光线">
    ${[
      ['auto', '跟随外观'],
      ['day', '日间'],
      ['night', '夜景'],
    ]
      .map(([k, t]) => `<button data-light-option="${k}" aria-pressed="${k === light}">${t}</button>`)
      .join('')}
    </div>
    <p>${simulated() ? '山形来自 Copernicus 高程数据。光照、植被和天气为模拟效果。' : '山湖晨光为原创插画，另三处可展开浏览三维地形。'}</p>`;
    picker.showModal();
    const where = trigger.getBoundingClientRect(),
      size = picker.getBoundingClientRect();
    let y = where.bottom + 7;
    if (y + size.height > innerHeight - 14) y = where.top - 9 - size.height;
    picker.style.top = clamp(y, 10, innerHeight - size.height - 10) + 'px';
    picker.style.left = clamp(where.right - size.width, 12, innerWidth - size.width - 12) + 'px';
    tween(
      picker,
      [
        { scale: '.96', opacity: 0.4 },
        { scale: '1', opacity: 1 },
      ],
      190,
    );
  }

  function expand() {
    if (glass.open) return;
    glass.innerHTML = `<header>${button('x', '关闭风景', 'data-scene="exit" autofocus')}<div class="scene-caption"></div>${choiceButton()}</header>
    <div class="scene-bottom"><div class="place"><h2></h2><div class="place-meta"></div></div>
       ${scopeButtons}
       <a class="attribution" href="/assets/scenery/NOTICE.txt" target="_blank" rel="noopener noreferrer">Copernicus DEM · 地形来源 ${icon('external', 13)}</a>
    </div>`;
    glass.prepend(terrain);
    glass.showModal();
    terrain.removeAttribute('aria-hidden');
    terrain.setAttribute('role', 'img');
    terrain.tabIndex = 0;
    terrain.focus({ preventScroll: true });
    document.body.classList.add('panoramic');
    labels();
    loop.refresh();
    load();
    tween(glass, [{ opacity: 0.6 }, { opacity: 1 }], 290);
  }
  function exit() {
    contacts.clear();
    if (glass.open) glass.close();
    if (!glass.contains(terrain)) return;
    document.body.classList.remove('panoramic');
    placeholder.after(terrain);
    terrain.setAttribute('aria-hidden', 'true');
    for (const key of ['aria-label', 'role', 'tabindex']) terrain.removeAttribute(key);
    glass.replaceChildren();
    view = defaultView();
    loop?.refresh();
  }
  function adjust(yaw = 0, pitch = 0, zoom = 1) {
    if (!engine || loaded !== id) return;
    view = engine.cropView({
      ...view,
      yaw: view.yaw + yaw,
      pitch: view.pitch + pitch,
      zoom: view.zoom * zoom,
      x: view.x + yaw * 0.18,
    });
    loop.paint();
    if (zoom !== 1) glass.querySelector('output').textContent = Math.round(100 * view.zoom) + '%';
  }
  const reset = () => {
    view = defaultView();
    loop.paint();
    labels();
  };
  on(glass, 'close', exit);
  on(picker, 'click', (e) => {
    if (e.target !== picker) return;
    const r = picker.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      picker.close();
  });
  on(document, 'click', (e) => {
    const b = e.target.closest('[data-scene],[data-site-option],[data-light-option]');
    if (!b) return;
    const { scene, siteOption, lightOption } = b.dataset;
    if (siteOption) {
      picker.close();
      select(siteOption);
      return;
    }
    if (lightOption) {
      light = lightOption;
      localStorage.setItem(timeKey, light);
      if (loaded !== id) showPoster();
      loop.refresh();
      for (const el of picker.querySelectorAll('[data-light-option]'))
        el.setAttribute('aria-pressed', String(el === b));
      for (const el of picker.querySelectorAll('[data-site-option]'))
        el.querySelector('img').src = photo(el.dataset.siteOption, dark());
    }
    if (scene === 'choose') choose(b);
    if (scene === 'expand') expand();
    if (scene === 'exit') exit();
    if (scene === 'done') picker.close();
    if (scene === 'in') adjust(0, 0, 1.16);
    if (scene === 'out') adjust(0, 0, 1 / 1.16);
    if (scene === 'reset') reset();
    if (scene === 'pause') {
      paused = !paused;
      localStorage.setItem(playKey, paused ? '1' : '0');
      labels();
      loop.wake();
    }
  });
  on(window, 'resize', () => {
    if (picker.open) picker.close();
  });
  on(terrain, 'pointerdown', (e) => {
    if (!glass.open || loaded !== id || e.button !== 0 || contacts.size >= 2) return;
    terrain.setPointerCapture(e.pointerId);
    contacts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    loop.wake();
  });
  const span = () => {
    const [a, b] = contacts.values();
    return Math.max(12, Math.hypot(a.x - b.x, a.y - b.y));
  };
  on(terrain, 'pointermove', (e) => {
    const point = contacts.get(e.pointerId);
    if (!point) return;
    const distance = contacts.size === 2 ? span() : 0;
    const dx = point.x - e.clientX,
      dy = e.clientY - point.y;
    point.x = e.clientX;
    point.y = e.clientY;
    if (distance) {
      adjust(0, 0, span() / distance);
    } else {
      const gain = 29 / (Math.max(640, terrain.clientWidth) * view.zoom);
      adjust(dx * gain, dy * gain);
    }
  });
  const release = (e) => {
    if (contacts.delete(e.pointerId)) loop.wake();
  };
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) on(terrain, event, release);
  // A fast camera drag can otherwise start an invisible fling in Chromium,
  // which swallows the next tap on the close or zoom controls.
  on(
    terrain,
    'touchmove',
    (e) => {
      if (glass.open && loaded === id && e.cancelable) e.preventDefault();
    },
    { passive: false },
  );
  on(terrain, 'dblclick', () => {
    if (glass.open) reset();
  });
  on(
    terrain,
    'wheel',
    (e) => {
      if (!glass.open || e.ctrlKey) return;
      e.preventDefault();
      adjust(0, 0, Math.exp(-clamp(e.deltaY, -120, 120) * 0.00125));
    },
    { passive: false },
  );
  on(glass, 'keydown', (e) => {
    if (picker.open || e.metaKey || e.ctrlKey || e.altKey) return;
    const actions = {
      ArrowLeft: [-1],
      ArrowRight: [1],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
      '+': [0, 0, 1.12],
      '=': [0, 0, 1.12],
      '-': [0, 0, 0.89],
    };
    if (e.key === '0') reset();
    if (Object.hasOwn(actions, e.key)) {
      e.preventDefault();
      adjust(...actions[e.key]);
    }
  });
  on(canvas, 'webglcontextlost', (e) => {
    e.preventDefault();
    if (!controller.signal.aborted) fallback();
  });
  on(window, 'reader-motion', () => {
    labels();
    loop?.refresh();
    load();
  });
  on(window, 'storage', (e) => {
    if (e.key === choiceKey) select(getPlace());
    if (e.key === playKey) {
      paused = e.newValue === '1';
      labels();
      loop.wake();
    }
    if (e.key === timeKey) {
      light = e.newValue || 'auto';
      if (loaded !== id) showPoster();
      loop.refresh();
    }
  });
  const observer = new MutationObserver(() => {
    if (loaded !== id) showPoster();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  labels();
  showPoster();
  loop = viewport(terrain, draw, {
    active: move,
    fps: () => (glass.open ? 18 : login ? 12 : 15),
    resize: size,
  });
  load();
  return () => {
    controller.abort();
    loading?.abort();
    observer.disconnect();
    if (picker.open) picker.close();
    exit();
    loop.disconnect();
    renderer?.dispose();
    canvas.remove();
    placeholder.remove();
  };
}
