(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function motion() {
    const pref = localStorage.getItem('infra-motion') || 'auto';
    const limited =
      navigator.connection?.saveData || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
    const mode =
      reduced.matches || pref === 'still'
        ? 'still'
        : pref === 'light' || (pref === 'auto' && limited)
          ? 'light'
          : 'full';
    const root = document.documentElement;
    if (root.dataset.motion === mode) return;
    root.dataset.motion = mode;
    if (mode === 'still') {
      document.getAnimations?.().forEach((a) => a.cancel());
    }
    window.dispatchEvent(new CustomEvent('reader-motion', { detail: mode }));
  }
  motion();
  reduced.addEventListener('change', motion);
  window.addEventListener('storage', (e) => {
    if (e.key === 'infra-motion') motion();
  });
  window.setMotion = (value) => {
    if (!['auto', 'full', 'light', 'still'].includes(value)) return;
    localStorage.setItem('infra-motion', value);
    motion();
  };
  // Both the login form and the library can retry a missing style independently.
  window.addEventListener(
    'error',
    (event) => {
      const css = event.target;
      if (!css?.matches?.('link[rel=stylesheet]') || css.dataset.retried) return;
      css.dataset.retried = '1';
      const retry = () => {
        css.href = new URL(css.href).pathname + '?retry=1';
      };
      if (navigator.onLine) setTimeout(retry, 350);
      else window.addEventListener('online', retry, { once: true });
    },
    true,
  );
  // Keep a local fragment through a login round trip. Never pass it to the provider.
  const key = 'infra-resume';
  if (
    location.pathname === '/auth/login' &&
    /^#[a-z]+(?:\?|$)/.test(location.hash) &&
    location.hash.length < 2000
  ) {
    sessionStorage.setItem(key, Date.now() + ' ' + location.hash);
    history.replaceState(null, '', location.pathname + location.search);
  } else if (location.pathname === '/' || location.pathname === '/zh') {
    const [saved, hash] = (sessionStorage.getItem(key) || '').split(' ');
    sessionStorage.removeItem(key);
    if (!location.hash && Date.now() - Number(saved) < 600000 && /^#[a-z]+(?:\?|$)/.test(hash))
      history.replaceState(null, '', hash);
  }
  // The registration form has its own one-time state. Never reload that flow.
  const signin = location.pathname === '/auth/login';
  if (signin || location.pathname === '/' || location.pathname === '/zh') {
    // A broken module dependency can prevent the main script from running at all.
    let interrupted = false;
    window.addEventListener(
      'error',
      (e) => {
        if (interrupted || !e.target?.matches?.('script[type=module]')) return;
        interrupted = true;
        setTimeout(() => {
          const status = document.querySelector('#content .loading span');
          if (!status && !signin) return;
          const now = Date.now(),
            key = signin ? 'infra-login-retry' : 'infra-boot-retry';
          const retry = () => {
            if (now - Number(sessionStorage.getItem(key)) > 30000) {
              if (status) status.textContent = '连接中断，正在重试…';
              sessionStorage.setItem(key, String(Date.now()));
              location.reload();
            } else if (status) status.textContent = '部分页面文件加载失败。请检查网络后重试。';
          };
          if (navigator.onLine) retry();
          else {
            if (status) status.textContent = '网络已中断，恢复后会重试。';
            window.addEventListener('online', retry, { once: true });
          }
        }, 350);
      },
      true,
    );
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-retry]')) {
        e.preventDefault();
        location.reload();
      }
    });
  }
  function apply() {
    const pref = localStorage.getItem('infra-theme') || 'system';
    document.documentElement.dataset.theme = pref === 'system' ? (system.matches ? 'dark' : 'light') : pref;
    for (const key of ['size', 'density', 'language'])
      document.documentElement.dataset[key] = localStorage.getItem('infra-' + key) || '';
  }
  apply();
  system.addEventListener('change', apply);
  window.setAppearance = (mode) => {
    localStorage.setItem('infra-theme', mode);
    apply();
  };
})();
