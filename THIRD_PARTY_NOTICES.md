# Third-party notices

## React Bits SpotlightCard, ElectricBorder, Particles, and Threads

Source: https://github.com/DavidHDev/react-bits/tree/main/src/content/Components/SpotlightCard

ElectricBorder source (canvas version): https://github.com/DavidHDev/react-bits/tree/2f38334216d19a3d479bb63f934eeef681dc343d/src/content/Animations/ElectricBorder

Particles source: https://github.com/DavidHDev/react-bits/tree/4dc7b5b7772e1217c8fb8d2a7aa074302180e5b4/src/content/Backgrounds/Particles

Threads source: https://github.com/DavidHDev/react-bits/blob/main/src/content/Backgrounds/Threads/Threads.jsx (retrieved November 19, 2026)

Included as part of Aadesh Shah’s portfolio application.

Local adaptations: SpotlightCard responds to changes in reduced-motion preferences without reloading. ElectricBorder marks successful canvas initialization for a CSS fallback, uses layout dimensions for rotated cards, uses display-synchronized rendering with a bounded cache of exact noise hashes and a 750,000-pixel / 2,200-perimeter-sample limit, and pauses inactive, hidden, or offscreen rendering; a portfolio adapter limits it to one powered work card, stops it for reduced motion, and preserves the card’s native controls. Particles uses display-synchronized rendering, responds to live reduced-motion changes, and marks initialization for inspection. The hero now adapts Threads’ gradient-noise contours to antialiased Canvas 2D paths instead of WebGL passes, with a shared GSAP ticker, a 900,000-pixel canvas limit, 24–36 lines and at most 128 contour samples, live theme and reduced-motion support, touch interaction, offscreen and modal suspension, and a static vector fallback.

MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually or as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

