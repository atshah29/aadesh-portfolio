import { gsap } from 'gsap';

export function initNavigationDock() {
  const dock = document.querySelector('[data-dock]');
  if (!dock) return;
  const links = [...dock.querySelectorAll('[data-nav-section]')];
  const selection = dock.querySelector('[data-dock-selection]');
  const progress = dock.querySelector('[data-dock-progress]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const sections = links.map(link => document.getElementById(link.dataset.navSection));
  const setProgress = gsap.quickSetter(progress, 'scaleX');
  let active = -2;
  let frame = 0;
  function update() {
    frame = 0;
    if (document.body.classList.contains('reader-open')) return;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const fraction = gsap.utils.clamp(0, 1, scrollY / max);
    setProgress(fraction);
    const focus = innerHeight * .4;
    let index = -1;
    sections.forEach((section, i) => { if (section && section.getBoundingClientRect().top <= focus) index = i; });
    if (fraction > .995 && sections[3]) index = 3;
    if (location.pathname.startsWith('/projects/')) index = 1;
    if (index !== active) {
      links.forEach((link, i) => { if (i === index) link.setAttribute('aria-current', 'location'); else link.removeAttribute('aria-current'); });
      selection.style.opacity = index < 0 ? '0' : '1';
    }
    if (index >= 0 && index !== active) {
      const link = links[index];
      selection.style.width = `${link.offsetWidth}px`;
      gsap.to(selection, { x: link.offsetLeft, duration: reduce.matches || active === -2 ? 0 : .24, ease: 'power3.out', overwrite: true });
    }
    active = index;
  }
  function queue() { if (!frame) frame = requestAnimationFrame(update); }
  // Icons carry the small dock response; labels and hit areas never move.
  links.forEach(link => {
    const icon = link.querySelector('svg');
    link.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && fine.matches && !reduce.matches) gsap.to(icon, { y: -3, scale: 1.12, duration: .2, ease: 'power3.out', overwrite: true });
    });
    link.addEventListener('pointerleave', () => gsap.to(icon, { y: 0, scale: 1, duration: reduce.matches ? 0 : .16, overwrite: true }));
  });
  window.addEventListener('scroll', queue, { passive: true });
  const resize = () => { active = -2; queue(); };
  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('portfolio:layout-change', queue);
  document.addEventListener('portfolio:reader', queue);
  const observer = new ResizeObserver(resize);
  observer.observe(document.body);
  observer.observe(dock);
  document.fonts.ready.then(queue);
  queue();
}
