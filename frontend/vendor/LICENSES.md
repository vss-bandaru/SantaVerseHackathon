# Third-party assets bundled with SantaVerse

All files in this folder are copied unmodified from their official npm packages (except `icons.js`, which is a
subset of icon data generated from the `lucide` package). They are served from the app's own origin so the
Content-Security-Policy stays `script-src 'self'`, the app works offline, and no CDN is called at runtime.
None of these require attribution in the user interface. Keep this file with the code.

| File | Package / version | License |
|---|---|---|
| gsap.min.js, ScrollTrigger.min.js, SplitText.min.js, MotionPathPlugin.min.js | gsap 3.15.1 (all plugins free since 3.13) | GSAP Standard "no charge" license, https://gsap.com/standard-license |
| tsparticles.engine.min.js, tsparticles.preset.snow.bundle.min.js, tsparticles.plugin.interactivity.min.js, tsparticles.interaction.external.repulse.min.js, tsparticles.interaction.external.push.min.js | @tsparticles 4.6.0 (engine is loaded first so the interactivity plugins find the full engine API) | MIT |
| confetti.browser.js | canvas-confetti 1.9.4 | ISC |
| icons.js | lucide 1.94.0 (74-icon subset) | ISC, Copyright (c) Lucide Contributors |
| fonts/rouge-script-* | @fontsource/rouge-script 5.x | SIL Open Font License 1.1 |
| fonts/tangerine-* | @fontsource/tangerine 5.x | SIL Open Font License 1.1 |
| fonts/atma-* | @fontsource/atma 5.x | SIL Open Font License 1.1 |
| fonts/send-flowers-* | @fontsource/send-flowers 5.x | SIL Open Font License 1.1 |

All decorative artwork (garland, ornaments, snowflakes, gift boxes, snow drifts, icon) is original SVG generated in
`frontend/art.js` and `frontend/assets/icon.svg`.

- Vue 3.5.48 (`vue.global.prod.js`), MIT licence, (c) Yuxi (Evan) You and Vue contributors. Used by `/redesign/`.
