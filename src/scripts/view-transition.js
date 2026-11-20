// All whole-view changes share one transition, including rapid theme switches.
let current;
export async function transitionView(update, kind, immediate = false, decorate) {
  if (current) {
    current.skipTransition();
    await current.updateCallbackDone.catch(() => {});
  }
  if (immediate || matchMedia('(prefers-reduced-motion: reduce)').matches || !document.startViewTransition) {
    update();
    return;
  }
  document.documentElement.dataset.transition = kind;
  const transition = document.startViewTransition(update);
  current = transition;
  transition.ready.then(() => decorate?.()).catch(() => {});
  try { await transition.finished; } catch { /* The committed view remains usable if snapshots fail. */ }
  if (current === transition) {
    current = null;
    delete document.documentElement.dataset.transition;
  }
}
