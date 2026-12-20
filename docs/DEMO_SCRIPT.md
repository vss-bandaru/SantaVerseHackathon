# Demo and submission kit
**Project:** SantaVerse — A little mystery. A universe of joy.

## 2:45 demo script (aim below 3 minutes)
Record in a clean browser with the application already running. Use the fictional demo; never show API keys, real emails, private data or console credentials. Rehearse every action first.
- 0:00–0:18 — “Planning Secret Santa should feel magical, not stressful. SantaVerse brings the entire experience into one playful platform.” Show landing, a quick scroll and sample gift.
- 0:18–0:40 — Click Try demo, show six fictional participants, budget, deadline and invitation code/QR. Explain that real users can create multiple exchanges.
- 0:40–1:12 — Go to organiser controls, add a pair exclusion, draw. Explain the Hungarian algorithm checks a perfect assignment and rejects impossible inputs. Show SmartRepair by removing a participant, before buying gifts, using a demonstration group. Explain minimising changed assignments without showing the whole assignment map.
- 1:12–1:38 — Switch demo role, open My secret and unwrap. Only the current participant sees their assigned recipient and wishlist. Show the giver's budget and gift tracker.
- 1:38–1:58 — Ask Santa for gift ideas. Explain offline heuristic vs optional Gemini, estimated ranges, score and privacy opt-in.
- 1:58–2:20 — Show anonymous note, greeting and guessing game; switch back to organiser and start the grand identity reveal.
- 2:20–2:45 — Explain FastAPI, single-origin application, SQLite default and DynamoDB/S3 adapters. If and only if you tested AWS, show safe evidence of the configured mode or a non-sensitive photo/storage operation. State verified features accurately. Close: “SantaVerse makes gifting easy, private and joyful.”

## Proposed submission summary
SantaVerse is a responsive festive gift-exchange platform that combines a playful Secret Santa experience with constraint-aware server-side matching. Organisers create private exchanges with budgets, deadlines, invitations and exclusions. Participants unwrap their confidential assignment, share wishes, receive gift suggestions, track progress, send anonymous notes and celebrate with a grand reveal. Our minimum-cost repair algorithm preserves unaffected assignments after a dropout and refuses a change to purchased gifts. The prototype runs locally with persistent SQLite storage and offers optional AWS DynamoDB and private S3 adapters. Gemini is opt-in and local recommendations continue if it is unavailable.

## Pre-submission checklist
- Confirm registration/check-in and student eligibility, as well as rules for AI-assisted development.
- Run the tests and manually rehearse every feature shown.
- Verify actual AWS use before claiming it; if not tested, describe the integration code honestly.
- Create a public GitHub repository only after reviewing its files for secrets. Do not commit .env, data, personal photos or real private messages.
- Record under three minutes, add repository link and submit with time to spare.
- Disclose AI-assisted implementation if the hackathon rules require it. Be prepared to explain and demonstrate the code personally.
