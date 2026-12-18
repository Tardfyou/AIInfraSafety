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
