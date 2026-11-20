import { transitionView } from './view-transition';

export function initProjectReader({ lock, unlock }) {
  const reader = document.querySelector('[data-project-reader]');
  const content = reader?.querySelector('[data-reader-content]');
  const closeButton = reader?.querySelector('[data-reader-close]');
  const projects = [...document.querySelectorAll('.project-list > .project')];
  if (!reader || !projects.length) return { handleHash: () => false };
  let active = null;
  let revision = 0;
  let closePending = false;
  let restoring = false;
  let closeImmediately = true;

  function measureReader() {
    if (!reader.open) return;
    const bounds = reader.getBoundingClientRect();
    for (const key of ['left', 'top', 'width', 'height']) reader.style.setProperty(`--reader-${key}`, `${bounds[key]}px`);
  }
  const resize = new ResizeObserver(measureReader);
  resize.observe(reader);
  window.addEventListener('resize', measureReader, { passive: true });

  function sharedNames(article, enabled) {
    ['.project-surface', '.project-thumb', '.project-preview h3'].forEach((selector, i) => {
      article.querySelector(selector).style.viewTransitionName = enabled ? `project-${i}` : '';
    });
  }
  function open(article, { push = true, immediate = false } = {}) {
    if (active) return;
    const details = article.querySelector('.project-disclosure');
    const summary = details.querySelector('summary');
    const placeholder = document.createElement('div');
    placeholder.className = 'project-placeholder';
    placeholder.style.height = `${article.getBoundingClientRect().height}px`;
    placeholder.setAttribute('aria-hidden', 'true');
    const slug = details.dataset.project;
    const record = { article, details, summary, placeholder, y: scrollY, returnUrl: location.href };
    active = record;
    closePending = false;
    const ownRevision = ++revision;
    sharedNames(article, true);
    if (push) history.pushState({ ...history.state, portfolioReader: slug, portfolioReturn: location.href }, '', `#project-${slug}`);
    transitionView(() => {
      article.replaceWith(placeholder);
      content.append(article);
      details.open = true;
      details.dataset.expanded = 'true';
      summary.tabIndex = -1;
      summary.setAttribute('aria-disabled', 'true');
      article.dataset.readerActive = '';
      reader.setAttribute('aria-label', `${article.querySelector('h3').textContent} — project details`);
      reader.querySelector('[data-reader-position]').textContent = `${String(projects.indexOf(article) + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')} — Selected work`;
      lock();
      document.body.style.top = `-${record.y}px`;
      document.body.classList.add('reader-open');
      reader.showModal();
      measureReader();
      reader.scrollTop = 0;
      closeButton.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent('portfolio:reader', { detail: { open: true } }));
    }, 'project', immediate).finally(() => {
      if (revision === ownRevision) sharedNames(article, false);
    });
    window.umami?.track('project_expand', { project: slug });
  }
  function close(immediate = false) {
    if (!active) return;
    const record = active;
    active = null;
    closePending = false;
    restoring = true;
    const ownRevision = ++revision;
    sharedNames(record.article, true);
    transitionView(() => {
      document.querySelector('.image-viewer[open]')?.close();
      reader.close();
      record.details.open = false;
      record.details.dataset.expanded = 'false';
      record.summary.removeAttribute('tabindex');
      record.summary.removeAttribute('aria-disabled');
      delete record.article.dataset.readerActive;
      record.placeholder.replaceWith(record.article);
      document.body.classList.remove('reader-open');
      document.body.style.top = '';
      window.scrollTo({ top: record.y, behavior: 'instant' });
      unlock();
      record.summary.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent('portfolio:reader', { detail: { open: false } }));
      document.dispatchEvent(new CustomEvent('portfolio:layout-change'));
      setTimeout(() => { restoring = false; }, 160);
    }, 'project', immediate).finally(() => {
      if (revision === ownRevision) sharedNames(record.article, false);
    });
  }
  function requestClose(immediate = false) {
    if (!active || closePending) return;
    if (history.state?.portfolioReader === active.details.dataset.project && history.state.portfolioReturn) {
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
      return true;
    }
    if (active) { close(immediate); return true; }
    if (restoring) return true;
    return false;
  }
  // Capture only project triggers. Native <details> remains the no-JS fallback.
  document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const summary = event.target.closest('.project-disclosure > summary');
    if (summary) {
      event.preventDefault(); event.stopImmediatePropagation();
      if (!reader.contains(summary)) open(summary.closest('.project'), { immediate: event.detail === 0 });
      return;
    }
    if (reader.contains(event.target) && event.target.closest('[data-close-disclosure], [data-reader-close]')) {
      event.preventDefault(); event.stopImmediatePropagation(); requestClose(event.detail === 0);
    }
  }, true);
  let backdropDown = false;
  reader.addEventListener('pointerdown', event => { backdropDown = event.target === reader; });
  reader.addEventListener('click', event => { if (backdropDown && event.target === reader) requestClose(); backdropDown = false; });
  reader.addEventListener('cancel', event => { event.preventDefault(); requestClose(true); });
  window.addEventListener('popstate', () => handleHash(closePending ? closeImmediately : true));
  return { handleHash };
}
