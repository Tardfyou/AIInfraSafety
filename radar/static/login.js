// The sign-in link and setup form remain native HTML even with scripting disabled.
import { mountScenery } from './landscape.js';
import { icon } from './icons.js';
import { instrument } from './models.js';
import { reduced, tween, switchTheme } from './motion.js';

const $ = (s) => document.querySelector(s);
const canvas = $('.specimen canvas');
const motion = $('.auth-motion');
const theme = $('.auth-theme');
const art = $('.auth-art');
sessionStorage.removeItem('infra-login-retry');
const graphics = !!canvas.getContext('2d');
function update() {
  const dark = document.documentElement.dataset.theme === 'dark';
  theme.innerHTML = icon(dark ? 'sun' : 'moon', 19);
  theme.title = dark ? '切换到浅色' : '切换到深色';
  theme.hidden = false;
  motion.innerHTML = icon(reduced() ? 'play' : 'pause', 16);
  motion.title = reduced() ? '开启动效' : '暂停动效';
  motion.setAttribute('aria-label', motion.title);
  motion.hidden = !graphics || matchMedia('(prefers-reduced-motion: reduce)').matches;
}
theme.onclick = () =>
  switchTheme(() => {
    window.setAppearance(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    update();
  }, theme);
motion.onclick = () => {
  if (!reduced()) localStorage.setItem('infra-motion-last', localStorage.getItem('infra-motion') || 'auto');
  window.setMotion(reduced() ? localStorage.getItem('infra-motion-last') || 'auto' : 'still');
};
update();
mountScenery(true);
window.addEventListener('reader-motion', update);
if (graphics) {
  instrument(canvas);
  art.classList.add('rendered');
  $('.art-choices').hidden = false;
  $('#art-hint').textContent = '模型训练、推理服务与供应链';
  const choices = document.querySelectorAll('[data-illustration]');
  for (const option of choices) {
    option.onclick = () => {
      const selection = option.dataset.illustration;
      if (selection === art.dataset.subject) return;
      for (const control of choices) control.setAttribute('aria-pressed', control === option);
      art.dataset.subject = selection;
      canvas.dispatchEvent(new CustomEvent('studio-model', { detail: selection }));
      const hint = $('#art-hint');
      hint.textContent =
        selection === 'infra' ? '模型训练、推理服务与供应链' : '工具调用、权限控制与行为评估';
      tween(hint, [
        { opacity: 0.2, transform: 'translateY(4px)' },
        { opacity: 1, transform: 'none' },
      ]);
    };
  }
}
tween(
  $('.identity-page'),
  [
    { opacity: 0.18, transform: 'translateY(10px) scale(.992)' },
    { opacity: 1, transform: 'none' },
  ],
  480,
);
