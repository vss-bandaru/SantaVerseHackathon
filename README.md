# SantaVerse
**A little mystery. A universe of joy.**  
A local-first Secret Santa platform with confidential assignment draws, constraint-aware dropout repair, optional Gemini assistance, and an immersive festive interface.

> **Current integration status:** The Vue redesign is the default, API-connected client. Its account, exchange, matching, recommendations, social, celebration, media, and workshop rooms read and write through the FastAPI backend. “Explore the demo” creates an isolated fictional server-side exchange, while signed-in accounts persist to the configured local or AWS storage.

## Start here (Apple Silicon macOS)
1. Extract the ZIP; open the **SantaVerse** directory in PyCharm. Open Terminal in that directory.
2. Make sure Python 3.11+ is installed: `python3 --version`. If not, download the universal macOS installer from [python.org](https://www.python.org/downloads/macos/) or use Homebrew if already installed.
3. Run:
   ```bash
   chmod +x scripts/*.sh
   ./scripts/setup-macos.sh
   ./scripts/start-local.sh
   ```
4. Open **http://localhost:8000** in Chrome or Safari. It now opens the approved redesign automatically. No AWS credentials, npm, Node, or Gemini key are needed for the local app.
5. Explore the eight interactive rooms, snowfall, door transitions, real matching workflow and organiser/participant views. Use **Explore the demo** for safe fictional data, or create an account to persist your own exchanges.

The first installation needs Internet access to download Python dependencies. All application visuals, CSS, JavaScript, icons, audio synthesis and local gift suggestions run locally. Animation libraries (GSAP, tsParticles, canvas-confetti), Lucide icons and fonts are bundled in `frontend/vendor/` (see its LICENSES.md), so no CDN is used. Use PyCharm's Python interpreter at `.venv/bin/python`.

## Docker alternative
Install Docker Desktop available for Apple Silicon (check your organization's licensing if using it commercially). From project root:
```bash
cp .env.example .env  # only if .env does not exist
docker compose up --build
```
Open http://localhost:8000. Stop with Ctrl+C or `docker compose down`. Named volume **santaverse-data** persists after normal shutdown. `docker compose down -v` destroys this data; only use if you intend to reset everything.

## How to demonstrate the current build
1. Open the landing page and interact with the hanging ornaments, gift stack and accumulated snow.
2. Scroll through the workshop story and eight-module journey.
3. Use the module map or room navigation to demonstrate the door transition.
4. Open the Matching room to run the server-side SmartMatch flow, unwrap the active participant’s recipient, and explain SmartRepair’s purchased-gift protection.
5. Explore the API-backed Santa AI, anonymous message threads, gift tracking, thank-you notes, greeting card, photo gallery and grand reveal.
6. Use the fictional role switcher to show organiser and participant views without exposing a real exchange.

The preserved original frontend remains a rollback and implementation reference; the redesign is the primary client.

## Configuration (all optional)
Copy `.env.example` to `.env` if the setup script did not. Edit in PyCharm and restart the server after changes. Do not share or commit `.env`. The app serves both frontend and API at one origin; no frontend build process is required.

### Gemini
Use your existing key from a Google AI Studio project with free quota and **no paid billing enabled**. Set:
```ini
ENABLE_GEMINI=true
GEMINI_API_KEY=your-local-key
GEMINI_MODEL=your-enabled-model
```
Model availability can change. Use a model available in your account. The intended recipient must opt in from My wishlist, and the giver must check the external AI permission box. Otherwise, local suggestions remain available. Suggestions use a heuristic score and estimates, not live shopping prices. Shopping buttons launch generic shopping searches. See [Gemini API](https://ai.google.dev/api).

### Google sign-in
1. Open Google Cloud Console and create/select a project, then open Google Auth Platform (or APIs & Services > OAuth consent screen).
2. Configure branding and audience. For a test app, add your own account to test users if required. Request only openid, email and profile.
3. Create an OAuth client ID of type **Web application**. Add the authorized redirect URI `http://localhost:8000/api/auth/google/callback`. If the console requests authorized JavaScript origins, add `http://localhost:8000`. Do not use a wildcard.
4. Copy the client ID and secret to `.env` under GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. Use APP_ORIGIN=http://localhost:8000 and restart.
5. Go to Sign in, click Continue with Google and approve the requested identity scopes. The backend exchanges the code using PKCE and a single-use state, then reads verified userinfo.
6. An existing password account with the same email must use its password login: automatic linking is intentionally disabled. Google OAuth only works once Google has approved/allowed your test user. For production change APP_ORIGIN, callback URL and SECURE_COOKIES=true on an HTTPS origin.
Reference: [Google web-server OAuth](https://developers.google.com/identity/protocols/oauth2/web-server).

### AWS
See [the AWS integration guide](infrastructure/aws/README.md). Local default = SQLite/private files. Optional DynamoDB Local mode is the safest way to exercise AWS tooling without provisioning cloud resources. Actual cloud mode uses boto3, one DynamoDB snapshot with conditional revision writes, and private S3 photo object storage, independently configurable. No resources are automatically created and no cloud claims should be made until you've exercised them. No paid account upgrade is required or recommended. Verify the hackathon AWS qualification requirements and whether your account's Free plan is still active.

## Testing
```bash
.venv/bin/python -m pip install -r backend/requirements-dev.txt
./scripts/run-tests.sh
```
Optional actual browser smoke:
```bash
.venv/bin/python -m playwright install chromium
.venv/bin/python backend/tests/browser_smoke.py
.venv/bin/python backend/tests/browser_flow.py   # extended walkthrough: notes, repair, ceremony
```
If Playwright's browser download is blocked, point at an installed Chrome: `CHROMIUM_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"`.
Browser smoke starts a temporary server on 8765 and writes screenshots one directory above the project. The backend test suite uses a temporary SQLite database and clears in-memory rate limits between test cases. It doesn't touch real app data.

## Files and docs
- `backend/app/` – FastAPI, repository, business rules, matching algorithm, authentication, AI and photo storage.
- `frontend/redesign/` – approved immersive Vue redesign, current default entry experience, and primary API-connected client.
- `frontend/` – preserved original API-connected frontend assets and PWA implementation, retained as a rollback and integration reference.
- `docs/TECHNICAL_GUIDE.md` – complete technical handbook, code walkthrough, API map and interview preparation.
- `docs/DEMO_SCRIPT.md` – recommended under-three-minute demo and submission summary.
- `docs/FEATURE_STATUS.md` – honest implementation/test status and limitations.
- `infrastructure/aws/` – optional DynamoDB Local script, cloud guide and least-privilege IAM example.
- `scripts/` – setup, start and tests.

## Troubleshooting
- **port already in use**: stop the other server or change the port, APP_ORIGIN, OAuth callback, and invitation origin together.
- **sign-in not working**: use localhost rather than mixing localhost and 127.0.0.1; check SECURE_COOKIES=false on HTTP. Clear old cookies if needed.
- **QR link points to localhost**: expected for local mode; another phone cannot reach your Mac through that address. To test personally on LAN, configure the server binding and APP_ORIGIN to your Mac's LAN address; only use trusted networks and test accounts. Real public access requires HTTPS.
- **no possible draw**: remove a restriction or invite another participant. The app preserves the prior state on failure.
- **AI uses local mode**: verify opt-in, ENABLE_GEMINI, key and model quota; no external request is made for fictional demo preferences unless explicitly opted in by the fictional participant.
- **browser alerts**: permission required; supported only while the site is open. PWA installation depends on the browser. Browser caches contain the public shell, not private APIs.
- **cloud errors**: switch back to SQLite for demo (data stores are separate). Check credentials, region and table key. Never expose credentials in screenshots.

## Important limitations
This is a working local-first hackathon prototype, not an independently audited production service. The backend/API tests and static frontend checks cover the API-connected Vue redesign; the preserved native-JavaScript frontend remains a fallback. Passwords use scrypt, not Argon2. Group activity uses bounded polling rather than WebSockets. Automatic email, push while the app is closed, email verification, password reset and live retailer pricing are deferred. Google OAuth, DynamoDB and S3 require separate configuration and verification. Real public deployment should add a precompiled Vue template, full CSRF review, HTTPS, distributed rate limiting, durable reminder jobs, stronger upload decoding, normalized storage, backup/recovery and security testing.
