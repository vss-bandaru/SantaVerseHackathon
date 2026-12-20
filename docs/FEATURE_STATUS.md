# Feature status — SantaVerse v1.3 (cartoon festive redesign)
"Implemented" means source exists and is wired. "API tested" means local automated coverage. "Browser verified" means exercised by the Playwright scripts in real headless Chrome (Linux build environment, 20 Dec 2026), with screenshots reviewed by eye at 1440, 1280, 768 and 390 px. Not yet run on the user's Mac, in Safari, or with a keyboard/screen-reader pass. External services have not been provisioned or called.

| Feature | Status |
|---|---|
| Default local entry point | `/` redirects to the approved `/redesign/` experience; original API-connected frontend source remains preserved for rollback and Phase C integration |
| Claude redesign Phase A iteration 1: local fonts and visual-foundation regression coverage | Render-safe Claude hero restored; runtime Vue compiler compatibility is temporarily scoped to `/redesign/` CSP; 10 redesign foundation checks passing; user refresh verification pending |
| Festive redesign (v1.1): red/gold/green palette, gold shine title, garland, swaying ornaments, tsParticles snow, 3D gift art, snow drifts | Browser verified 1440 / 768 / 390 px; GSAP + ScrollTrigger; reduced-motion verified (no snow, shine, sway or confetti) |
| v1.3 hero: cartoon gift pile (click to pop the lid, star launch, confetti), leafy garland with chasing fairy lights and bows, glossy patterned ornaments that swing harder on hover, SplitText letter drop + 5 s gold shimmer, flip countdown, 25 s sleigh on a MotionPath with sparkle trail, parallax sparkles, icicles, cursor star trail, mouse tilt | Browser verified (Chrome headless): each effect measured; pauses when tab hidden; reduced motion disables snow, sway, shimmer, sleigh, trail, tilt and parallax |
| Interactive snow | tsParticles in 3 layers; flakes repel from the cursor (measured 1.9 to 0 within 60 px), click adds flakes; 46 flakes on phones vs 145 on desktop |
| No emoji anywhere | Enforced: Lucide icons + original SVG; avatars are icon ids (legacy emoji avatars mapped); template test fails on any emoji |
| Email/password sessions, avatar, account deletion | Implemented; API tested |
| Google OAuth | Code + configuration instructions; requires credentials, not live verified |
| Multiple exchange groups, roles, budgets, 11 currencies, deadlines | Implemented; core API tested |
| Join code, invitation URL, QR | Implemented; QR endpoint tested; off-device links require reachable host |
| Private wishlists | Implemented; API tested |
| Constraint matching, impossible configurations, repair | Implemented; tested against exhaustive small optimal cases |
| Purchase-aware repair | Exhaustive cost check; API test proves 409 refusal and no state change; browser verified repair keeps a purchased gift |
| Prior-round exclusion | Implemented; archive previous round; API tested |
| Confidential animated gift reveal | 3D lid-off unwrap (GSAP), canvas-confetti burst, shiny gold name; browser verified; organiser API has no assignment map |
| Demo role switch and isolated groups | API tested; browser verified (organiser tab hidden for participants) |
| Anonymous messages, thank-you, reporting, throttling | API tested; browser verified notes both directions, no sender ID in view; report UI not yet clicked |
| Gift status, organiser metrics | Implemented, UI template checked |
| AI gift compatibility and chat-like question | Local ideas API tested; live Gemini configurable, untested; no multi-turn history |
| Estimated shopping ranges and search links | Implemented, not live product offers |
| Guessing game, identity ceremony, cards | Browser verified guess, private card delivery, ceremony visible to organiser and participant |
| Private photo gallery | API tests for local uploads, access and deletion |
| Holiday countdown, original chimes/melody | Implemented; sound opt-in; browser pending |
| PWA manifest and shell cache | Files served and assets verified, installation depends on browser |
| Group sync | Six-second polling while visible, not WebSockets |
| Automated reminders | Deadline proximity in-app + browser when open; manual group activity reminders; no email/background job |
| SQLite | Implemented + API tested |
| DynamoDB, S3 | Optional adapters + setup guide; not live verified |
| Native macOS, Docker Compose | Scripts/config supplied; not tested on actual Mac/Docker |
| Automated tests | Ten Python unittest cases, ten JS template checks, two Playwright scripts (browser_smoke.py, browser_flow.py), all passing |
| Full Playwright browser smoke | Passing in headless Chrome; pending on user's Mac and Safari |
| SMTP email, password reset, email verification, hosted production | Deferred |
