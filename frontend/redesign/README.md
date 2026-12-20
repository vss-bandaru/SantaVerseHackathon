# SantaVerse redesign

A standalone, fully interactive version of the new festive UI.

- Open it at `/redesign/` while the app is running (FastAPI already serves the `frontend` folder), or `/redesign/?page=matching` to start in a given room (`home`, `account`, `exchange`, `matching`, `ai`, `social`, `celebrate`, `infra`).
- The FastAPI root `/` now redirects to `/redesign/`, so `http://127.0.0.1:8000` opens this interface directly.
- `index.html` holds the styles and page template. `app.js` holds the API client, room state, door transitions, snow engine and interactions.
- It runs on Vue 3 (`../vendor/vue.global.prod.js`, MIT licence), so no build step is needed.
- Fonts, Vue and all visual dependencies are bundled locally; the client has no CDN or frontend build-step dependency.
- Rooms 2–8 use the `/api` endpoints. The public home remains illustrative; **Explore the demo** creates an isolated fictional backend session so its mutations exercise the same API paths without touching a user account.
- Private rooms are gated on authentication and, where needed, an active exchange. Group state uses bounded polling and refreshes after mutations.
- The preserved `frontend/index.html` client remains available as a fallback and reference.
- Your existing `frontend/index.html` is untouched.
