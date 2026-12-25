// Adapted from React Bits Threads by David Haz. See THIRD_PARTY_NOTICES.md.
// Retains its noise-driven contour field and pointer parting, rendered as
// antialiased Canvas paths instead of two full-screen WebGL passes.
'use client';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import './Threads.css';

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const smooth = n => n * n * n * (n * (n * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;

// The upstream shader's periodic gradient noise, cached once for the CPU.
function createNoise() {
  const gradients = new Float32Array(71 * 71 * 2);
  for (let y = 0; y < 71; y++) for (let x = 0; x < 71; x++) {
    const hash = (x + 26) ** 2 * (y + 161) ** 2;
    const a = hash / 951.135664 % 1 - .49999;
    const b = hash / 642.949883 % 1 - .49999;
    const length = Math.hypot(a, b) || 1;
    const index = (y * 71 + x) * 2;
    gradients[index] = a / length;
    gradients[index + 1] = b / length;
  }
  const dot = (x, y, dx, dy) => {
    const index = ((((y % 71) + 71) % 71) * 71 + ((x % 71) + 71) % 71) * 2;
    return gradients[index] * dx + gradients[index + 1] * dy;
  };
  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const a = lerp(dot(ix, iy, fx, fy), dot(ix + 1, iy, fx - 1, fy), smooth(fx));
    const b = lerp(dot(ix, iy + 1, fx, fy - 1), dot(ix + 1, iy + 1, fx - 1, fy - 1), smooth(fx));
    return lerp(a, b, smooth(fy)) * Math.SQRT2;
  };
}
const rgb = color => {
  if (Array.isArray(color)) return color.map(n => Math.round(clamp(n, 0, 1) * 255));
  const value = String(color).replace('#', '');
  return [0, 2, 4].map(i => parseInt(value.slice(i, i + 2), 16) || 0);
};

export default function Threads({
  color = '#8acba7', accentColor = color, amplitude = 1.35, distance = .32,
  enableMouseInteraction = true, lineCount = 36, thickness = .55,
  speed = .42, waves = 1.05, split = .04, fray = .5, angle = -18,
  seed = 0, parting = .8, taper = .5, paused = false,
}) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const wakeRef = useRef(null);
  const settings = useRef(null);
  settings.current = { color, accentColor, amplitude, distance, enableMouseInteraction,
    lineCount: clamp(lineCount, 1, 64), thickness, speed, waves, split, fray, angle, seed, parting, taper, paused };

  useEffect(() => {
    const container = containerRef.current, canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!container || !canvas || !ctx) return;
    const noise = createNoise();
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, running = false, alive = true, last = 0, time = 0;
    let width = 1, height = 1, dpr = 1, bounds, touchTimer;
    let pointer = [0, 0], target = [0, 0], presence = 0, inside = false;
    let paletteKey = '', primary = [], accent = [];
    const sharedWave = new Float64Array(129);

    function render() {
      const s = settings.current;
      const key = `${s.color}|${s.accentColor}`;
      if (key !== paletteKey) { primary = rgb(s.color); accent = rgb(s.accentColor); paletteKey = key; }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const radians = s.angle * Math.PI / 180;
      const cos = Math.cos(radians), sin = Math.sin(radians);
      const length = Math.abs(width * cos) + Math.abs(height * sin);
      const across = Math.abs(width * sin) + Math.abs(height * cos);
      const mouseX = pointer[0] * cos - pointer[1] * sin;
      const mouseY = pointer[0] * sin + pointer[1] * cos;
      const reach = Math.min(width, height) * .18;
      const segments = clamp(Math.round(width / 11), 48, 128);
      const t = time / 10;
      // The second noise field is identical at a given x across every thread.
      for (let j = 0; j <= segments; j++) {
        sharedWave[j] = noise(t * 3.5 + s.seed, (j / segments * s.waves + t) * 3.5) / 1.5;
      }
      ctx.setTransform(dpr, 0, 0, -dpr, canvas.width / 2, canvas.height / 2);
      ctx.rotate(radians);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < s.lineCount; i++) {
        const perc = i / s.lineCount;
        const splitPoint = s.split + perc * s.fray;
        const opacity = .58 * (1 - perc * s.taper);
        const shade = primary.map((value, channel) => Math.round(lerp(value, accent[channel], perc)));
        ctx.strokeStyle = `rgba(${shade.join(',')},${opacity})`;
        ctx.lineWidth = Math.max(.55, s.thickness * 2.2 * (1 - perc * .45));
        ctx.beginPath();
        for (let j = 0; j <= segments; j++) {
          const x = j / segments;
          const ramp = smooth(clamp((x - splitPoint) / Math.max(.2, .7 - splitPoint), 0, 1));
          const variation = ramp ? lerp(noise(t * 2.5 + s.seed, (x * s.waves + perc) * 2.5), sharedWave[j], x * .3) : 0;
          const px = (x - .5) * length;
          let py = ((perc - .5) * s.distance + variation * ramp * .25 * s.amplitude) * across;
          if (s.enableMouseInteraction && presence > .001) {
            const dx = px - mouseX, dy = py - mouseY;
            py += dy * Math.exp(-(dx * dx + dy * dy) / (reach * reach)) * s.parting * presence * 2;
          }
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    }
    function stop() { gsap.ticker.remove(tick); running = false; last = 0; }
    function tick(now) {
      if (!alive || !visible || document.hidden) { stop(); return; }
      const s = settings.current;
      const dt = last ? Math.min(.05, now - last) : 1 / 60;
      last = now;
      const moving = !s.paused && !media.matches;
      if (moving) time += dt * s.speed;
      const follow = 1 - Math.exp(-dt * 10);
      pointer[0] += (target[0] - pointer[0]) * follow;
      pointer[1] += (target[1] - pointer[1]) * follow;
      presence += ((inside ? 1 : 0) - presence) * (1 - Math.exp(-dt * 5));
      render();
      if (!moving) stop();
    }
    function wake() {
      if (!running && alive && visible && !document.hidden) { running = true; gsap.ticker.add(tick); }
    }
    function resize() {
      width = Math.max(1, container.clientWidth); height = Math.max(1, container.clientHeight);
      bounds = container.getBoundingClientRect();
      dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(900000 / (width * height)));
      canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
      render(); wake();
    }
    function locate(event) {
      if (!visible || media.matches || settings.current.paused || event.target.closest('dialog')) return;
      const x = event.clientX - bounds.left, y = event.clientY - bounds.top;
      inside = x >= 0 && x <= width && y >= 0 && y <= height;
      if (inside) target = [x - width / 2, height / 2 - y];
      wake();
    }
    function leave() { inside = false; wake(); }
    function tap(event) {
      if (event.pointerType === 'mouse') return;
      locate(event); clearTimeout(touchTimer); touchTimer = setTimeout(leave, 650);
    }
    function scroll() { if (visible) bounds = container.getBoundingClientRect(); }
    function visibility() { if (document.hidden) stop(); else wake(); }
    function motion() { inside = false; presence = 0; render(); wake(); }
    const intersection = new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
      if (visible) { bounds = container.getBoundingClientRect(); wake(); } else stop();
    });
    const observer = new ResizeObserver(resize);
    observer.observe(container); intersection.observe(container);
    window.addEventListener('pointermove', locate, { passive: true });
    window.addEventListener('pointerdown', tap, { passive: true });
    window.addEventListener('scroll', scroll, { passive: true });
    document.documentElement.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', visibility);
    media.addEventListener('change', motion);
    resize(); container.dataset.ready = 'true';
    wakeRef.current = () => { render(); wake(); };
    return () => {
      alive = false; stop(); clearTimeout(touchTimer); wakeRef.current = null;
      delete container.dataset.ready; observer.disconnect(); intersection.disconnect();
      window.removeEventListener('pointermove', locate); window.removeEventListener('pointerdown', tap);
      window.removeEventListener('scroll', scroll); document.documentElement.removeEventListener('pointerleave', leave);
      document.removeEventListener('visibilitychange', visibility); media.removeEventListener('change', motion);
    };
  }, []);
  useEffect(() => { wakeRef.current?.(); });
  return <div ref={containerRef} className="threads-container"><canvas ref={canvasRef} className="threads-canvas" aria-hidden="true" /></div>;
}
