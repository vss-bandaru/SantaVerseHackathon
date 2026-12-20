const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const frontend = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(frontend, "redesign", "index.html"), "utf8");
const js = fs.readFileSync(path.join(frontend, "redesign", "app.js"), "utf8");

assert.ok(html.includes('class="hero"'), "redesign hero is present");
assert.ok(html.includes('class="giftstack"'), "interactive gift stack is present");
assert.ok(html.includes('data-depth="10"'), "gift stack retains parallax depth");
assert.ok(html.includes("@font-face"), "redesign declares local fonts");
assert.ok(!/fonts\.(googleapis|gstatic)\.com/.test(html), "redesign does not require Google Fonts");
assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(html + js), "redesign source contains no emoji graphics");
assert.ok(html.includes("prefers-reduced-motion: reduce"), "reduced motion is supported");
assert.ok(html.includes('aria-label="Open the present on top of the gift stack"'), "hero interaction is labelled");
assert.ok(html.includes('id="boot-error"'), "startup failures have a visible diagnostic");
assert.ok(js.includes("Vue did not load"), "missing Vue is reported clearly");
assert.ok(js.includes("async api(path, body, method)"), "redesign has a shared API client");
assert.ok(js.includes("'/api/groups/' + S.gid + '/action'"), "room actions use the exchange API");
assert.ok(js.includes("await this.api('/api/demo'"), "the fictional demo is server-backed");
assert.ok(!js.includes("seedGroups()"), "isolated seed exchange state is not used");
assert.ok(js.includes("sound: true"), "festive sound is enabled by default");
assert.ok(js.includes("!el.matches('button, a, .card, .sticker')"), "snow only accumulates on interactive controls and cards");
assert.ok(html.includes('class="mq-track rev"'), "original crossed-ribbon motion is retained");
assert.ok(html.includes("V.organisedGroups") && html.includes("V.joinedGroups"), "exchanges are grouped by organiser and participant role");
assert.ok(html.includes("V.canOrganiseMatching"), "organiser matching controls are separated from participant controls");
assert.ok(html.includes("Delete exchange"), "owned exchanges expose a delete action");
assert.ok(html.includes("Advanced account controls"), "account deletion is kept away from the primary profile flow");
assert.ok(html.includes(">Credits<"), "footer contains project credits");
assert.ok(js.includes("const bells=") && !js.includes("const merry="), "celebration plays the complete Jingle Bells melody only");

console.log("23 redesign foundation, integration and requested-UI checks passed.");
