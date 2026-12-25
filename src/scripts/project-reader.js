import { gsap } from 'gsap';
import { transitionView } from './view-transition';

export function initProjectReader({ lock, unlock }) {
  const reader = document.querySelector('[data-project-reader]');
  const content = reader?.querySelector('[data-reader-content]');
  const closeButton = reader?.querySelector('[data-reader-close]');
  const projects = [...document.querySelectorAll('.project-list > .project')];
  if (!reader || !projects.length) return { handleHash: () => false };
  const toolbar = reader.querySelector('.reader-toolbar');
  const outline = reader.querySelector('[data-reader-outline]');
  const picker = reader.querySelector('[data-reader-sections]');
  const arrows = [...reader.querySelectorAll('[data-reader-direction]')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let active = null;
  let origin = null;
  let destination = null;
  let revision = 0;
  let closePending = false;
  let restoring = false;
  let closeImmediately = true;
  let sections = [];
  let sectionFrame = 0;
  let choosingSection = false;
  let activeSection = -1;

  function measureReader() {
    if (!reader.open) return;
    const bounds = reader.getBoundingClientRect();
    for (const key of ['left', 'top', 'width', 'height']) reader.style.setProperty(`--reader-${key}`, `${bounds[key]}px`);
    reader.style.setProperty('--reader-toolbar-height', `${toolbar.offsetHeight}px`);
    queueSections();
  }
  const resize = new ResizeObserver(measureReader);
  resize.observe(reader);
  resize.observe(toolbar);
  window.addEventListener('resize', measureReader, { passive: true });

  function sharedNames(article, enabled) {
    ['.project-surface', '.project-thumb', '.project-preview h3'].forEach((selector, i) => {
      article.querySelector(selector).style.viewTransitionName = enabled ? `project-${i}` : '';
    });
  }
  function updateSections() {
    sectionFrame = 0;
    if (!reader.open || !sections.length) return;
    const edge = toolbar.getBoundingClientRect().bottom + 32;
    let index = 0;
    sections.forEach((section, i) => { if (section.target.getBoundingClientRect().top <= edge) index = i; });
    if (reader.scrollTop + reader.clientHeight >= reader.scrollHeight - 2) index = sections.length - 1;
    if (index !== activeSection) {
      sections.forEach((section, i) => {
        if (i === index) section.link.setAttribute('aria-current', 'location');
        else section.link.removeAttribute('aria-current');
      });
      activeSection = index;
    }
    // Do not change a native select while its user is choosing an option.
    if (!choosingSection && picker.value !== String(index)) picker.value = String(index);
  }
  function queueSections() { if (!sectionFrame) sectionFrame = requestAnimationFrame(updateSections); }
  function buildSections(article) {
    choosingSection = false;
    activeSection = -1;
    outline.replaceChildren();
    picker.replaceChildren();
    const targets = [article.querySelector('summary'), ...article.querySelectorAll('.case-content h2[id]')];
    sections = targets.map((target, i) => {
      const label = i ? target.textContent : 'Overview';
      const link = document.createElement('a');
      link.href = `#${i ? target.id : article.id}`;
      link.dataset.readerSection = String(i);
      link.textContent = label;
      outline.append(link);
      picker.add(new Option(label, String(i)));
      return { target, link };
    });
    picker.value = '0';
    queueSections();
  }
  function jumpToSection(index, keyboard = false) {
    const target = sections[index]?.target;
    if (!target) return;
    const top = index === 0 ? 0 : reader.scrollTop + target.getBoundingClientRect().top - reader.getBoundingClientRect().top - toolbar.offsetHeight - 24;
    reader.scrollTo({ top, behavior: keyboard || reduce.matches ? 'instant' : 'smooth' });
    if (keyboard) {
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
  }
  picker.addEventListener('pointerdown', () => { choosingSection = true; });
  picker.addEventListener('change', () => { choosingSection = false; jumpToSection(Number(picker.value)); });
  picker.addEventListener('blur', () => { choosingSection = false; queueSections(); });
  picker.addEventListener('keydown', event => { if (event.key === 'Escape') { choosingSection = false; queueSections(); } });
  reader.addEventListener('scroll', queueSections, { passive: true });

  function makeRecord(article) {
    const details = article.querySelector('.project-disclosure');
    const summary = details.querySelector('summary');
    const placeholder = document.createElement('div');
    placeholder.className = 'project-placeholder';
    placeholder.style.height = `${article.getBoundingClientRect().height}px`;
    placeholder.setAttribute('aria-hidden', 'true');
    return { article, details, summary, placeholder };
  }
  function mount(record) {
    const { article, details, summary, placeholder } = record;
    // A project reached through Next may not have entered the page viewport yet.
    gsap.getTweensOf(article).forEach(tween => { tween.scrollTrigger?.kill(); tween.kill(); });
    gsap.set(article, { clearProps: 'opacity,transform' });
    article.replaceWith(placeholder);
    content.append(article);
    details.open = true;
    details.dataset.expanded = 'true';
    summary.tabIndex = -1;
    summary.setAttribute('aria-disabled', 'true');
    article.dataset.readerActive = '';
    const title = article.querySelector('h3').textContent;
    const index = projects.indexOf(article);
    reader.setAttribute('aria-label', `${title} — project details`);
    reader.querySelector('[data-reader-position]').textContent = `${index + 1} of ${projects.length}`;
    // aria-disabled keeps the last pressed arrow focused at the list boundary.
    arrows.forEach(button => button.setAttribute('aria-disabled', String(index + Number(button.dataset.readerDirection) < 0 || index + Number(button.dataset.readerDirection) >= projects.length)));
    buildSections(article);
    reader.scrollTop = 0;
    window.umami?.track('project_expand', { project: details.dataset.project });
  }
  function restore(record, clearNames = true) {
    record.details.open = false;
    record.details.dataset.expanded = 'false';
    record.summary.removeAttribute('tabindex');
    record.summary.removeAttribute('aria-disabled');
    delete record.article.dataset.readerActive;
    if (record.placeholder.isConnected) record.placeholder.replaceWith(record.article);
    if (clearNames) sharedNames(record.article, false);
  }
  function open(article, { push = true, immediate = false, trigger = null } = {}) {
    if (active) return;
    const record = makeRecord(article);
    const previous = !push && history.state;
    origin = {
      article: projects.find(project => project.id === previous?.portfolioOrigin) || article,
      trigger: trigger || (previous?.portfolioTrigger && document.getElementById(previous.portfolioTrigger)),
      y: scrollY,
    };
    active = record;
    destination = article;
    closePending = false;
    const ownRevision = ++revision;
    sharedNames(article, !origin.trigger);
    if (push) history.pushState({ portfolioReader: record.details.dataset.project, portfolioReturn: location.href, portfolioOrigin: article.id, portfolioTrigger: trigger?.id }, '', `#${article.id}`);
    transitionView(() => {
      if (revision !== ownRevision) return;
      mount(record);
      lock();
      document.body.style.top = `-${origin.y}px`;
      document.body.classList.add('reader-open');
      reader.showModal();
      measureReader();
      closeButton.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent('portfolio:reader', { detail: { open: true } }));
    }, 'project', immediate).finally(() => sharedNames(article, false));
  }
  function switchProject(article, { immediate = false, replace = true } = {}) {
    if (!active || closePending || article === destination) return;
    const direction = Math.sign(projects.indexOf(article) - projects.indexOf(destination));
    destination = article;
    const ownRevision = ++revision;
    if (replace) history.replaceState({ ...history.state, portfolioReader: article.querySelector('details').dataset.project }, '', `#${article.id}`);
    // Finish any whole-view snapshot first; only the reading surface slides.
    transitionView(() => {
      if (!active || revision !== ownRevision) return;
      gsap.killTweensOf(content);
      gsap.set(content, { clearProps: 'opacity,transform' });
      document.querySelector('.image-viewer[open]')?.close();
      const focusWasInContent = content.contains(document.activeElement);
      restore(active);
      active = makeRecord(article);
      mount(active);
      if (focusWasInContent) closeButton.focus({ preventScroll: true });
      reader.querySelector('[data-reader-announcement]').textContent = article.querySelector('h3').textContent;
      if (!immediate && !reduce.matches) gsap.fromTo(content, { x: direction * 16, opacity: .65 }, { x: 0, opacity: 1, duration: .24, ease: 'power2.out', clearProps: 'opacity,transform' });
    }, 'project', true);
  }
  function close(immediate = false) {
    if (!active) return;
    const record = active;
    const returnTo = origin;
    active = null;
    destination = null;
    closePending = false;
    restoring = true;
    const ownRevision = ++revision;
    // Returning to a different source card uses a fade, not a mismatched image morph.
    sharedNames(record.article, !returnTo.trigger && record.article === returnTo.article);
    const restorePosition = () => {
      window.scrollTo({ top: returnTo.y, behavior: 'instant' });
      // Forward navigation may reopen a project after the carousel has advanced.
      const trigger = returnTo.trigger?.closest('[inert]')
        ? document.querySelector('[data-feature-select][aria-pressed="true"]')
        : returnTo.trigger;
      (trigger || returnTo.article.querySelector('summary')).focus({ preventScroll: true });
    };
    transitionView(() => {
      gsap.killTweensOf(content);
      gsap.set(content, { clearProps: 'opacity,transform' });
      document.querySelector('.image-viewer[open]')?.close();
      reader.close();
      restore(record, false);
      document.body.classList.remove('reader-open');
      document.body.style.top = '';
      restorePosition();
      unlock();
      document.dispatchEvent(new CustomEvent('portfolio:reader', { detail: { open: false } }));
      document.dispatchEvent(new CustomEvent('portfolio:layout-change'));
      // Native hash-history restoration runs after popstate and can override both.
      requestAnimationFrame(() => {
        if (revision !== ownRevision || active) return;
        restorePosition();
      });
      setTimeout(() => { restoring = false; }, 160);
    }, 'project', immediate).finally(() => sharedNames(record.article, false));
  }
  function requestClose(immediate = false) {
    if (!active || closePending) return;
    if (history.state?.portfolioReader === destination.querySelector('details').dataset.project && history.state.portfolioReturn) {
      closePending = true;
      closeImmediately = immediate;
      history.back();
    } else {
      history.replaceState(null, '', '#projects');
      close(immediate);
    }
  }
  function handleHash(immediate = false) {
    const article = projects.find(project => `#${project.id}` === location.hash);
    if (article) {
      if (!active) open(article, { push: false, immediate });
      else switchProject(article, { immediate, replace: false });
      return true;
    }
    if (active) { close(immediate); return true; }
    return restoring;
  }
  // Keep reader navigation out of the page's anchor/disclosure handler.
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const trigger = event.target.closest('a[data-open-project]');
    if (trigger && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0) {
      const article = projects.find(project => project.id === `project-${trigger.dataset.openProject}`);
      if (article) {
        event.preventDefault(); event.stopImmediatePropagation();
        open(article, { trigger, immediate: event.detail === 0 });
        return;
      }
    }
    const summary = event.target.closest('.project-disclosure > summary');
    if (summary) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (!reader.contains(summary)) open(summary.closest('.project'), { immediate: event.detail === 0 });
      return;
    }
    if (!reader.contains(event.target)) return;
    const control = event.target.closest('[data-reader-direction], [data-reader-section], [data-close-disclosure], [data-reader-close]');
    if (control) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (control.hasAttribute('data-reader-direction')) {
        const article = projects[projects.indexOf(destination) + Number(control.dataset.readerDirection)];
        if (article) switchProject(article, { immediate: event.detail === 0 });
      } else if (control.hasAttribute('data-reader-section')) jumpToSection(Number(control.dataset.readerSection), event.detail === 0);
      else requestClose(event.detail === 0);
      return;
    }
    const anchor = event.target.closest('a[href^="#"]');
    if (anchor) {
      const index = sections.findIndex(section => `#${section.target.id}` === anchor.getAttribute('href'));
      if (index >= 0) { event.preventDefault(); event.stopImmediatePropagation(); jumpToSection(index, event.detail === 0); }
    }
  }, true);
  let backdropDown = false;
  reader.addEventListener('pointerdown', event => {
    backdropDown = event.target === reader;
    if (event.target !== picker) choosingSection = false;
  });
  reader.addEventListener('click', event => { if (backdropDown && event.target === reader) requestClose(); backdropDown = false; });
  reader.addEventListener('cancel', event => { event.preventDefault(); requestClose(true); });
  window.addEventListener('popstate', () => handleHash(closePending ? closeImmediately : true));
  return { handleHash };
}
