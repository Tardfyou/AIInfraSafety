(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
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
    // A broken module dependency can prevent the main script from running at all.
    let interrupted = false;
    window.addEventListener(
      'error',
      (e) => {
        if (e.target?.matches?.('link[rel=stylesheet]')) {
          const css = e.target;
          if (!css.dataset.retried) {
            css.dataset.retried = '1';
            setTimeout(() => {
              css.href = new URL(css.href).pathname + '?retry=1';
            }, 350);
          }
          return;
        }
        if (interrupted || !e.target?.matches?.('script[type=module]')) return;
        interrupted = true;
        setTimeout(() => {
          const status = document.querySelector('#content .loading span');
          if (!status) return;
          const now = Date.now(),
            key = 'infra-boot-retry';
          if (navigator.onLine && now - Number(sessionStorage.getItem(key)) > 30000) {
            status.textContent = '连接中断，正在重试…';
            sessionStorage.setItem(key, String(now));
            location.reload();
          } else status.textContent = '部分页面文件加载失败。请检查网络后重试。';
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
