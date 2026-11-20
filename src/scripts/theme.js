import { transitionView } from './view-transition';

export function initTheme() {
  const root = document.documentElement;
  const controls = [...document.querySelectorAll('[data-theme-toggle]')];
  const system = matchMedia('(prefers-color-scheme: light)');
  let explicit;
  try { explicit = localStorage.getItem('portfolio-theme'); } catch {}
  let selected = root.dataset.theme || 'dark';

  function apply(theme) {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = theme === 'light' ? '#f5f4ee' : '#0d171c';
    controls.forEach(button => {
      const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`;
      button.setAttribute('aria-label', label);
      button.title = label;
      button.hidden = false;
    });
    document.dispatchEvent(new CustomEvent('portfolio:theme', { detail: { theme } }));
  }
  controls.forEach(button => button.addEventListener('click', event => {
    selected = selected === 'dark' ? 'light' : 'dark';
    const theme = selected;
    explicit = theme;
    try { localStorage.setItem('portfolio-theme', theme); } catch {}
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    transitionView(() => apply(theme), 'theme', event.detail === 0, () => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, {
        duration: 420, easing: 'cubic-bezier(.23,1,.32,1)', pseudoElement: '::view-transition-new(root)',
      });
    });
  }));
  system.addEventListener('change', () => {
    if (explicit === 'light' || explicit === 'dark') return;
    selected = system.matches ? 'light' : 'dark';
    apply(selected);
  });
  window.addEventListener('storage', event => {
    if (event.key !== 'portfolio-theme' && event.key !== null) return;
    explicit = event.newValue;
    selected = explicit === 'light' || explicit === 'dark' ? explicit : system.matches ? 'light' : 'dark';
    apply(selected);
  });
  apply(selected);
}
