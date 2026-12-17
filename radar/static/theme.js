(() => {
  const system = matchMedia('(prefers-color-scheme: dark)');
  function apply() {
    const pref = localStorage.getItem('infra-theme') || 'system';
    document.documentElement.dataset.theme = pref === 'system' ? (system.matches ? 'dark' : 'light') : pref;
  }
  apply();
  system.addEventListener('change', apply);
  window.setAppearance = (mode) => {
    localStorage.setItem('infra-theme', mode);
    apply();
  };
})();
