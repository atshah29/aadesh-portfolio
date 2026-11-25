import { gsap } from 'gsap';

export function initNavigationDock() {
  const dock = document.querySelector('[data-dock]');
  if (!dock) return;
  const links = [...dock.querySelectorAll('[data-nav-section]')];
  const selection = dock.querySelector('[data-dock-selection]');
  const progress = dock.querySelector('[data-dock-progress]');
  const menu = dock.querySelector('[data-dock-menu]');
  const items = dock.querySelector('.dock-items');
  const menuLabel = dock.querySelector('[data-dock-label]');
  const menuHint = dock.querySelector('.dock-menu-hint');
  const hero = document.querySelector('.hero');
  const small = matchMedia('(max-width: 640px)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const sections = links.map(link => document.getElementById(link.dataset.navSection));
  const setProgress = gsap.quickSetter(progress, 'scaleX');
  let active = -2;
  let frame = 0;
  let expandedAt = null;
  let keyboardFocus = false;
  let compact = false;
  function updateCompact(index) {
    const pastHero = !hero || hero.getBoundingClientRect().bottom <= 96;
    const hideMenu = !small.matches || !pastHero;
    if (menu.hidden !== hideMenu) menu.hidden = hideMenu;
    if (!small.matches || !pastHero) expandedAt = null;
    if (expandedAt !== null && Math.abs(scrollY - expandedAt) > 64 && !(keyboardFocus && dock.contains(document.activeElement))) expandedAt = null;
    const next = small.matches && pastHero && expandedAt === null && !(keyboardFocus && dock.contains(document.activeElement));
    const label = index >= 0 ? links[index].textContent.trim() : 'Navigation';
    const hint = next ? 'Menu' : 'Close';
    if (menuLabel.textContent !== label) menuLabel.textContent = label;
    if (menuHint.textContent !== hint) menuHint.textContent = hint;
    if (menu.getAttribute('aria-expanded') !== String(!next)) menu.setAttribute('aria-expanded', String(!next));
    if (next === compact) return;
    compact = next;
    dock.dataset.compact = String(compact);
    items.hidden = compact;
    // The compact button remains reachable; hidden links leave the tab order.
    if (compact && items.contains(document.activeElement)) menu.focus({ preventScroll: true });
    gsap.killTweensOf(items);
    gsap.set(items, { clearProps: 'opacity,transform' });
    if (!compact && !reduce.matches) gsap.fromTo(items, { opacity: .5, y: 5 }, { opacity: 1, y: 0, duration: .18, ease: 'power2.out', clearProps: 'opacity,transform' });
    active = -2;
  }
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
    updateCompact(index);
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
  menu.addEventListener('click', () => {
    if (compact) expandedAt = scrollY;
    else { expandedAt = null; keyboardFocus = false; }
    queue();
  });
  dock.addEventListener('keydown', event => {
    if (event.key === 'Escape' && small.matches && !menu.hidden) {
      expandedAt = null;
      keyboardFocus = false;
      menu.focus({ preventScroll: true });
      queue();
    }
  });
  document.addEventListener('keydown', event => { if (event.key === 'Tab') keyboardFocus = true; });
  document.addEventListener('pointerdown', () => { keyboardFocus = false; }, { passive: true });
  dock.addEventListener('focusout', () => requestAnimationFrame(queue));
  links.forEach(link => link.addEventListener('click', () => { expandedAt = null; queue(); }));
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
  small.addEventListener('change', resize);
  document.addEventListener('portfolio:layout-change', queue);
  document.addEventListener('portfolio:reader', queue);
  const observer = new ResizeObserver(resize);
  observer.observe(document.body);
  observer.observe(dock);
  document.fonts.ready.then(queue);
  queue();
}
