# Portfolio development

This is Aadesh Shah's Astro portfolio. Use the existing React, GSAP, Lenis, and React Bits components when working on the interface.

## Design skills

Design skills are installed for Codex as project files in `.agents/skills/`. For relevant design or animation tasks, read the matching `SKILL.md` and any references needed for that task:

- `emil-design-eng`: interface polish and animation decisions.
- `review-animations` and `animation-performance`: motion reviews and frame-rate issues.
- `mobile-native` and `gestures`: touch interactions and mobile behavior.
- `animate` and `choreograph`: implementing and coordinating motion.
- `gsap-core`, `gsap-timeline`, and `gsap-utils`: GSAP API usage and sequencing.
- `gsap-scrolltrigger`, `gsap-react`, and `gsap-performance`: scroll integration, React lifecycle cleanup, and GSAP performance. Consult `gsap-plugins` or `gsap-frameworks` when the task needs them.
- `design-taste-frontend`: broader layout, typography, and visual-design work when requested.
- `impeccable`: visual polish, UX audits, responsive checks, and accessibility. Use the repository copy when the plugin is unavailable. Choose one copy per task.
- `lenis`: scroll timing, anchor navigation, nested scrolling, and GSAP integration.
- `react-bits`: component selection, interaction design, animated backgrounds, and graceful fallbacks. Review the local adaptations in `src/components/` before replacing any component.

Use only the skills relevant to the request. The user's instructions take priority over skill defaults. Preserve the established content, electric borders, accessibility, and mobile behavior unless the requested change calls for an adjustment. Installing skills alone does not call for a redesign. Prefer the GSAP skills for GSAP API details and Emil's skills for motion decisions; select a design workflow appropriate to the request instead of combining conflicting design defaults.

For version-specific Lenis guidance, consult the README shipped with the installed package (`node_modules/lenis/README.md`, after `npm ci`) and the existing integration in `src/scripts/interactions.js`. This repository's skill setup targets Codex.

For website changes, run `npm run check` and `npm run build`, plus browser verification appropriate to the affected interactions. For skill-only changes, verify the installed files and their references. The user has requested that completed implementation changes be pushed to `main`; advice and review requests alone do not call for edits.
