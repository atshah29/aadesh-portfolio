import { gsap } from 'gsap';

// The same figure moves with the project between the list and reader.
export function initJobTrace() {
  const figure = document.querySelector('[data-job-trace]');
  if (!figure) return;

  const choices = figure.querySelectorAll('[data-trace-choice]');
  const results = figure.querySelectorAll('[data-trace-result]');
  const replay = figure.querySelector('.trace-replay');
  const labels = [...figure.querySelectorAll('.trace-node span')];
  const icons = [...figure.querySelectorAll('.trace-node svg')];
  const wires = [...figure.querySelectorAll('.trace-wire i')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const actions = {
    run: labels.map(label => label.textContent),
    cancel: ['Cancel', 'Request', 'Flag job', 'Signal', 'Stop', 'Clean up'],
    lost: ['Show error', 'Read status', 'Mark failed', 'Offline', 'Stop', 'Clean up'],
  };
  let motion;
  let played = false;

  function stop() {
    motion?.revert();
    motion = undefined;
  }

  function play() {
    stop();
    played = true;
    if (reduced.matches || document.hidden) return;
    const lost = figure.dataset.jobTrace === 'lost';
    const route = lost ? [3, 2] : [0, 1, 2, 3, 4, 5];
    motion = gsap.timeline({ defaults: { ease: 'power2.out' } });
    route.forEach((node, index) => {
      const start = index * .42;
      const icon = icons[node];
      motion.to(icon, { y: -4, duration: .15 }, start)
        .to(icon, { y: 0, duration: .23, clearProps: 'transform' }, start + .15);
      if (index === route.length - 1) return;
      const wire = wires[lost ? 2 : node];
      motion.fromTo(wire, { opacity: 1, scaleX: 0 }, {
        scaleX: lost ? .38 : 1, duration: .26, ease: 'none', immediateRender: false,
      }, start + .13).to(wire, { opacity: 0, duration: .18 }, start + .39);
    });
  }

  function select(path) {
    figure.dataset.jobTrace = path;
    choices.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.traceChoice === path)));
    labels.forEach((label, i) => { label.textContent = actions[path][i]; });
    results.forEach(result => { result.hidden = result.dataset.traceResult !== path; });
    play();
  }

  choices.forEach(button => button.addEventListener('click', () => select(button.dataset.traceChoice)));
  replay.addEventListener('click', play);
  figure.querySelector('.trace-controls').hidden = false;
  replay.hidden = reduced.matches;
  reduced.addEventListener('change', () => {
    stop();
    replay.hidden = reduced.matches;
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  // Show the trace once as it enters either scroll container, then leave it still.
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) stop();
    else if (!played && entry.intersectionRatio >= .45) play();
  }, { threshold: [0, .45] });
  observer.observe(figure.querySelector('.trace-map'));
}
