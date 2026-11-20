'use client';
import { useEffect, useState } from 'react';
import Threads from './Threads.jsx';

export default function HeroThreads() {
  const [light, setLight] = useState(false);
  const [paused, setPaused] = useState(false);
  const [reader, setReader] = useState(false);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const query = matchMedia('(max-width: 640px)');
    const theme = () => setLight(document.documentElement.dataset.theme === 'light');
    const size = () => setCompact(query.matches);
    const playback = event => setPaused(event.detail.paused);
    const modal = event => setReader(event.detail.open);
    theme(); size();
    setPaused(document.querySelector('[data-feature-playback]')?.getAttribute('aria-pressed') === 'true');
    setReader(!!document.querySelector('[data-project-reader][open]'));
    document.addEventListener('portfolio:theme', theme);
    document.addEventListener('portfolio:hero-motion', playback);
    document.addEventListener('portfolio:reader', modal);
    query.addEventListener('change', size);
    return () => {
      document.removeEventListener('portfolio:theme', theme);
      document.removeEventListener('portfolio:hero-motion', playback);
      document.removeEventListener('portfolio:reader', modal);
      query.removeEventListener('change', size);
    };
  }, []);
  return <div className="hero-threads">
    <svg className="hero-thread-fallback" viewBox="0 0 1000 700" preserveAspectRatio="none" fill="none" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M-50 ${360 + i * 7}C220 ${100 + i * 12},400 ${650 - i * 9},650 ${340 + i * 4}S900 ${180 + i * 9},1100 ${220 + i * 8}`} stroke="currentColor" strokeWidth=".8" />)}
    </svg>
    <Threads color={light ? '#287b52' : '#8acba7'} accentColor={light ? '#638f67' : '#7aaeb3'}
      lineCount={compact ? 24 : 36} amplitude={1.35} distance={.32} thickness={.55}
      speed={.42} angle={compact ? -25 : -18} parting={.8}
      taper={.5} enableMouseInteraction paused={paused || reader} />
  </div>;
}
