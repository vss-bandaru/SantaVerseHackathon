/* SantaVerse redesign: the same component that runs on the Claude design canvas,
   mounted with Vue 3 so it works as a plain page in this repo.
   Open /redesign/ (or /redesign/?page=matching) to start on a given room. */
"use strict";
(function installBootDiagnostics() {
  function showBootError(value) {
    const panel = document.getElementById("boot-error");
    const text = document.getElementById("boot-error-text");
    if (!panel || !text) return;
    const message = value && value.message ? value.message : String(value || "Unknown startup error");
    text.textContent = message;
    panel.hidden = false;
  }
  window.__svShowBootError = showBootError;
  window.addEventListener("error", (event) => showBootError(event.error || event.message));
  window.addEventListener("unhandledrejection", (event) => showBootError(event.reason));
  window.setTimeout(() => {
    const app = document.getElementById("app");
    if (app && !app.firstElementChild) {
      const template = document.getElementById("sv-template");
      const details = [
        "The redesign did not mount even though its files loaded successfully.",
        "Vue: " + (window.Vue && Vue.version ? Vue.version : "not available"),
        "Template characters: " + (template ? template.textContent.length : "template missing"),
        "Rendered nodes: " + app.childNodes.length,
        "Rendered HTML: " + (app.innerHTML || "(empty)").slice(0, 240)
      ];
      showBootError(details.join("\n"));
    }
  }, 1800);
})();
(function () {
  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch, cb) {
      const p = typeof patch === "function" ? patch(this.state, this.props) : patch;
      Object.assign(this.state, p);
      if (cb) cb();
    }
    forceUpdate() { this.state.__tick = (this.state.__tick || 0) + 1; }
  }

/* ---------- real-data helpers (shared by every room) ---------- */
const AVS = ['av-elf', 'av-deer', 'av-snow', 'av-penguin', 'av-ginger', 'av-bear', 'av-santa', 'av-owl'];
const PASTEL = ['#FDE2EA', '#DDF5E6', '#DCEBFF', '#EDE3FF', '#FFF1C9', '#FFE1D2'];
const GATED = ['exchange', 'matching', 'ai', 'social', 'celebrate', 'infra'];
const NEEDS_GROUP = ['matching', 'ai', 'social', 'celebrate'];
const STEPS = ['Shopping', 'Purchased', 'Wrapped', 'Delivered'];
function hashOf(s) { let h = 0; s = String(s || ''); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
function avKey(u) { return u && typeof u.avatar === 'string' && u.avatar.indexOf('av-') === 0 ? u.avatar : AVS[hashOf(u && u.id) % AVS.length]; }
function avOf(u) { return '#' + avKey(u); }
function bgOf(u) { return (u && u.avatar_bg) || PASTEL[hashOf(u && u.id) % PASTEL.length]; }
function localDate(iso) { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return ''; return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function shortDate(iso) { if (!iso) return '-'; const d = new Date(iso); if (isNaN(d)) return '-'; return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
function ago(sec) {
  if (!sec) return 'a while ago';
  const s = Math.max(0, Date.now() / 1000 - sec);
  if (s < 90) return 'just now';
  if (s < 3600) return Math.round(s / 60) + ' minutes ago';
  if (s < 86400) { const h = Math.round(s / 3600); return h + (h === 1 ? ' hour ago' : ' hours ago'); }
  const d = Math.round(s / 86400); return d + (d === 1 ? ' day ago' : ' days ago');
}
function wait(ms) { return new Promise(r => setTimeout(r, ms)); }

class Component extends DCLogic {
  constructor(...a) {
    super(...a);
    const start = (this.props && this.props.startPage) || 'home';
    this.timers = [];
    this.rung = new Set();
    this.state = Object.assign({}, this.state || {}, {
      page: GATED.includes(start) ? 'home' : start, wantPage: start, door: 'idle', doorTarget: 'account', mapOpen: false,
      sound: true, snowOn: true, now: Date.now(), toast: '',
      ringIdx: -1, stackOpen: false, stackMsg: '', stockOpen: -1, stockingMsg: 'Psst… tap a stocking to peek inside.',
      role: 'org', demoReveal: false, snowmanTalk: false, snowmanN: 0, waving: false,
      // account (real)
      me: null, booted: false, health: null, busy: false,
      authTab: 'in', email: '', pw: '', dispName: '', authErr: '',
      avatar: 'av-elf', avBg: '#FDE2EA', delText: '', deleted: false, sessionsList: [],
      // exchanges (real)
      glist: [], gid: null, gv: null, dashRole: 'org', newGroupName: '', newPlays: true, joinInput: '',
      newPerson: '', budgetBad: false, edit: {}, copied: false, qr: { size: 21, path: '', code: '' },
      // matching (real)
      drawing: false, flip: false, repaired: false, lastChanged: 0, dropPick: '', log: null, logFor: null,
      exGiver: '', exRecipient: '', exBoth: true, peek: false,
      // santa AI (real)
      newWish: '', interests: [], interestsFor: null, aiBudget: 0, aiBudgetFor: null, gemini: false, thinking: false,
      aiIdeas: null, aiSource: '', aiFor: null, ideasCount: 0,
      // social (real)
      chatThread: 'giftee', draft: '', noteDraft: '',
      // celebrate (real)
      cardTheme: 0, sticker: 0, cardMsg: '', cardTouched: false, cardTarget: '', cardSent: false, lightbox: -1, curtain: false, guessTries: 0,
      // workshop (real)
      access: 'idle', accessText: '', testStep: -1, testsRunning: false,
      notify: false
    });
    this.setRoot = (el) => { this.root = el; };
    this.setCanvas = (el) => { this.cv = el; };
    this.setPhotoInput = (el) => { this.photoInput = el; };
    this.onMove = (e) => this.snowPointer(e, false);
    this.onDown = (e) => this.snowPointer(e, true);
  }

  // ---------- data ----------
  pages() {
    return [
      { key: 'home', short: 'Home', title: 'User Experience & Platform', no: 1, icon: '#i-home', color: '#25362E' },
      { key: 'account', short: 'Account', title: 'Account & Profile', no: 2, icon: '#i-user', color: '#8C42F0' },
      { key: 'exchange', short: 'Exchanges', title: 'Gift Exchange Management', no: 3, icon: '#i-users', color: '#2F7BFF' },
      { key: 'matching', short: 'Matching', title: 'Intelligent Matching Engine', no: 4, icon: '#i-shuffle', color: '#2F6B4F' },
      { key: 'ai', short: 'Santa AI', title: 'Santa AI & Recommendations', no: 5, icon: '#i-sparkle', color: '#E08E00' },
      { key: 'social', short: 'Social', title: 'Social Gifting', no: 6, icon: '#i-chat', color: '#E0287A' },
      { key: 'celebrate', short: 'Celebrate', title: 'Celebration & Memories', no: 7, icon: '#i-star', color: '#B8434F' },
      { key: 'infra', short: 'Workshop', title: 'Infrastructure, Security & Storage', no: 8, icon: '#i-server', color: '#3E4C63' }
    ];
  }

  // ---------- lifecycle ----------
  componentDidMount() {
    this.tick = setInterval(() => this.setState({ now: Date.now() }), 1000);
    this.poll = setInterval(() => this.pollGroup(), 6000);
    this.mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    this.onMq = () => { if (this.reduced()) this.stopSnow(); else if (this.state.snowOn) this.startSnow(); };
    if (this.mq && this.mq.addEventListener) this.mq.addEventListener('change', this.onMq);
    this.onResize = () => this.sizeCanvas();
    window.addEventListener('resize', this.onResize);
    if (!this.reduced()) this.startSnow();
    this.unlockAudio = () => { if (this.state.sound) this.startAmbient(); };
    window.addEventListener('pointerdown', this.unlockAudio, { once: true });
    window.addEventListener('keydown', this.unlockAudio, { once: true });
    this.boot();
  }
  componentDidUpdate(prev) {
    if (prev && this.props.startPage && prev.startPage !== this.props.startPage) this.setState({ page: this.props.startPage });
  }
  componentWillUnmount() {
    clearInterval(this.tick);
    clearInterval(this.poll);
    this.timers.forEach(clearTimeout);
    this.stopSnow();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('pointerdown', this.unlockAudio);
    window.removeEventListener('keydown', this.unlockAudio);
    this.stopAmbient();
    if (this.mq && this.mq.removeEventListener) this.mq.removeEventListener('change', this.onMq);
  }
  reduced() { return !!(this.mq && this.mq.matches); }
  later(fn, ms) { const t = setTimeout(fn, ms); this.timers.push(t); return t; }
  toast(msg) { clearTimeout(this.toastT); this.setState({ toast: msg }); this.toastT = this.later(() => this.setState({ toast: '' }), 3600); }

  // ---------- sound ----------
  audio() {
    if (!this.state.sound) return null;
    try { if (!this.ac) this.ac = new (window.AudioContext || window.webkitAudioContext)(); return this.ac; } catch (e) { return null; }
  }
  chime(freqs, gap) {
    if (this.melodyPlaying) return;
    const ac = this.audio(); if (!ac) return;
    const t0 = ac.currentTime + 0.02; gap = gap || 0.09;
    freqs.forEach((f, i) => {
      if (!f) return;
      [[f, 'triangle', 0.16], [f * 2, 'sine', 0.05]].forEach(([fr, type, vol]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = type; o.frequency.value = fr;
        g.gain.setValueAtTime(0.0001, t0 + i * gap);
        g.gain.exponentialRampToValueAtTime(vol, t0 + i * gap + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * gap + 0.9);
        o.connect(g).connect(ac.destination); o.start(t0 + i * gap); o.stop(t0 + i * gap + 1);
        this.activeVoices = this.activeVoices || []; this.activeVoices.push(o);
      });
    });
  }
  stopVoices() {
    (this.activeVoices || []).forEach(o => { try { o.stop(); } catch (e) {} });
    this.activeVoices = [];
  }
  focusAudio(ms) {
    this.stopAmbient(); this.stopVoices(); clearTimeout(this.audioResumeT);
    this.audioResumeT = this.later(() => { if (this.state.sound) this.startAmbient(); }, ms);
  }
  startAmbient() {
    const ac = this.audio(); if (!ac || this.ambientTimer || this.melodyPlaying) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const ring = () => {
      if (!this.state.sound) return;
      const patterns = [
        [1046, 1318, 1568, 1318],
        [1175, 1568, 1760, 1568],
        [988, 1318, 1568, 1976]
      ];
      this.chime(patterns[Math.floor(Math.random() * patterns.length)], 0.34);
    };
    ring(); this.ambientTimer = setInterval(ring, 4800);
  }
  stopAmbient() { if (this.ambientTimer) clearInterval(this.ambientTimer); this.ambientTimer = null; }
  playMelody(notes, beat) {
    const ac = this.audio(); if (!ac) return;
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    const total = notes.reduce((n, x) => n + x[1] * beat, 0);
    this.focusAudio(total * 1000 + 700);
    this.melodyPlaying = true;
    this.later(() => { this.melodyPlaying = false; }, total * 1000 + 200);
    let when = ac.currentTime + 0.04;
    notes.forEach(([frequency, beats]) => {
      const duration = beats * beat;
      if (frequency) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = frequency;
        g.gain.setValueAtTime(0.0001, when);
        g.gain.exponentialRampToValueAtTime(0.105, when + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0001, when + Math.max(0.08, duration * 0.88));
        o.connect(g).connect(ac.destination); o.start(when); o.stop(when + duration);
      }
      when += duration;
    });
  }
  jingle() {
    const C=523,D=587,E=659,F=698,G=784;
    const bells=[[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],[F,1],[F,1],[F,1.5],[F,.5],[F,1],[E,1],[E,1],[E,.5],[E,.5],[E,1],[D,1],[D,1],[E,1],[D,2],[G,2],[E,1],[E,1],[E,2],[E,1],[E,1],[E,2],[E,1],[G,1],[C,1.5],[D,.5],[E,4],[F,1],[F,1],[F,1],[F,1],[F,1],[E,1],[E,1],[E,.5],[E,.5],[G,1],[G,1],[F,1],[D,1],[C,4]];
    this.playMelody(bells, 0.17);
  }

  // ---------- navigation & doors ----------
  scrollTop() {
    try { if (this.root) this.root.scrollIntoView({ block: 'start' }); window.scrollTo(0, 0); } catch (e) {}
  }
  // Rooms 3-8 need a signed-in account or the sandbox demo; rooms 4-7 also need an exchange.
  gate(key) {
    const S = this.state;
    if (!S.me && GATED.includes(key)) { this.toast('Sign in or try the demo first. The workshop rooms open after that.'); return 'account'; }
    if (S.me && !S.gid && NEEDS_GROUP.includes(key)) { this.toast('Create or join an exchange first.'); return 'exchange'; }
    return key;
  }
  go(key) {
    if (this.state.door !== 'idle') return;
    key = this.gate(key);
    this.setState({ mapOpen: false });
    if (key === this.state.page) { this.scrollTop(); return; }
    this.focusAudio(4200);
    this.onEnter(key);
    if (this.reduced()) { this.setState({ page: key }); this.scrollTop(); return; }
    this.setState({ door: 'enter', doorTarget: key });
    this.later(() => { this.setState({ door: 'open' }); this.chime([523, 659, 784, 1046]); }, 520);
    this.later(() => this.setState({ door: 'walk' }), 1550);
    this.later(() => { this.setState({ page: key }); this.scrollTop(); }, 2600);
    this.later(() => this.setState({ door: 'arrive' }), 2700);
    this.later(() => this.setState({ door: 'idle' }), 3500);
  }
  // Load what a room needs as you walk towards it.
  onEnter(key) {
    const S = this.state;
    if (!S.me) return;
    if (key === 'account') this.loadSessions();
    if (key === 'social') this.markSeen();
    if (key === 'ai' && S.gv && S.gv.recipient && S.aiFor !== S.gid) this.askSanta(true);
    if (key === 'infra') this.loadHealth();
  }

  // ---------- snow engine ----------
  sizeCanvas() {
    const cv = this.cv; if (!cv) return;
    const W = window.innerWidth, H = window.innerHeight;
    const dpr = (W * H > 2600000) ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    this.W = W; this.H = H; this.dpr = dpr;
    const n = Math.min(240, Math.round(W * Math.min(H, 1200) / 9000));
    const fl = this.flakes || [];
    while (fl.length < n) fl.push(this.newFlake(true));
    fl.length = n; this.flakes = fl;
  }
  newFlake(anyY) {
    const r = 1.2 + Math.random() * 2.8;
    return { x: Math.random() * (this.W || 1200), y: anyY ? Math.random() * (this.H || 800) : -10 - Math.random() * 60, r, vy: 0.45 + r * 0.32 + Math.random() * 0.3, ph: Math.random() * 6.28, sw: 0.3 + Math.random() * 0.6, vx: 0 };
  }
  startSnow() {
    if (this.raf || !this.cv) return;
    this.ctx = this.cv.getContext('2d');
    this.surf = this.surf || new Map();
    this.clumps = this.clumps || [];
    this.sizeCanvas();
    this.lastT = 0; this.scanT = 0;
    const loop = (t) => { this.raf = requestAnimationFrame(loop); this.frame(t); };
    this.raf = requestAnimationFrame(loop);
  }
  stopSnow() {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = null;
    if (this.ctx && this.cv) this.ctx.clearRect(0, 0, this.cv.width, this.cv.height);
  }
  scanSurfaces() {
    if (!this.root) return;
    const els = this.root.querySelectorAll('[data-snow]');
    const seen = new Set();
    els.forEach((el) => {
      const ground = el.getAttribute('data-snow') === 'ground';
      if (!ground && !el.matches('button, a, .card, .sticker')) return;
      seen.add(el);
      const r = el.getBoundingClientRect();
      if (r.width < 20) return;
      let s = this.surf.get(el);
      const cols = Math.max(2, Math.ceil(r.width / 3));
      if (!s || s.cols !== cols) {
        const max = ground ? 80 : (parseFloat(el.getAttribute('data-snow')) || 10);
        let rad = 0; try { rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0; } catch (e) {}
        const ins = Math.min(rad * 0.55, r.width / 2 - 4, r.height * 0.5);
        const h = new Float32Array(cols), cap = new Float32Array(cols);
        for (let i = 0; i < cols; i++) {
          const px = i * 3, edge = Math.min(px - ins, r.width - ins - px);
          cap[i] = edge <= 0 ? 0 : max * Math.min(1, Math.pow(edge / (max * 1.6 + 8), 0.6));
          h[i] = ground ? 10 + Math.random() * 4 : cap[i] * (0.25 + Math.random() * 0.12);
        }
        const nav = !!el.closest('.nav');
        s = { el, cols, h, cap, max, ground, nav, button: el.matches('button, a') };
        this.smooth(s, 3);
        this.surf.set(el, s);
      }
    });
    this.surf.forEach((s, el) => { if (!seen.has(el) || !el.isConnected) this.surf.delete(el); });
  }
  smooth(s, passes) {
    const h = s.h, cap = s.cap, n = s.cols;
    for (let p = 0; p < passes; p++) {
      for (let i = 0; i < n - 1; i++) {
        const d = h[i] - h[i + 1];
        if (d > 1.4) { const m = (d - 1.4) * 0.45; h[i] -= m; h[i + 1] += m; }
        else if (d < -1.4) { const m = (-d - 1.4) * 0.45; h[i] += m; h[i + 1] -= m; }
      }
      for (let i = 0; i < n; i++) if (h[i] > cap[i]) h[i] = cap[i];
    }
  }
  deposit(s, c, amt) {
    for (let k = -3; k <= 3; k++) {
      const i = c + k; if (i < 0 || i >= s.cols) continue;
      const w = Math.exp(-(k * k) / 4);
      s.h[i] = Math.min(s.cap[i], s.h[i] + amt * w);
    }
    s.dirty = true;
  }
  frame(t) {
    const ctx = this.ctx, cv = this.cv; if (!ctx || !cv) return;
    if (document.hidden) return;
    const dt = this.lastT ? Math.min(2.5, (t - this.lastT) / 16.67) : 1; this.lastT = t;
    if (!this.scanT || t - this.scanT > 450) { this.scanT = t; this.scanSurfaces(); }
    const W = this.W, H = this.H;
    let navB = 0; const navEl = this.root && this.root.querySelector('.nav');
    if (navEl) navB = navEl.getBoundingClientRect().bottom;
    const vis = [];
    let ground = null;
    this.surf.forEach((s) => {
      const r = s.el.getBoundingClientRect();
      s.r = r;
      if (s.ground) ground = s;
      if (r.bottom < -40 || r.top > H + 40 || r.width < 20) return;
      if (!s.nav && r.top < navB) return;
      if (s.fade === undefined) s.fade = s.el.classList.contains('jr-node');
      if (s.fade) { let o = 1; try { o = parseFloat(getComputedStyle(s.el).opacity); } catch (e) {} if (o < 0.95) return; }
      vis.push(s);
    });
    const land = (p, py, prob, amt) => {
      for (let j = 0; j < vis.length; j++) {
        const s = vis[j], r = s.r;
        if (p.x < r.left || p.x > r.right) continue;
        const c = Math.min(s.cols - 1, Math.max(0, Math.floor((p.x - r.left) / 3)));
        if (s.cap[c] <= 0) continue;
        const top = r.top - s.h[c];
        if (py <= top && p.y >= top && p.y < r.top + 14) {
          if (Math.random() < prob) { this.deposit(s, c, amt); return true; }
          return false;
        }
      }
      return false;
    };
    const ptr = this.ptr;
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      const py = f.y;
      f.ph += 0.03 * dt;
      if (ptr && t - ptr.t < 200) {
        const dx = f.x - ptr.x, dy = f.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 6400) { f.vx += ptr.vx * 0.008 * dt; }
      }
      f.vx *= 0.96;
      f.x += (Math.sin(f.ph) * f.sw + f.vx) * dt;
      f.y += f.vy * dt;
      if (f.x < -10) f.x = W + 8; else if (f.x > W + 10) f.x = -8;
      if (land(f, py, 0.6, f.r * 0.5)) { Object.assign(f, this.newFlake(false)); continue; }
      if (f.y > H + 8) {
        if (ground && ground.r && ground.r.top > H) { const c = Math.floor(f.x / Math.max(1, ground.r.width) * ground.cols); if (c >= 0 && c < ground.cols) this.deposit(ground, c, 0.05); }
        Object.assign(f, this.newFlake(false));
      }
    }
    const cl = this.clumps;
    for (let i = cl.length - 1; i >= 0; i--) {
      const p = cl[i], py = p.y;
      p.vy += 0.22 * dt; p.vx *= 0.99;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.vy > 0 && land(p, py, 1, p.r * 0.7)) { cl.splice(i, 1); continue; }
      if (p.y > H + 20) cl.splice(i, 1);
    }
    for (let j = 0; j < vis.length; j++) if (vis[j].dirty) { this.smooth(vis[j], 1); vis[j].dirty = false; }

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(90,120,170,.35)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1.5;
    for (let j = 0; j < vis.length; j++) {
      const s = vis[j], r = s.r, h = s.h;
      ctx.beginPath();
      ctx.moveTo(r.left, r.top + 1);
      for (let i = 0; i < s.cols; i++) ctx.lineTo(r.left + i * 3 + 1.5, r.top + 1 - h[i]);
      ctx.lineTo(r.left + s.cols * 3, r.top + 1);
      ctx.closePath(); ctx.fill();
    }
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    for (let i = 0; i < this.flakes.length; i++) { const f = this.flakes[i]; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); }
    ctx.fillStyle = '#fff';
    for (let i = 0; i < cl.length; i++) { const p = cl[i]; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill(); }
  }
  snowPointer(e, down) {
    if (!down) this.parallax(e);
    const now = performance.now();
    const prev = this.ptr;
    const vx = prev ? (e.clientX - prev.x) : 0, vy = prev ? (e.clientY - prev.y) : 0;
    this.ptr = { x: e.clientX, y: e.clientY, vx, vy, t: now };
    if (!this.raf || !this.surf) return;
    const speed = Math.min(30, Math.hypot(vx, vy));
    const px = e.clientX, py = e.clientY;
    this.surf.forEach((s) => {
      const r = s.r; if (!r || px < r.left - 12 || px > r.right + 12) return;
      if (py < r.top - s.max - 26 || py > r.bottom) return;
      const inside = py >= r.top && py <= r.bottom;
      if (inside && !s.button) return;
      if (inside && s.button) {
        if (down) return;
        let spawned = 0;
        for (let i = 0; i < s.cols; i += 2) {
          if (s.h[i] < 1.2) continue;
          const take = s.h[i] * 0.08; s.h[i] -= take; if (i + 1 < s.cols) s.h[i + 1] -= Math.min(s.h[i + 1], take);
          if (spawned < 8 && Math.random() < 0.24) { this.spawnClump(r.left + i * 3, r.top - s.h[i], (Math.random() - 0.5) * 1.2, -.6 - Math.random()); spawned++; }
        }
        return;
      }
      const c0 = Math.floor((px - r.left) / 3);
      const rad = down ? (s.ground ? 10 : 7) : 4;
      const strength = down ? 0.34 : Math.min(0.22, 0.07 + speed / 120);
      let spawned = 0;
      for (let k = -rad; k <= rad; k++) {
        const i = c0 + k; if (i < 0 || i >= s.cols) continue;
        const top = r.top - s.h[i];
        if (!down && py < top - 14) continue;
        if (s.h[i] < 0.6) continue;
        const take = s.h[i] * strength * (1 - Math.abs(k) / (rad + 1));
        s.h[i] -= take;
        if (spawned < (down ? 18 : 5) && Math.random() < Math.min(.45, take / 4)) {
          this.spawnClump(r.left + i * 3, top, vx * 0.1 + (Math.random() - 0.5) * (down ? 2 : 1), (down ? -1.8 : -.6) - Math.random() * (down ? 2 : 1) + Math.min(0, vy * 0.05));
          spawned++;
        }
      }
      if (down && spawned > 6) this.chime([880, 1175], 0.06);
    });
  }
  parallax(e) {
    if (this.reduced() || !this.root) return;
    if (this.plxT && performance.now() - this.plxT < 30) return;
    this.plxT = performance.now();
    const W = window.innerWidth || 1, H = window.innerHeight || 1;
    const dx = (e.clientX / W - 0.5), dy = (e.clientY / H - 0.5);
    this.root.querySelectorAll('[data-depth]').forEach((el) => {
      const d = parseFloat(el.getAttribute('data-depth')) || 0;
      el.style.transform = 'translate3d(' + (dx * d).toFixed(1) + 'px,' + (dy * d).toFixed(1) + 'px,0)';
    });
  }
  spawnClump(x, y, vx, vy) {
    if (!this.clumps || this.clumps.length > 500) return;
    this.clumps.push({ x, y, vx, vy, r: 1.4 + Math.random() * 2.2 });
  }

  // ---------- backend API ----------
  async api(path, body, method) {
    const opt = { method: method || (body !== undefined ? 'POST' : 'GET'), headers: {}, credentials: 'same-origin' };
    if (body !== undefined) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
    let r;
    try { r = await fetch(path, opt); } catch (e) { throw new Error('The workshop server is not reachable. Check that SantaVerse is running.'); }
    let data = null;
    try { data = await r.json(); } catch (e) {}
    if (!r.ok) {
      const detail = data && typeof data.detail === 'string' ? data.detail : 'Something went wrong (' + r.status + ').';
      if (r.status === 401 && this.state.me && path !== '/api/login') this.clearSession('Your session ended. Please sign in again.');
      const err = new Error(detail); err.status = r.status; throw err;
    }
    return data;
  }
  async boot() {
    const params = new URLSearchParams(location.search);
    const join = (params.get('join') || '').trim().toUpperCase();
    if (join) {
      try { sessionStorage.setItem('sv-join', join); } catch (e) {}
      params.delete('join');
      const q = params.toString();
      try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '')); } catch (e) {}
    }
    this.loadHealth();
    let me = null;
    try { me = await this.api('/api/me'); } catch (e) { me = null; }
    if (me) await this.signedIn(me, true);
    this.setState({ booted: true });
    const want = this.gate(this.state.wantPage || this.state.page);
    if (want !== this.state.page) this.setState({ page: want });
    this.onEnter(this.state.page);
    if (!me && join) { this.setState({ page: 'account' }); this.toast('You\u2019re invited! Sign in or create an account to join with code ' + join + '.'); }
  }
  async loadHealth() { try { this.setState({ health: await this.api('/api/health') }); } catch (e) {} }
  async signedIn(me, quiet) {
    this.setState({ me, avatar: avKey(me), avBg: bgOf(me), authErr: '', pw: '', deleted: false });
    await this.loadGroups();
    await this.consumeJoin();
    if (!quiet) this.loadSessions();
  }
  clearSession(msg) {
    this.setState({ me: null, glist: [], gid: null, gv: null, sessionsList: [], aiIdeas: null, aiFor: null, log: null, logFor: null, edit: {}, curtain: false });
    if (msg) this.toast(msg);
    if (GATED.includes(this.state.page)) this.setState({ page: 'account' });
  }
  async consumeJoin() {
    let code = '';
    try { code = sessionStorage.getItem('sv-join') || ''; } catch (e) {}
    if (!code || !this.state.me) return;
    try { sessionStorage.removeItem('sv-join'); } catch (e) {}
    if (this.state.me.demo) { this.toast('The demo can\u2019t join real exchanges. Sign in with your own account to use code ' + code + '.'); return; }
    await this.joinByCode(code);
  }
  async loadGroups() {
    try {
      const glist = await this.api('/api/groups');
      let gid = this.state.gid;
      if (!glist.some(g => g.id === gid)) gid = glist.length ? glist[0].id : null;
      this.setState({ glist });
      if (gid) await this.loadGroup(gid); else this.setState({ gid: null, gv: null });
    } catch (e) { if (e.status !== 401) this.toast(e.message); }
  }
  async loadGroup(gid, silent) {
    try {
      const gv = await this.api('/api/groups/' + gid);
      const changed = gid !== this.state.gid;
      const patch = { gv, gid };
      if (changed) Object.assign(patch, { dashRole: gv.organiser ? 'org' : 'part', edit: {}, budgetBad: false, curtain: false, repaired: false, lastChanged: 0, peek: false, cardTouched: false, guessTries: this.storedTries(gid) });
      this.setState(patch);
      if (this.state.qr.code !== gv.code) this.loadQr();
    } catch (e) {
      if (e.status === 404) { this.setState({ gid: null, gv: null }); this.loadGroups(); }
      else if (!silent && e.status !== 401) this.toast(e.message);
    }
  }
  async loadQr() {
    const S = this.state; if (!S.gid || !S.gv) return;
    try { const q = await this.api('/api/groups/' + S.gid + '/qr?format=path'); this.setState({ qr: { size: q.size, path: q.path, code: S.gv.code } }); } catch (e) {}
  }
  pollGroup() {
    const S = this.state;
    if (!S.me || !S.gid || document.hidden || S.busy || S.drawing) return;
    if (!['exchange', 'matching', 'ai', 'social', 'celebrate'].includes(S.page)) return;
    this.loadGroup(S.gid, true);
  }
  async selectGroup(gid) {
    if (gid === this.state.gid) return;
    this.setState({ aiIdeas: null, aiFor: null, log: null, logFor: null });
    await this.loadGroup(gid);
  }
  // Every group change goes through one action endpoint and returns my privacy-filtered view.
  async act(action, payload) {
    const S = this.state; if (!S.gid) throw new Error('Create or join an exchange first.');
    this.setState({ busy: true });
    try {
      const gv = await this.api('/api/groups/' + S.gid + '/action', Object.assign({ action }, payload || {}));
      this.setState({ gv });
      this.refreshList();
      return gv;
    } finally { this.setState({ busy: false }); }
  }
  async refreshList() { try { this.setState({ glist: await this.api('/api/groups') }); } catch (e) {} }
  async tryAct(action, payload, okMsg) {
    try { const gv = await this.act(action, payload); if (okMsg) this.toast(okMsg); return gv; } catch (e) { this.toast(e.message); return null; }
  }
  isOrganiser() { return !!(this.state.gv && this.state.gv.organiser); }
  needOrganiser() {
    if (this.isOrganiser()) return true;
    this.toast('Only this exchange\u2019s organiser can do that. Your view keeps everyone\u2019s secret safe.');
    return false;
  }

  // ---------- account ----------
  async submitAuth() {
    const S = this.state;
    if (S.busy) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(S.email)) { this.setState({ authErr: 'That email looks a little frosty. Check it and try again.' }); return; }
    if (S.pw.length < 8) { this.setState({ authErr: 'Passwords need at least 8 characters.' }); return; }
    this.setState({ busy: true, authErr: '' });
    try {
      const up = S.authTab === 'up';
      const name = (S.dispName || '').trim() || S.email.split('@')[0];
      const me = await this.api(up ? '/api/register' : '/api/login', up ? { name: name.slice(0, 60), email: S.email, password: S.pw } : { email: S.email, password: S.pw });
      await this.signedIn(me);
      this.chime([659, 784, 1046]);
      this.toast(up ? 'Your account is ready. Merry everything!' : 'Welcome back, ' + me.name + '!');
    } catch (e) { this.setState({ authErr: e.message }); }
    finally { this.setState({ busy: false }); }
  }
  googleSignIn() {
    const h = this.state.health;
    if (h && h.google) { window.location.href = '/api/auth/google'; return; }
    this.setState({ authErr: 'Google sign-in isn\u2019t switched on for this server yet. Use your email for now.' });
  }
  async signOut() {
    const demo = this.state.me && this.state.me.demo;
    try { await this.api('/api/logout', {}); } catch (e) {}
    this.clearSession(demo ? 'Demo ended. Thanks for visiting the workshop!' : 'Signed out. See you soon!');
  }
  async saveAvatar() {
    const S = this.state; if (!S.me) return;
    try {
      const me = await this.api('/api/profile', { name: S.me.name, avatar: S.avatar, avatar_bg: S.avBg });
      this.setState({ me }); this.toast('Looking festive! Avatar saved.'); this.chime([880, 1175]);
      if (S.gid) this.loadGroup(S.gid, true);
    } catch (e) { this.toast(e.message); }
  }
  async loadSessions() { if (!this.state.me) return; try { this.setState({ sessionsList: await this.api('/api/sessions') }); } catch (e) {} }
  async revokeSession(id, label) {
    try { await this.api('/api/sessions/revoke', id ? { id } : { others: true }); this.toast(id ? 'Signed out of ' + label + '.' : 'Signed out of every other device.'); }
    catch (e) { this.toast(e.message); }
    this.loadSessions();
  }
  async deleteAccount() {
    const S = this.state; if (S.delText.trim() !== 'DELETE') return;
    try {
      await this.api('/api/account/delete', { confirm: 'DELETE' });
      this.setState({ delText: '' });
      this.clearSession('Your account and its data have been deleted.');
      this.setState({ page: 'home' }); this.scrollTop();
    } catch (e) { this.toast(e.message); }
  }
  async startDemo(e) {
    const S = this.state;
    if (S.me && !S.me.demo) return; // already signed in: the link just scrolls to the demo section
    if (e && e.preventDefault) e.preventDefault();
    if (S.me && S.me.demo) { this.go('exchange'); return; }
    try {
      const me = await this.api('/api/demo', {});
      await this.signedIn(me);
      this.chime([659, 784, 1046]);
      this.toast('Welcome to the demo! You\u2019re ' + me.name + ', organiser of a fictional exchange. Nothing here is real.');
      this.go('exchange');
    } catch (err) { this.toast(err.message); }
  }

  // ---------- exchanges ----------
  async createGroup() {
    const S = this.state; const n = S.newGroupName.trim();
    if (!n) { this.toast('Give your exchange a name first.'); return; }
    try {
      const gv = await this.api('/api/groups', { name: n, participating: S.newPlays });
      this.setState({ newGroupName: '' });
      await this.loadGroups(); await this.selectGroup(gv.id);
      this.toast('\u201C' + n + '\u201D is ready for invitations.'); this.chime([659, 880]);
    } catch (e) { this.toast(e.message); }
  }
  async deleteGroup() {
    const S = this.state, G = S.gv;
    if (!G || !G.organiser || (S.me && S.me.demo)) return;
    const typed = window.prompt('Delete “' + G.name + '”? Type the exchange name to confirm.');
    if (typed !== G.name) { if (typed !== null) this.toast('The exchange name did not match. Nothing was deleted.'); return; }
    try {
      await this.api('/api/groups/' + S.gid + '/delete', { confirm: G.name });
      this.setState({ gid: null, gv: null }); await this.loadGroups();
      this.toast('“' + G.name + '” was deleted.');
    } catch (e) { this.toast(e.message); }
  }
  async joinByCode(code) {
    code = String(code || '').trim().toUpperCase();
    if (!code) { this.toast('Type the join code you were given.'); return; }
    try {
      const gv = await this.api('/api/join', { code });
      this.setState({ joinInput: '' });
      await this.loadGroups(); await this.selectGroup(gv.id);
      this.toast('You joined \u201C' + gv.name + '\u201D. Welcome to the circle!'); this.chime([659, 880, 1046]);
      if (this.state.page !== 'exchange') this.go('exchange');
    } catch (e) { this.toast(e.message); }
  }
  queueSettings(patch, delay) {
    this.setState({ edit: Object.assign({}, this.state.edit, patch) });
    clearTimeout(this.settingsT);
    this.settingsT = this.later(() => this.saveSettings(), delay || 0);
  }
  async saveSettings() {
    const S = this.state, G = S.gv; if (!G) return;
    const e = S.edit;
    const budget = e.budget !== undefined ? e.budget : G.budget;
    if (!(budget > 0)) return;
    const payload = { budget, currency: e.cur || G.currency };
    if (e.date) {
      const ev = new Date(e.date + 'T18:00:00');
      if (isNaN(ev)) return;
      payload.event_date = ev.toISOString();
      if (new Date(G.deadline) > ev) payload.deadline = ev.toISOString();
    }
    try { await this.act('settings', payload); this.setState({ edit: {} }); }
    catch (err) { this.setState({ edit: {} }); this.toast(err.message); }
  }
  async removePerson(p) {
    if (!this.needOrganiser()) return;
    const G = this.state.gv;
    const extra = G.phase === 'matched' ? ' SmartRepair will re-pair the circle with as few changes as possible, without showing anyone the pairs.' : '';
    if (!window.confirm('Remove ' + p.name + ' from \u201C' + G.name + '\u201D?' + extra)) return;
    await this.dropOut(p.id, p.name);
  }
  async dropOut(target, name) {
    try {
      const gv = await this.act('remove', { target, confirm: true });
      const last = (gv.activity || []).slice(-1)[0];
      const m = last && /(\d+) remaining assignment/.exec(last.text);
      const changed = m ? parseInt(m[1], 10) : 0;
      const wasDrawn = gv.phase === 'matched';
      const log = [{ icon: '#i-alert', color: '#8E2B36', text: name + ' dropped out.' }];
      if (wasDrawn) {
        log.push({ icon: '#i-wrench', color: '#E08E00', text: changed === 0 ? 'No one else had to change. The circle closed by itself.' : 'SmartRepair changed ' + changed + (changed === 1 ? ' assignment' : ' assignments') + ' and left everyone else untouched.' });
        log.push({ icon: '#i-shield', color: '#2F6B4F', text: 'Gifts already bought were protected. Nobody, organiser included, was shown the pairs.' });
      } else log.push({ icon: '#i-check', color: '#2F6B4F', text: 'Names weren\u2019t drawn yet, so nothing else changed.' });
      this.setState({ repaired: wasDrawn, lastChanged: changed, flip: !this.state.flip, log, logFor: this.state.gid });
      this.toast(name + ' was removed.' + (wasDrawn ? ' ' + changed + ' assignment(s) changed.' : ''));
      this.chime([523, 440, 587, 698], 0.09);
    } catch (e) {
      this.setState({ log: [{ icon: '#i-alert', color: '#8E2B36', text: e.message }], logFor: this.state.gid });
      this.toast(e.message);
    }
  }
  inviteLink() { const G = this.state.gv; return G ? location.origin + '/?join=' + G.code : ''; }
  copyText(text) { try { if (navigator.clipboard) return navigator.clipboard.writeText(text).catch(() => {}); } catch (e) {} return null; }
  async setDashRole(r) {
    const S = this.state, G = S.gv;
    if (S.page === 'home' || !G) { this.setState({ role: r }); return; }
    if (S.me && S.me.demo) {
      // Demo only: switch which fictional person you are, so both sides can be explored.
      const uid = r === 'org' ? G.owner : (G.players || []).find(p => p !== G.owner);
      if (!uid || uid === S.me.id) { this.setState({ dashRole: r }); return; }
      try {
        const me = await this.api('/api/demo/switch', { uid });
        this.setState({ me, dashRole: r, aiIdeas: null, aiFor: null, log: null, logFor: null, peek: false });
        await this.loadGroup(S.gid, true);
        this.toast('You are now ' + me.name + (r === 'org' ? ', the organiser.' : ', a participant.'));
      } catch (e) { this.toast(e.message); }
      return;
    }
    if (r === 'org' && !G.organiser) { this.toast('Only this exchange\u2019s organiser sees the organiser view.'); return; }
    if (r === 'part' && !G.plays) { this.toast('You\u2019re organising only, so there\u2019s no giftee view for you.'); return; }
    this.setState({ dashRole: r });
  }

  // ---------- matching ----------
  boardGeometry(ids) {
    const N = Math.max(1, ids.length), pos = {};
    ids.forEach((id, i) => { const a = (-90 + i * 360 / N) * Math.PI / 180; pos[id] = [230 + 175 * Math.cos(a), 230 + 175 * Math.sin(a)]; });
    return pos;
  }
  edgePaths(pairs, ids) {
    const pos = this.boardGeometry(ids); let lines = '', heads = '';
    (pairs || []).forEach(([g, r]) => {
      if (!pos[g] || !pos[r]) return;
      const [ax, ay] = pos[g], [bx, by] = pos[r];
      const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
      const o = 7, sh = 50;
      const sx = ax + ux * sh + nx * o, sy = ay + uy * sh + ny * o, ex = bx - ux * sh + nx * o, ey = by - uy * sh + ny * o;
      lines += 'M' + sx.toFixed(1) + ' ' + sy.toFixed(1) + 'L' + (ex - ux * 8).toFixed(1) + ' ' + (ey - uy * 8).toFixed(1);
      heads += 'M' + ex.toFixed(1) + ' ' + ey.toFixed(1) + 'L' + (ex - ux * 16 + nx * 8).toFixed(1) + ' ' + (ey - uy * 16 + ny * 8).toFixed(1) + 'L' + (ex - ux * 16 - nx * 8).toFixed(1) + ' ' + (ey - uy * 16 - ny * 8).toFixed(1) + 'Z';
    });
    return { lines: lines || 'M0 0', heads: heads || 'M0 0' };
  }
  async drawNames() {
    const S = this.state, G = S.gv;
    if (S.drawing || !G) return;
    if (!this.needOrganiser()) return;
    if (G.phase !== 'waiting') { this.toast('Names are already drawn. Use Reset to draw again.'); return; }
    this.setState({ drawing: true, log: [{ icon: '#i-shuffle', color: '#B8434F', text: 'Shuffling the names in the big red hat…' }], logFor: S.gid });
    this.chime([392, 494, 587, 784], 0.07);
    try {
      const [gv] = await Promise.all([this.act('draw'), wait(1100)]);
      const rules = (gv.exclusions || []).length;
      const log = [
        { icon: '#i-check', color: '#2F6B4F', text: 'Everyone has exactly one giftee and nobody drew themselves.' },
        { icon: rules ? '#i-check' : '#i-x', color: rules ? '#2F6B4F' : '#5B6A5F', text: rules ? rules + (rules === 1 ? ' kept-apart pair was respected.' : ' kept-apart pairs were respected.') : 'No kept-apart pairs were set.' },
        { icon: gv.avoid_previous && gv.previous_count ? '#i-history' : '#i-x', color: gv.avoid_previous && gv.previous_count ? '#8C42F0' : '#5B6A5F', text: gv.previous_count ? (gv.avoid_previous ? 'No one got the same person as last round.' : 'Repeats from last round were allowed.') : 'This is the first round, so there are no repeats to avoid.' },
        { icon: '#i-lock', color: '#E08E00', text: 'The pairs stay on the server. Not even you, the organiser, can see them.' }
      ];
      this.setState({ drawing: false, repaired: false, lastChanged: 0, flip: !this.state.flip, log, logFor: S.gid });
      this.chime([784, 988, 1175, 1568], 0.08);
    } catch (e) {
      this.setState({ drawing: false, log: [{ icon: '#i-alert', color: '#8E2B36', text: e.message }], logFor: S.gid });
    }
  }
  async resetMatch() {
    const G = this.state.gv; if (!G) return;
    if (!this.needOrganiser()) return;
    if (G.phase === 'waiting') { this.toast('Nothing to reset yet. Names haven\u2019t been drawn.'); return; }
    const round = G.phase === 'revealed';
    const msg = round ? 'Start a new round? Last round\u2019s pairs will be avoided next time.' : 'Cancel this draw? Everyone\u2019s giftee, gift progress, notes, cards and guesses will be cleared.';
    if (!window.confirm(msg)) return;
    const gv = await this.tryAct(round ? 'new_round' : 'reset', { confirm: true }, round ? 'A new round is ready. Draw names when everyone is in.' : 'The draw was reset.');
    if (gv) this.setState({ repaired: false, lastChanged: 0, curtain: false, log: null, logFor: null });
  }
  async repairMatch() {
    const S = this.state, G = S.gv; if (!G) return;
    if (!this.needOrganiser()) return;
    const id = S.dropPick || this.dropOptions()[0] && this.dropOptions()[0].id;
    const p = (G.members || []).find(m => m.id === id);
    if (!p) { this.toast('Pick who is dropping out first.'); return; }
    if (!window.confirm(p.name + ' drops out of \u201C' + G.name + '\u201D. Continue?')) return;
    await this.dropOut(p.id, p.name);
  }
  dropOptions() {
    const G = this.state.gv; if (!G) return [];
    return (G.members || []).filter(m => m.id !== G.owner && (G.players || []).includes(m.id));
  }
  async addExclusion() {
    const S = this.state; if (!this.needOrganiser()) return;
    if (!S.exGiver || !S.exRecipient || S.exGiver === S.exRecipient) { this.toast('Pick two different people to keep apart.'); return; }
    const gv = await this.tryAct('exclude', { giver: S.exGiver, recipient: S.exRecipient, both: S.exBoth });
    if (gv) { this.toast('Done. They won\u2019t draw ' + (S.exBoth ? 'each other.' : 'that pairing.')); this.chime([784]); }
  }
  async removeExclusion(pair) {
    if (!this.needOrganiser()) return;
    await this.tryAct('exclude', { giver: pair[0], recipient: pair[1], remove: true }, 'Rule removed.');
  }
  async peekEnvelope() {
    const S = this.state, G = S.gv; if (!G) return;
    if (!G.has_assignment) { this.toast(G.plays ? 'The organiser hasn\u2019t drawn names yet. Check back soon!' : 'You\u2019re organising only, so there\u2019s no giftee for you.'); return; }
    if (!G.recipient) { const gv = await this.tryAct('unwrap'); if (!gv) return; }
    const o = !this.state.peek; this.setState({ peek: o });
    if (o) { this.chime([523, 784, 1046]); clearTimeout(this.peekT); this.peekT = this.later(() => this.setState({ peek: false }), 4000); }
  }

  // ---------- santa AI ----------
  wishItems() { const w = this.state.gv && this.state.gv.wishlist; return w && w.likes ? w.likes.split(/\s*[;\n]\s*/).filter(Boolean) : []; }
  async saveWish(items, shareAI) {
    const G = this.state.gv; if (!G) return null;
    const w = G.wishlist || {};
    const likes = items.join('; ');
    if (likes.length > 250) { this.toast('Your wishlist is full. Remove a wish to add another.'); return null; }
    return this.tryAct('wishlist', { interests: w.interests || '', likes, avoid: w.avoid || '', share_ai: shareAI === undefined ? !!w.share_ai : shareAI });
  }
  async askSanta(quiet) {
    const S = this.state, G = S.gv;
    if (S.thinking || !G) return;
    if (!G.recipient) { if (!quiet) this.toast(G.has_assignment ? 'Unwrap your giftee in the Matching room first.' : 'Santa AI opens once names are drawn and you\u2019ve unwrapped your giftee.'); return; }
    this.setState({ thinking: true });
    if (!quiet) this.chime([659, 880, 1175], 0.12);
    try {
      const res = await this.api('/api/groups/' + S.gid + '/ai', { question: '', interests: S.interests, budget: S.aiBudget || G.budget, external: !!S.gemini && !quiet });
      const ideas = res.ideas || [];
      this.setState({ aiIdeas: ideas, aiSource: res.source || '', aiFor: S.gid, ideasCount: quiet ? S.ideasCount : S.ideasCount + ideas.length });
      if (!quiet) this.toast(res.source === 'Gemini' ? (res.reply || 'Gemini found fresh ideas.') : /unavailable|no usable/.test(res.source || '') ? 'Gemini couldn\u2019t help just now, so Santa\u2019s own engine picked these.' : 'Fresh ideas are on the shelf below.');
    } catch (e) { if (!quiet) this.toast(e.message); }
    finally { this.setState({ thinking: false }); }
  }

  // ---------- social ----------
  received() { const G = this.state.gv; return G ? (G.messages || []).filter(m => m.direction === 'received' && m.kind !== 'Thank you') : []; }
  markSeen() { const S = this.state; if (!S.gid) return; try { localStorage.setItem('sv-seen-' + S.gid, String(this.received().length)); } catch (e) {} }
  unread() { const S = this.state; let seen = 0; try { seen = parseInt(localStorage.getItem('sv-seen-' + S.gid) || '0', 10) || 0; } catch (e) {} return Math.max(0, this.received().length - seen); }
  async sendMsg() {
    const S = this.state, G = S.gv; const t = S.draft.trim();
    if (!t || !G) return;
    if (!G.recipient) { this.toast('Unwrap your giftee in the Matching room before sending notes.'); return; }
    const gv = await this.tryAct('message', S.chatThread === 'santa' ? { body: t, direction: 'giver' } : { body: t });
    if (gv) { this.setState({ draft: '' }); this.chime([988]); }
  }

  // ---------- celebrate ----------
  storedTries(gid) { try { return parseInt(localStorage.getItem('sv-guesses-' + gid) || '0', 10) || 0; } catch (e) { return 0; } }
  async guess(p) {
    const S = this.state, G = S.gv; if (!G) return;
    if (G.phase === 'waiting') { this.toast('Guessing opens once names are drawn.'); return; }
    if (G.phase === 'revealed') { this.toast('The curtain is up. Scroll down to see every Santa!'); return; }
    if (!G.has_assignment) { this.toast('You\u2019re organising only, so there\u2019s no Santa for you to guess.'); return; }
    const gv = await this.tryAct('guess', { target: p.id });
    if (gv) { const n = S.guessTries + 1; try { localStorage.setItem('sv-guesses-' + S.gid, String(n)); } catch (e) {} this.setState({ guessTries: n }); this.chime([659, 784]); }
  }
  async sendCard(themeName, stickerName, msg) {
    const S = this.state, G = S.gv; if (!G) return;
    const target = S.cardTarget || (G.recipient && G.recipient.id);
    if (!target) { this.toast('Choose someone in the exchange to receive your card.'); return; }
    const gv = await this.tryAct('card', { body: msg, target, theme: (themeName + ' \u00B7 ' + stickerName).slice(0, 20) });
    if (gv) { this.setState({ cardSent: true }); this.toast('Your card is flying off by reindeer post.'); this.chime([784, 1046, 1318]); this.later(() => this.setState({ cardSent: false }), 2500); }
  }
  pickPhoto() {
    const G = this.state.gv; if (!G) return;
    if (this.state.me && this.state.me.demo) { this.toast('Photo uploads are switched off in the fictional demo.'); return; }
    if (this.photoInput) { this.photoInput.value = ''; this.photoInput.click(); }
  }
  async onPhoto(e) {
    const S = this.state; const f = e && e.target && e.target.files && e.target.files[0];
    if (!f || !S.gid) return;
    if (!/^image\/(jpeg|png)$/.test(f.type)) { this.toast('Choose a JPEG or PNG photo.'); return; }
    if (f.size > 1000000) { this.toast('That photo is over 1 MB. Try a smaller one.'); return; }
    const caption = (window.prompt('Add a caption for this memory (optional)', '') || '').slice(0, 100);
    const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(f); });
    try {
      const gv = await this.api('/api/groups/' + S.gid + '/photo', { data, caption });
      this.setState({ gv }); this.toast('Memory saved privately for your exchange.'); this.chime([784, 988]);
    } catch (err) { this.toast(err.message); }
  }
  async raiseCurtain() {
    const S = this.state, G = S.gv; if (!G) return;
    if (G.phase === 'revealed') { const o = !S.curtain; this.setState({ curtain: o }); if (o) { this.jingle(); this.toast('Ta-da! Every Santa is revealed.'); } return; }
    if (!G.organiser) { this.toast('The organiser raises the curtain when everyone has their gift.'); return; }
    if (G.phase !== 'matched') { this.toast('Draw names first. The curtain rises at the end of the exchange.'); return; }
    if (G.reveal_locked) { this.toast('The grand reveal opens on Christmas Day.'); return; }
    if (!window.confirm('Raise the curtain for everyone? Every Secret Santa in \u201C' + G.name + '\u201D will be revealed to the whole group. This can\u2019t be undone.')) return;
    const gv = await this.tryAct('ceremony', { confirm: true });
    if (gv) { this.setState({ curtain: true }); this.jingle(); this.toast('Ta-da! Every Santa is revealed.'); }
  }

  // ---------- workshop ----------
  async tryPairs(as) {
    const S = this.state, G = S.gv;
    if (!G) { this.setState({ access: 'part', accessText: 'Join or create an exchange first, then try again.' }); return; }
    const who = G.organiser ? 'organiser' : 'participant';
    const note = (as === 'org') === G.organiser ? '' : ' (You\u2019re the ' + who + ' here, so the request went out as you.)';
    try {
      const rows = await this.api('/api/groups/' + S.gid + '/pairs');
      this.setState({ access: 'org', accessText: '200 OK \u00B7 ' + rows.length + ' pairs returned. The grand reveal has happened, so the whole group may see them.' + note });
    } catch (e) {
      this.setState({ access: 'part', accessText: (e.status || 'Error') + (e.status === 403 ? ' Forbidden' : '') + ' \u00B7 ' + e.message + note });
    }
    this.chime([this.state.access === 'org' ? 880 : 330]);
  }

  // ---------- helpers ----------
  pad(n) { return String(n).padStart(2, '0'); }
  countdown() {
    const now = new Date(this.state.now);
    let x = new Date(now.getFullYear(), 11, 25);
    if (x - now < 0) x = new Date(now.getFullYear() + 1, 11, 25);
    let s = Math.max(0, Math.floor((x - now) / 1000));
    const d = Math.floor(s / 86400); s -= d * 86400;
    const h = Math.floor(s / 3600); s -= h * 3600;
    const m = Math.floor(s / 60); s -= m * 60;
    return { d: String(d), h: this.pad(h), m: this.pad(m), s: this.pad(s) };
  }
  money(v, cur) {
    try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency: cur || 'INR', maximumFractionDigits: 0 }).format(v); } catch (e) { return cur + ' ' + v; }
  }

  renderVals() {
    const S = this.state, P = this.pages(), page = S.page;
    const pg = P.find(p => p.key === page) || P[0];
    const target = P.find(p => p.key === S.doorTarget) || P[1];
    const go = (k) => () => this.go(k);
    const swCls = (on) => on ? 'switch on' : 'switch';
    const pill = (on) => on ? 'btn b-red b-sm' : 'btn b-ghost b-sm';

    // nav & map
    const navItems = P.map(p => ({ short: p.short, icon: p.icon, cls: p.key === page ? 'nl on' : 'nl', go: go(p.key) }));
    const nodeStyle = {
      home: ['#25362E', '#fff', '#141E19', 'Animated storytelling, interactive demo, PWA, notifications and easter eggs.'],
      account: ['#8C42F0', '#fff', '#5B21B6', 'Email or Google sign-in, festive avatars, sessions and account deletion.'],
      exchange: ['#2F7BFF', '#fff', '#1D4FB8', 'Groups, invites by link, code or QR, budgets, currencies and deadlines.'],
      matching: ['#2F6B4F', '#fff', '#1A2722', 'SmartMatch and SmartRepair, exclusions, gift protection and secret reveals.'],
      ai: ['#FFC23C', '#3A1D00', '#B86E00', 'Private wishlists, personalised picks, compatibility scores and shopping links.'],
      social: ['#FF3D8B', '#3A0016', '#B0175E', 'Anonymous messages, reporting and rate limits, thank-you notes and gift tracking.'],
      celebrate: ['#5FE0EC', '#06343A', '#0B8A97', 'Guess-your-Santa game, greeting cards, memories, the grand reveal and countdown.']
    };
    const node = (p) => ({ no: p.no, title: p.title, icon: p.icon, bg: nodeStyle[p.key][0], fg: nodeStyle[p.key][1], sh: nodeStyle[p.key][2], desc: nodeStyle[p.key][3], go: go(p.key), width: p.key === 'matching' ? 'min(780px, 100%)' : 'min(580px, 100%)' });
    const chainTop = P.slice(0, 4).map(node);
    const chainBranch = P.slice(4, 7).map(node);
    const mapItems = P.map((p, i) => ({ no: p.no, title: p.title, icon: p.icon, go: go(p.key), indent: i >= 4 && i <= 6 ? '28px' : '0', bg: p.key === page ? p.color : '#fff', fg: p.key === page ? '#fff' : '#25362E', border: p.key === page ? p.color : '#E8D6B4', here: p.key === page ? 'You are here' : 'Walk in' }));
    const nextMap = { account: ['exchange'], exchange: ['matching'], matching: ['ai', 'social', 'celebrate'], ai: ['social', 'celebrate', 'infra'], social: ['ai', 'celebrate', 'infra'], celebrate: ['ai', 'social', 'infra'], infra: ['home'] };
    const nextKeys = nextMap[page] || [];
    const nextDoors = nextKeys.map(k => { const p = P.find(x => x.key === k); return { title: p.title, no: p.no, color: p.color, go: go(k) }; });
    const nextTitle = page === 'matching' ? 'Three doors open at once.' : page === 'infra' ? 'Back to the front door.' : nextKeys.length > 1 ? 'Where to next?' : 'The next door awaits.';

    // home
    const orn = [
      ['6%', 150, '#o-stripe', '#FF3D8B', 120, 150, '0 0 120 150', 'pink striped'],
      ['16%', 70, '#o-ball', '#2F7BFF', 104, 130, '0 0 120 150', 'blue'],
      ['26%', 120, '#o-drop', '#8C42F0', 96, 120, '0 0 120 150', 'violet teardrop'],
      ['37%', 40, '#o-star', '#FFC23C', 100, 125, '0 0 120 150', 'golden star'],
      ['48%', 90, '#o-dots', '#B8434F', 110, 138, '0 0 120 150', 'red polka-dot'],
      ['59%', 30, '#o-finial', '#0FB5C7', 88, 140, '0 0 120 190', 'teal finial'],
      ['70%', 50, '#o-ball', '#2F6B4F', 124, 155, '0 0 120 150', 'green'],
      ['81%', 60, '#o-stripe', '#8C42F0', 110, 138, '0 0 120 150', 'violet striped'],
      ['92%', 150, '#o-drop', '#FF3D8B', 110, 138, '0 0 120 150', 'pink teardrop']
    ];
    const notes = [523, 587, 659, 784, 880, 1046, 1175, 1318, 1568];
    const ornaments = orn.map((o, i) => ({
      left: o[0], len: o[1], sym: o[2], color: o[3], w: o[4], h: o[5], vb: o[6], name: o[7], ml: -o[4] / 2,
      sw: (5 + (i % 4) * 0.9) + 's', dl: (-i * 0.7) + 's', cls: S.ringIdx === i ? 'ring' : '',
      ring: () => {
        this.focusAudio(1400);
        this.melodyPlaying = false;
        this.setState({ ringIdx: -1 });
        this.later(() => this.setState({ ringIdx: i }), 10);
        this.later(() => { if (this.state.ringIdx === i) this.setState({ ringIdx: -1 }); }, 950);
        this.chime([notes[i]]);
        this.rung.add(i);
        if (this.rung.size === orn.length) { this.rung.clear(); this.toast('You rang every ornament! The elves are applauding.'); }
      }
    }));
    const stockingCols = [['pink', '#FF3D8B', '#FFC23C'], ['violet', '#8C42F0', '#2F7BFF'], ['blue', '#2F7BFF', '#FF3D8B'], ['red', '#B8434F', '#2F6B4F']];
    const stockingLines = ['A pink stocking with a golden gift. Santa AI has more ideas in Room 5.', 'A violet surprise! Every stocking hides a little magic.', 'Blue and bright. Peek in the others too!', 'The red one is the classic. Ho ho ho!'];
    const stockings = stockingCols.map((c, i) => ({ name: c[0], color: c[1], giftColor: c[2], open: S.stockOpen === i, cls: S.stockOpen === i ? 'hang ring' : '', peek: () => { this.setState({ stockOpen: S.stockOpen === i ? -1 : i, stockingMsg: stockingLines[i] }); this.chime([660, 880]); } }));
    const isOrg = S.role === 'org';
    const roleSteps = isOrg
      ? [{ icon: '#i-users', bg: '#2F7BFF', text: 'Invite friends by link, code or QR' }, { icon: '#i-shuffle', bg: '#B8434F', text: 'Draw names with your own house rules' }, { icon: '#i-crown', bg: '#8C42F0', text: 'Host the grand reveal' }]
      : [{ icon: '#i-lock', bg: '#2F6B4F', text: 'See only your own giftee' }, { icon: '#i-sparkle', bg: '#C46F00', text: 'Get gift ideas from Santa AI' }, { icon: '#i-chat', bg: '#E0287A', text: 'Message your giftee anonymously' }];
    const demoNames = [['Isha', '#av-elf'], ['Aarav', '#av-deer'], ['Meera', '#av-penguin'], ['Kabir', '#av-snow'], ['Priya', '#av-ginger'], ['Rohan', '#av-bear'], ['Zoya', '#av-owl'], ['Dev', '#av-santa']];
    const demoPeople = demoNames.map((d, i) => ({ name: d[0], av: d[1], bg: i < 6 ? '#E8F5EC' : '#F6E7CC', op: i < 6 ? 1 : 0.55 }));
    const features = [
      { title: 'SmartMatch', icon: '#i-shuffle', color: '#B8434F', text: 'Fair pairings that respect couples, last year\u2019s matches and every house rule.', go: go('matching') },
      { title: 'SmartRepair', icon: '#i-wrench', color: '#2F6B4F', text: 'Someone drops out? The circle heals itself with the fewest possible changes.', go: go('matching') },
      { title: 'Santa AI', icon: '#i-sparkle', color: '#C46F00', text: 'Personalised gift ideas with compatibility scores, sized to your budget.', go: go('ai') },
      { title: 'Anonymous chat', icon: '#i-chat', color: '#E0287A', text: 'Ask about sizes and colours without ever revealing who you are.', go: go('social') },
      { title: 'Grand reveal', icon: '#i-crown', color: '#8C42F0', text: 'Raise the curtain together and finally discover who had whom.', go: go('celebrate') },
      { title: 'Invite in seconds', icon: '#i-qr', color: '#2F7BFF', text: 'Share a link, a six-letter code or a QR card. Everyone\u2019s in.', go: go('exchange') }
    ];
    const fBgs = ['#FFFBF2', '#F6E7CC', '#FFFBF2', '#F7DDE1', '#FFFBF2', '#D7EADF'], fRots = [-2, 1.5, -1, 2, -1.5, 1];
    features.forEach((f, i) => { f.bg = fBgs[i]; f.rot = fRots[i]; });
    const mq = ['Secret Santa made simple', 'More magic, less planning', 'The joy is in the surprise', 'Draw names in one tap'];
    const mq2 = ['Wishlists', 'SmartMatch', 'Anonymous chat', 'Grand reveal', 'Memories', 'Santa AI'];
    const marquee1 = mq.concat(mq, mq).map(t => ({ text: t })), marquee2 = mq2.concat(mq2, mq2).map(t => ({ text: t }));
    const jrStyle = { home: ['#FFFBF2', '#25362E'], account: ['#EBB8C6', '#25362E'], exchange: ['#BFD7FF', '#25362E'], matching: ['#E9B949', '#25362E'], ai: ['#FFFBF2', '#25362E'], social: ['#F7DDE1', '#25362E'], celebrate: ['#D7EADF', '#25362E'] };
    const jrTop = [];
    P.slice(0, 4).forEach((p, k) => {
      const st = 4 + k * 10;
      if (k) jrTop.push({ isArrow: true, isNode: false, range: 'contain ' + (st - 3) + '% contain ' + (st + 1) + '%' });
      jrTop.push({ isArrow: false, isNode: true, no: p.no, title: p.title, icon: p.icon, desc: nodeStyle[p.key][3], bg: jrStyle[p.key][0], fg: jrStyle[p.key][1], go: go(p.key), range: 'contain ' + st + '% contain ' + (st + 8) + '%' });
    });
    const jrBranch = P.slice(4, 7).map((p, k) => ({ no: p.no, title: p.title, icon: p.icon, desc: nodeStyle[p.key][3], bg: jrStyle[p.key][0], fg: jrStyle[p.key][1], go: go(p.key), range: 'contain ' + (50 + k * 8) + '% contain ' + (58 + k * 8) + '%' }));

    const snowLines = ['Brrr! Hello there, friend.', 'Try brushing the snow off a button. Go on!', 'My hat? Vintage. Very vintage.', 'Room 7 has a grand reveal. You didn\u2019t hear it from me.'];

    // ---------- shared real data ----------
    const me = S.me;
    const G = S.gv;
    const members = G ? (G.members || []) : [];
    const byId = {}; members.forEach(m => { byId[m.id] = m; });
    const playerIds = G ? (G.players || members.map(m => m.id)) : [];
    const players = playerIds.map(id => byId[id]).filter(Boolean);
    const cur = G ? G.currency : 'INR';
    const recipient = G && G.recipient;
    const gifteeName = recipient ? recipient.name : 'your giftee';
    const viewOrg = page === 'home' ? isOrg : S.dashRole === 'org';
    const pastel = PASTEL;

    // account
    const avNames = [['av-elf', 'Elf'], ['av-deer', 'Reindeer'], ['av-snow', 'Snowman'], ['av-penguin', 'Penguin'], ['av-ginger', 'Gingerbread'], ['av-bear', 'Polar bear'], ['av-santa', 'Santa'], ['av-owl', 'Owl']];
    const avatarOpts = avNames.map(a => ({ sym: '#' + a[0], name: a[1], on: S.avatar === a[0], border: S.avatar === a[0] ? '#B8434F' : '#E8D6B4', pick: () => this.setState({ avatar: a[0] }) }));
    const bgNames = [['Rose', '#FDE2EA'], ['Mint', '#DDF5E6'], ['Sky', '#DCEBFF'], ['Lilac', '#EDE3FF'], ['Butter', '#FFF1C9'], ['Peach', '#FFE1D2']];
    const bgOpts = bgNames.map(c => ({ name: c[0], hex: c[1], on: S.avBg === c[1], ring: S.avBg === c[1] ? '#B8434F' : '#fff', pick: () => this.setState({ avBg: c[1] }) }));
    const devIcon = (d) => /iPhone|Android/.test(d) ? ['#i-phone', '#E0287A'] : /iPad/.test(d) ? ['#i-tablet', '#8C42F0'] : ['#i-laptop', '#2F7BFF'];
    const sessions = S.sessionsList.map(s => {
      const ic = devIcon(s.device || '');
      return { id: s.id, name: s.device, meta: (s.current ? 'This browser \u00B7 signed in ' : 'Signed in ') + ago(s.created), icon: ic[0], bg: ic[1], current: !!s.current, gone: false, revocable: !s.current, op: 1, revoke: () => this.revokeSession(s.id, s.device) };
    });
    const shownName = me ? me.name : (S.dispName || 'friend');
    const shownEmail = me ? (me.demo ? 'Fictional demo guest \u00B7 ends after 2 hours' : me.email) : '';

    // exchange
    const kindSym = { Friends: '#s-gift', Family: '#s-gift2', College: '#s-bell', Work: '#s-star', Other: '#s-tree' };
    const gColors = ['#B8434F', '#2F6B4F', '#8C42F0', '#2F7BFF', '#C46F00', '#E0287A'];
    const phaseName = { waiting: 'Gathering', matched: 'Drawn', revealed: 'Revealed' };
    const phaseTag = { Gathering: ['#FFF3D6', '#8A4B00'], Drawn: ['#E8F5EC', '#25362E'], Revealed: ['#F1E9FE', '#5B21B6'], New: ['#EAF2FF', '#1D4FB8'] };
    const groupsV = S.glist.map((g, i) => {
      const ph = phaseName[g.phase] || 'New';
      return { name: g.name, sym: kindSym[g.kind] || '#s-gift', color: gColors[i % gColors.length], phase: ph, tagBg: phaseTag[ph][0], tagFg: phaseTag[ph][1],
        meta: g.count + (g.count === 1 ? ' person' : ' people') + ' \u00B7 ' + this.money(g.budget, g.currency) + ' each' + (g.role === 'organiser' ? ' \u00B7 You organise' : ''),
        role: g.role, on: g.id === S.gid, border: g.id === S.gid ? '#B8434F' : '#E8D6B4', pick: () => this.selectGroup(g.id) };
    });
    const organisedGroups = groupsV.filter(g => g.role === 'organiser');
    const joinedGroups = groupsV.filter(g => g.role !== 'organiser');
    const ed = S.edit;
    const grp = G
      ? { name: G.name, cur: ed.cur || G.currency, budget: ed.budget !== undefined ? ed.budget : G.budget, date: ed.date || localDate(G.event_date) }
      : { name: me ? 'No exchange yet' : 'Sign in to start', cur: 'INR', budget: '', date: '' };
    const lockSettings = !G || !G.organiser || G.phase !== 'waiting' || !!(me && me.demo && false);
    const grpPeople = players.map((p) => ({ name: p.name + (p.id === (me && me.id) ? ' (you)' : ''), bg: bgOf(p), av: avOf(p),
      canRemove: !!(G && G.organiser && p.id !== G.owner && G.phase !== 'revealed'), remove: () => this.removePerson(p) }));
    const codeCols = ['#B8434F', '#2F6B4F', '#8C42F0', '#2F7BFF', '#C46F00', '#E0287A'];
    const code = G ? G.code : '------';
    const codeChars = code.split('').map((ch, i) => ({ ch, bg: codeCols[i % codeCols.length] }));
    const inviteLink = G ? this.inviteLink() : 'Create or join an exchange to get a link';
    const dashTiles = !G ? [] : viewOrg
      ? [{ icon: '#i-users', color: '#2F7BFF', label: 'Joined', value: String(G.count), note: G.phase === 'waiting' ? (G.organiser_plays ? 'Share the code to invite more' : 'Plus you, organising only') : 'Joining closed after the draw' },
         { icon: '#i-coin', color: '#2F6B4F', label: 'Budget', value: this.money(G.budget, G.currency), note: 'Per gift, set by the organiser' },
         { icon: '#i-gift', color: '#B8434F', label: 'Gifts bought', value: G.ready + ' / ' + G.count, note: 'Progress only, never who bought what' },
         { icon: '#i-cal', color: '#8C42F0', label: 'Exchange day', value: shortDate(G.event_date), note: 'Gifts due by ' + shortDate(G.deadline) }]
      : [{ icon: '#i-lock', color: '#2F6B4F', label: 'Your giftee', value: recipient ? recipient.name : G.has_assignment ? 'Hidden' : 'Not drawn', note: recipient ? 'Keep it secret!' : G.has_assignment ? 'Revealed in the matching room' : 'Waiting for the organiser\u2019s draw' },
         { icon: '#i-sparkle', color: '#C46F00', label: 'Ideas saved', value: String(S.ideasCount), note: 'Picked with Santa AI' },
         { icon: '#i-chat', color: '#E0287A', label: 'Unread whispers', value: String(this.unread()), note: 'Read them in the social room' },
         { icon: '#i-truck', color: '#2F7BFF', label: 'Your gift', value: G.tracking === 'Shopping' ? 'Idea picked' : G.tracking === 'Purchased' ? 'Bought' : G.tracking, note: 'Update it in the social room' }];

    // matching
    const pos = this.boardGeometry(playerIds);
    const size = playerIds.length <= 8 ? 17 : Math.max(8, Math.round(17 * 8 / playerIds.length));
    const boardPeople = players.map((p) => ({
      name: p.name, av: avOf(p), bg: bgOf(p), bought: false, size: size + '%',
      left: (pos[p.id][0] / 460 * 100).toFixed(2) + '%', top: (pos[p.id][1] / 460 * 100).toFixed(2) + '%',
      op: 1, ring: '#fff', label: p.name,
      tap: () => this.toast(G && G.phase === 'revealed' ? 'The arrows show who gave to whom.' : 'Each Santa marks their own gift as bought in the social room. Nobody else sees who.')
    }));
    const revealPairsRaw = G && G.reveal ? G.reveal.map(r => [r.giver.id, r.recipient.id]) : [];
    const norm = this.edgePaths(revealPairsRaw, playerIds), hot = this.edgePaths([], playerIds);
    const phase = G ? G.phase : 'waiting';
    const stats = { changed: S.repaired ? S.lastChanged : 0, kept: phase !== 'waiting' && G ? Math.max(0, G.count - (S.repaired ? S.lastChanged : 0)) : 0, locked: G ? G.ready : 0 };
    const exclusions = (G && G.exclusions) || [];
    const nameOf = (id) => (byId[id] ? byId[id].name : 'Former participant');
    const defaultLog = !G ? [] : phase === 'waiting'
      ? [{ icon: '#i-sparkle', color: '#E08E00', text: G.count + (G.count === 1 ? ' elf is' : ' elves are') + ' waiting. ' + (G.organiser ? 'Choose your rules and press Draw names.' : 'The organiser will draw names soon.') }]
      : phase === 'matched'
        ? [{ icon: '#i-check', color: '#2F6B4F', text: 'Names are drawn. Each person can see only their own giftee.' }, { icon: '#i-lock', color: '#E08E00', text: 'The organiser runs the exchange without ever seeing the pairs.' }]
        : [{ icon: '#i-crown', color: '#8C42F0', text: 'The grand reveal has happened. Every arrow is now on the board.' }];
    const matchLog = S.log && S.logFor === S.gid ? S.log : defaultLog;
    const myGiftee = recipient ? recipient.name : (G && !G.plays ? 'No one, you\u2019re organising' : 'Not drawn yet');
    const dropOpts = this.dropOptions().map(m => ({ id: m.id, name: m.name }));
    const exPeople = players.map(p => ({ id: p.id, name: p.name }));
    const exList = exclusions.map(pair => ({ text: nameOf(pair[0]) + ' \u2192 ' + nameOf(pair[1]), remove: () => this.removeExclusion(pair) }));

    // AI
    const interestList = [['Books', '#i-card'], ['Coffee', '#i-gift'], ['Music', '#i-music'], ['Plants', '#i-sparkle'], ['Tech', '#i-laptop'], ['Art', '#i-wand'], ['Cooking', '#i-heart'], ['Games', '#i-play'], ['Travel', '#i-globe']];
    if (G && recipient && S.interestsFor !== S.gid + recipient.id) {
      // Start the chips from what the giftee wrote in their own wishlist.
      const rw = G.recipient_wishlist || {}; const txt = ((rw.interests || '') + ' ' + (rw.likes || '')).toLowerCase();
      const pre = interestList.map(c => c[0]).filter(n => txt.includes(n.toLowerCase()));
      Promise.resolve().then(() => this.setState({ interests: pre, interestsFor: S.gid + recipient.id }));
    }
    if (G && S.aiBudgetFor !== S.gid) Promise.resolve().then(() => this.setState({ aiBudget: G.budget, aiBudgetFor: S.gid }));
    const interestChips = interestList.map(c => { const on = S.interests.includes(c[0]); return { name: c[0], icon: c[1], on, cls: on ? 'chip on' : 'chip', toggle: () => this.setState({ interests: on ? S.interests.filter(x => x !== c[0]) : S.interests.concat([c[0]]) }) }; });
    const wishCols = ['#B8434F', '#8C42F0', '#2F7BFF', '#2F6B4F', '#E0287A'];
    const wishItems = this.wishItems();
    const budgetMax = G ? G.budget : 1000;
    const budgetMin = Math.max(1, Math.round(budgetMax * 0.2));
    const budgetStep = budgetMax >= 1000 ? 50 : budgetMax >= 100 ? 5 : 1;
    const aiBudget = Math.min(budgetMax, Math.max(budgetMin, S.aiBudget || budgetMax));
    const recStyles = [['#s-gift', '#FFE1D2', '#C7772F'], ['#s-gift2', '#F6E7CC', '#8B4A22'], ['#s-star', '#EDE3FF', '#8C42F0'], ['#s-bell', '#DCEBFF', '#2F7BFF'], ['#s-gift2', '#FFE1EC', '#FF3D8B'], ['#s-tree', '#DDF5E6', '#2F6B4F']];
    const ideas = S.aiFor === S.gid && S.aiIdeas ? S.aiIdeas : [];
    const recs = ideas.map((c, i) => {
      const st = recStyles[hashOf(c.title) % recStyles.length];
      const score = c.score;
      return { name: c.title, sym: st[0], bg: st[1], fg: st[2], price: '~' + this.money(c.low, c.currency) + '\u2013' + this.money(c.high, c.currency), score, dash: (score / 100 * 182.2).toFixed(1) + ' 182.2', ringColor: score >= 80 ? '#2F6B4F' : score >= 65 ? '#E08E00' : '#B8434F', why: c.reason, link: c.url };
    });
    const recTitle = !G ? 'Ask Santa for ideas' : !recipient ? (G.has_assignment ? 'Unwrap your giftee first, then ask Santa' : 'Santa AI opens after the draw') : S.aiFor === S.gid ? recs.length + ' picks for ' + recipient.name + ' under ' + this.money(aiBudget, cur) : 'Ask Santa about ' + recipient.name;

    // social
    const thread = S.chatThread;
    const msgs = G ? (G.messages || []).filter(m => m.kind !== 'Thank you' && m.thread === thread) : [];
    const messages = msgs.map((m) => {
      const mine = m.direction === 'sent';
      return {
        who: mine ? (thread === 'giftee' ? 'You (Secret Santa)' : 'You') : (thread === 'giftee' ? 'Giftee' : 'Your Secret Santa'), align: mine ? 'flex-end' : 'flex-start',
        bg: m.reported ? '#F6E7CC' : mine ? '#B8434F' : '#fff', fg: m.reported ? '#5B6A5F' : mine ? '#fff' : '#25362E',
        radius: mine ? '22px 22px 6px 22px' : '22px 22px 22px 6px',
        text: m.reported ? 'Reported. Hidden while the organiser takes a look.' : m.body,
        canReport: !mine && !m.reported,
        report: () => this.tryAct('report', { message_id: m.id }, 'Thanks. That message is hidden and queued for review.')
      };
    });
    const sentRecent = G ? (G.messages || []).filter(m => m.direction === 'sent' && (S.now - new Date(m.time).getTime()) < 60000).length : 0;
    const rateLeft = Math.max(0, 5 - sentRecent);
    const stepsDef = [['Idea picked', '#i-sparkle'], ['Bought', '#i-tag'], ['Wrapped', '#i-gift'], ['Delivered', '#i-truck']];
    const stage = G ? STEPS.indexOf(G.tracking) : -1;
    const trackSteps = stepsDef.map((s, i) => { const done = i <= stage; return { label: s[0], icon: s[1], on: i === stage, dot: done ? '#2F6B4F' : '#C9B79C', bg: i === stage ? '#E8F5EC' : '#fff', border: i === stage ? '#2F6B4F' : '#E8D6B4',
      set: () => { if (!recipient) { this.toast('Unwrap your giftee first, then track your gift here.'); return; } this.tryAct('tracking', { status: STEPS[i] }).then(gv => { if (gv) this.chime([523 + i * 110]); }); } }; });
    const noteBgs = ['#FFE1EC', '#FFF1C9', '#DDF5E6', '#DCEBFF', '#EDE3FF'], noteRots = [-3, 2, -1.5, 2.5, -2];
    const thankNotes = G ? (G.messages || []).filter(m => m.kind === 'Thank you' && m.direction === 'received').map((m, i) => ({ text: m.body, bg: noteBgs[i % noteBgs.length], rot: noteRots[i % noteRots.length] })) : [];

    // celebrate
    const mySanta = G && G.reveal && me ? (G.reveal.find(r => r.recipient.id === me.id) || {}).giver : null;
    const suspects = players.filter(p => !me || p.id !== me.id).map(p => {
      const isSanta = !!(mySanta && mySanta.id === p.id), mine = G && G.guess === p.id;
      return { name: p.name, av: avOf(p), bg: bgOf(p), ring: isSanta ? '#E08E00' : mine ? '#B8434F' : '#fff', tag: isSanta ? 'Your Santa!' : G && G.phase === 'revealed' ? 'Not me' : mine ? 'Your guess' : 'Suspect', tagColor: isSanta ? '#8A4B00' : mine ? '#8E2B36' : '#2F6B4F', guess: () => this.guess(p) };
    });
    const guessName = G && G.guess ? nameOf(G.guess) : '';
    const guessMsg = !G ? '' : G.phase === 'revealed'
      ? (mySanta ? (G.guess_correct ? 'Spot on! ' + mySanta.name + ' was your Secret Santa all along. Ho ho ho!' : guessName ? 'So close! It was ' + mySanta.name + ', not ' + guessName + '.' : 'Your Secret Santa was ' + mySanta.name + '!') : 'The curtain is up. Every Santa is revealed below.')
      : G.phase === 'matched' ? (!G.has_assignment ? 'You\u2019re organising only, so there\u2019s no Santa to guess.' : guessName ? 'You suspect ' + guessName + '. Change your mind any time before the grand reveal.' : 'Pick the elf you suspect. Your latest guess is the one that counts.')
        : 'Guessing opens once names are drawn.';
    const fromSanta = G ? (G.messages || []).filter(m => m.direction === 'received' && m.thread === 'santa' && m.kind !== 'Thank you').length : 0;
    const cardsIn = G ? (G.cards || []).length : 0;
    const clues = [{ text: 'Your Santa has sent you ' + fromSanta + (fromSanta === 1 ? ' secret note.' : ' secret notes.') }, { text: 'You\u2019ve received ' + cardsIn + (cardsIn === 1 ? ' greeting card.' : ' greeting cards.') }, { text: 'Answers arrive at the grand reveal. Not even the organiser knows before then.' }];
    const themes = [['Red', '#AE3C48', '#fff'], ['Green', '#2F6B4F', '#fff'], ['Night', '#1C1554', '#FFE38A'], ['Berry', '#B0175E', '#fff'], ['Snow', '#FFFBF2', '#AE3C48']];
    const cardThemes = themes.map((t, i) => ({ name: t[0], bg: t[1], on: S.cardTheme === i, ring: S.cardTheme === i ? '#FFC23C' : 'rgba(255,255,255,.6)', pick: () => this.setState({ cardTheme: i }) }));
    const stk = [['Tree', '#s-tree', '0 0 100 120'], ['Snowman', '#s-snowman', '0 0 140 180'], ['Gift', '#s-gift', '0 0 100 100'], ['Bells', '#s-bell', '0 0 100 100'], ['Wreath', '#s-wreath', '0 0 100 100']];
    const stickers = stk.map((s, i) => ({ name: s[0], sym: s[1], vb: s[2], on: S.sticker === i, ring: S.sticker === i ? '#FFC23C' : '#fff', pick: () => this.setState({ sticker: i }) }));
    const cardRecipients = players.filter(p => !me || p.id !== me.id);
    const cardTarget = S.cardTarget || (recipient && recipient.id) || (cardRecipients[0] && cardRecipients[0].id) || '';
    const cardRecipient = cardRecipients.find(p => p.id === cardTarget);
    const cardMsg = S.cardTouched ? S.cardMsg : 'Merry Christmas' + (cardRecipient ? ', ' + cardRecipient.name : '') + '!';
    const rots = [-3, 2, -2, 3, -1.5, 2.5];
    const memories = (G ? G.gallery || [] : []).map((p, i) => ({ cap: p.caption || 'A Christmas memory', img: '/api/groups/' + S.gid + '/photo/' + p.key, bg: '#F6E7CC', a: '', ax: 0, ac: '', b: '', bx: 0, bc: '', rot: rots[i % rots.length], open: () => this.setState({ lightbox: i }) }));
    const lbm = memories[S.lightbox] || memories[0] || { cap: '', img: '', bg: '#F6E7CC', a: '', ax: 0, ac: '', b: '', bx: 0, bc: '' };
    const revealPairs = G && G.reveal ? G.reveal.map(r => ({ from: r.giver.name, to: r.recipient.name, av: avOf(r.giver) })) : [];

    // infra
    const H = S.health || {};
    const endpoints = [['GET', '/api/health'], ['GET', '/api/me'], ['GET', '/api/groups'], ['POST', '/api/groups/{id}/action']].map(e => ({ method: e[0], path: e[1], bg: e[0] === 'GET' ? '#2F6B4F' : '#2F7BFF' }));
    const dbCloud = H.storage === 'dynamodb', s3 = H.photos === 's3';
    const acc = { idle: ['Press a button to send a real request to the server.', '#F6E7CC', '#25362E'], part: [S.accessText, '#FDEBEE', '#6F222C'], org: [S.accessText, '#E8F5EC', '#25362E'] }[S.access];
    const testNames = ['Matching respects every exclusion', 'SmartRepair changes the fewest pairs', 'Purchased gifts stay protected', 'Participants only see their own giftee', 'Messages are rate limited', 'Uploads stay private'];
    const tests = testNames.map((n, i) => { const done = i <= S.testStep; return { name: n, icon: done ? '#i-check' : '#i-play', bg: done ? '#2F6B4F' : '#BFA98A' }; });

    const cardT = themes[S.cardTheme];
    const cd = this.countdown();
    const doorPhase = S.door;
    const storageToast = () => this.toast('Storage is chosen on the server (STORAGE_MODE and S3_BUCKET in .env). This switch shows what is live right now.');

    return Object.assign({
      // shell
      setRoot: this.setRoot, setCanvas: this.setCanvas, onMove: this.onMove, onDown: this.onDown,
      isHome: page === 'home', isAccount: page === 'account', isExchange: page === 'exchange', isMatching: page === 'matching', isAI: page === 'ai', isSocial: page === 'social', isCelebrate: page === 'celebrate', isInfra: page === 'infra',
      navItems, mapItems, chainTop, chainBranch, nextDoors, nextTitle, showNext: nextDoors.length > 0,
      goHome: go('home'), goAccount: go('account'), goExchange: go('exchange'), goMatching: go('matching'), goAI: go('ai'), goInfra: go('infra'),
      createExchange: () => this.go(me ? 'exchange' : 'account'),
      startDemo: (e) => this.startDemo(e),
      openMap: () => this.setState({ mapOpen: true }), closeMap: () => this.setState({ mapOpen: false }), mapOpen: S.mapOpen,
      soundCls: S.sound ? 'iconbtn on' : 'iconbtn', soundIcon: S.sound ? '#i-vol' : '#i-volx', soundLabel: S.sound ? 'Turn festive sounds off' : 'Turn festive sounds on',
      toggleSound: () => { const on = !S.sound; this.setState({ sound: on }); if (on) this.later(() => { this.startAmbient(); this.chime([784, 988, 1175]); }, 40); else this.stopAmbient(); },
      snowCls: S.snowOn ? 'iconbtn on' : 'iconbtn', snowLabel: S.snowOn ? 'Stop the snowfall' : 'Let it snow',
      toggleSnow: () => { const on = !S.snowOn; this.setState({ snowOn: on }); if (on && !this.reduced()) this.startSnow(); else this.stopSnow(); },
      accountLabel: me ? me.name : 'Sign in',
      doorPhase, doorHidden: doorPhase === 'idle' ? 'true' : 'false', doorTitle: target.title, doorColor: target.color,
      toastOn: !!S.toast, toastMsg: S.toast,
      installApp: () => this.toast('SantaVerse is ready to install from your browser menu.'),
      toggleNotify: () => { this.setState({ notify: !S.notify }); this.toast(S.notify ? 'Notifications paused.' : 'We\u2019ll ring a little bell when something happens.'); },
      notifyLabel: S.notify ? 'Notifications on' : 'Notify me',
      cd,
      // home
      ornaments, stockings, stockingMsg: S.stockingMsg,
      stackCls: S.stackOpen ? 'stack-wrap pop' : 'stack-wrap', stackOpen: S.stackOpen, stackMsg: S.stackMsg,
      openStack: () => {
        const eggs = ['You found the hidden elf workshop! Now ring every ornament from left to right.', 'A golden star for you. Try tapping the snowman further down.', 'Sweep the snow off any button with your cursor. It\u2019s oddly satisfying.'];
        this.setState({ stackOpen: true, stackMsg: eggs[Math.floor(Math.random() * eggs.length)] });
        this.chime([659, 784, 988, 1318], 0.08);
        clearTimeout(this.stackT); this.stackT = this.later(() => this.setState({ stackOpen: false }), 4200);
      },
      roleOrgCls: pill(viewOrg), rolePartCls: pill(!viewOrg), setOrg: () => this.setDashRole('org'), setPart: () => this.setDashRole('part'),
      isOrg: viewOrg, isPart: !viewOrg, roleSteps, demoPeople,
      roleHeadBg: isOrg ? '#AE3C48' : '#2F6B4F', roleAvatar: isOrg ? '#av-santa' : '#av-elf', roleWho: isOrg ? 'Organiser dashboard' : 'Participant view', roleBadge: isOrg ? 'You run this' : 'Your secret',
      toggleDemoReveal: () => this.setState({ demoReveal: !S.demoReveal }), demoRevealHint: S.demoReveal ? 'You are Secret Santa for' : 'Tap to reveal your giftee', demoRevealName: S.demoReveal ? 'Kabir' : 'Shhh… it\u2019s a secret',
      features, marquee1, marquee2, jrTop, jrBranch,
      snowmanCls: S.waving ? 'waving' : '', snowmanTalk: S.snowmanTalk, snowmanLine: snowLines[S.snowmanN % snowLines.length],
      pokeSnowman: () => { this.setState({ waving: true, snowmanTalk: true, snowmanN: S.snowmanN + (S.snowmanTalk ? 1 : 0) }); this.chime([523, 659]); clearTimeout(this.snT); this.snT = this.later(() => this.setState({ waving: false, snowmanTalk: false }), 3200); },
      // account
      signedOut: !me, signedIn: !!me, authIsIn: S.authTab === 'in', authIsUp: S.authTab === 'up',
      authInCls: pill(S.authTab === 'in'), authUpCls: pill(S.authTab === 'up'),
      setAuthIn: () => this.setState({ authTab: 'in', authErr: '' }), setAuthUp: () => this.setState({ authTab: 'up', authErr: '' }),
      email: S.email, pw: S.pw, dispName: S.dispName,
      onEmail: (e) => this.setState({ email: e.target.value }), onPw: (e) => this.setState({ pw: e.target.value }), onDispName: (e) => this.setState({ dispName: e.target.value }),
      authError: !!S.authErr, authErrorText: S.authErr, authSubmitLabel: S.busy ? 'One moment…' : S.authTab === 'in' ? 'Sign in' : 'Create my account',
      submitAuth: () => this.submitAuth(),
      googleSignIn: () => this.googleSignIn(),
      signOut: () => this.signOut(), shownName, shownEmail,
      avSym: '#' + S.avatar, avBg: S.avBg, avatarOpts, bgOpts,
      saveAvatar: () => this.saveAvatar(),
      sessions, revokeAll: () => this.revokeSession(null),
      delText: S.delText, onDelText: (e) => this.setState({ delText: e.target.value }), delDisabled: S.delText.trim() !== 'DELETE', deleted: S.deleted,
      deleteAccount: () => this.deleteAccount(),
      // exchange
      groups: groupsV, organisedGroups, joinedGroups, hasOrganised: organisedGroups.length > 0, hasJoined: joinedGroups.length > 0,
      grp, grpCount: G ? G.count : 0, grpPeople, budgetBad: S.budgetBad, lockSettings, isGroupOrganiser: !!(G && G.organiser),
      newGroupName: S.newGroupName, onNewGroupName: (e) => this.setState({ newGroupName: e.target.value }),
      addGroup: () => this.createGroup(),
      canDeleteGroup: !!(G && G.organiser && me && !me.demo), deleteGroup: () => this.deleteGroup(),
      newPlays: S.newPlays, newPlaysCls: swCls(S.newPlays), toggleNewPlays: () => this.setState({ newPlays: !S.newPlays }),
      joinInput: S.joinInput, onJoinInput: (e) => this.setState({ joinInput: e.target.value }), joinGroup: () => this.joinByCode(S.joinInput),
      onBudget: (e) => { const v = parseFloat(e.target.value); this.setState({ budgetBad: !(v > 0) }); this.queueSettings({ budget: isNaN(v) ? 0 : v }, 800); },
      onCur: (e) => this.queueSettings({ cur: e.target.value }), onDate: (e) => { if (e.target.value) this.queueSettings({ date: e.target.value }, 400); },
      newPerson: S.newPerson, onNewPerson: (e) => this.setState({ newPerson: e.target.value }),
      addPerson: () => {
        const n = S.newPerson.trim(); if (!n) return;
        if (!G) { this.toast('Create an exchange first, then invite people.'); return; }
        this.copyText(this.inviteLink());
        this.setState({ newPerson: '' }); this.chime([784]);
        this.toast('Invite link copied. Send it to ' + n.split('@')[0] + ' so they can join with code ' + G.code + '.');
      },
      inviteLink, joinCode: code, codeChars, qrPath: G ? S.qr.path : '', qrSize: S.qr.size || 21,
      copyLabel: S.copied ? 'Copied!' : 'Copy link', copyIcon: S.copied ? '#i-check' : '#i-copy',
      copyLink: () => { if (!G) { this.toast('Create or join an exchange first.'); return; } this.copyText(inviteLink); this.setState({ copied: true }); this.later(() => this.setState({ copied: false }), 2000); },
      newCode: () => { if (!G || !this.needOrganiser()) return; this.tryAct('new_code', {}, 'Fresh code ready. The old one no longer works.').then(gv => { if (gv) this.chime([988]); }); },
      dashTiles,
      // matching
      boardPeople, edgeLines: norm.lines, edgeHeads: norm.heads, hotLines: hot.lines, hotHeads: hot.heads, edgeAnim: S.flip ? 'ea' : 'eb',
      centerSpin: S.drawing ? 'spin-fast' : 'bob', boardStatus: S.drawing ? 'Shuffling…' : phase === 'revealed' ? 'Revealed!' : phase === 'matched' ? (S.repaired ? 'Repaired!' : 'Drawn!') : 'Ready',
      ruleCouple: exclusions.length > 0, ruleRepeat: G ? G.avoid_previous !== false : true, ruleProtect: true,
      ruleCoupleCls: swCls(exclusions.length > 0), ruleRepeatCls: swCls(G ? G.avoid_previous !== false : true), ruleProtectCls: swCls(true),
      coupleNote: exclusions.length ? '(' + exclusions.length + (exclusions.length === 1 ? ' pair)' : ' pairs)') : '(pick them below)',
      repeatLabel: G && G.round > 1 ? 'No repeats from round ' + (G.round - 1) : 'No repeats from last round',
      toggleRuleCouple: () => { if (!this.needOrganiser()) return; this.toast(exclusions.length ? 'Remove a kept-apart pair with its cross below.' : 'Pick two people below and press Keep apart.'); },
      toggleRuleRepeat: () => { if (!this.needOrganiser()) return; if (phase !== 'waiting') { this.toast('Rules are locked after the draw. Reset first to change them.'); return; } this.tryAct('avoid_previous', { enabled: !(G.avoid_previous !== false) }); },
      toggleRuleProtect: () => this.toast('Bought gifts are always protected. SmartRepair never moves a gift that\u2019s already bought.'),
      canRule: !!(G && G.organiser && phase === 'waiting'), exPeople, exList, hasEx: exList.length > 0,
      exGiver: S.exGiver, exRecipient: S.exRecipient, onExGiver: (e) => this.setState({ exGiver: e.target.value }), onExRecipient: (e) => this.setState({ exRecipient: e.target.value }),
      exBoth: S.exBoth, exBothCls: swCls(S.exBoth), toggleExBoth: () => this.setState({ exBoth: !S.exBoth }), addExclusion: () => this.addExclusion(),
      canOrganiseMatching: !!(G && G.organiser), drawNames: () => this.drawNames(), drawing: S.drawing, resetMatch: () => this.resetMatch(), repairMatch: () => this.repairMatch(),
      dropOpts, dropPick: S.dropPick || (dropOpts[0] ? dropOpts[0].id : ''), onDropPick: (e) => this.setState({ dropPick: e.target.value }),
      stats, matchLog,
      peekEnvelope: () => this.peekEnvelope(),
      envLabel: S.peek ? 'Seal the envelope' : 'Open the envelope to see your giftee', letterTop: S.peek ? '-40%' : '14%', flapTf: S.peek ? 'rotateX(180deg)' : 'none', flapZ: S.peek ? 0 : 3, letterOp: S.peek ? 1 : 0, myGiftee,
      // ai
      wishlist: wishItems.map((w, i) => ({ text: w, color: wishCols[i % wishCols.length], remove: () => this.saveWish(wishItems.filter((_, j) => j !== i)) })),
      newWish: S.newWish, onNewWish: (e) => this.setState({ newWish: e.target.value }),
      addWish: () => { const w = S.newWish.trim(); if (!w) return; if (!G) { this.toast('Create or join an exchange first.'); return; } this.saveWish(wishItems.concat([w.replace(/;/g, ',')])).then(gv => { if (gv) { this.setState({ newWish: '' }); this.chime([880]); } }); },
      shareAI: !!(G && G.wishlist && G.wishlist.share_ai), shareAICls: swCls(!!(G && G.wishlist && G.wishlist.share_ai)),
      toggleShareAI: () => { if (!G) return; const on = !(G.wishlist && G.wishlist.share_ai); this.saveWish(wishItems, on).then(gv => { if (gv) this.toast(on ? 'Santa AI may now read your wishlist when your Santa asks Gemini for ideas.' : 'Your wishlist stays off Gemini. Santa AI\u2019s own engine can still use it.'); }); },
      gifteeName,
      interestChips, aiBudget, aiBudgetMin: budgetMin, aiBudgetMax: budgetMax, aiBudgetStep: budgetStep, aiBudgetLabel: this.money(aiBudget, cur), onAiBudget: (e) => this.setState({ aiBudget: parseFloat(e.target.value) || budgetMax }),
      gemini: S.gemini, geminiCls: swCls(S.gemini),
      toggleGemini: () => {
        if (!S.gemini && S.health && !S.health.gemini) { this.toast('Gemini isn\u2019t switched on for this server. Santa AI\u2019s own engine still works.'); return; }
        const on = !S.gemini; this.setState({ gemini: on });
        if (on && G && recipient && !G.recipient_ai_opt_in) this.toast(recipient.name + ' hasn\u2019t let Gemini read their wishlist, so it only sees the interests you pick here.');
      },
      askLabel: S.thinking ? 'Santa is thinking…' : 'Ask Santa AI',
      askSanta: () => this.askSanta(false),
      recs, noRecs: S.aiFor === S.gid && recs.length === 0, recTitle, aiEngine: S.aiSource === 'Gemini' ? 'Enhanced with Gemini' : 'Santa AI recommender',
      // social
      chatTitle: thread === 'giftee' ? 'Chat with your giftee' : 'Chat with your Secret Santa',
      chatSub: thread === 'giftee' ? 'You appear as "Secret Santa". They appear as "Giftee".' : 'You appear as "Giftee". They appear as "Secret Santa".',
      threadGifteeCls: pill(thread === 'giftee'), threadSantaCls: pill(thread === 'santa'),
      setThreadGiftee: () => this.setState({ chatThread: 'giftee' }), setThreadSanta: () => this.setState({ chatThread: 'santa' }),
      messages, typing: false, draft: S.draft, onDraft: (e) => this.setState({ draft: e.target.value }),
      rateLeft, ratePct: rateLeft * 20, rateColor: rateLeft > 2 ? '#2F6B4F' : rateLeft > 0 ? '#E08E00' : '#B8434F',
      sendDisabled: rateLeft <= 0 || S.busy,
      sendMsg: () => this.sendMsg(),
      safety: [{ icon: '#i-shield', bg: '#2F6B4F', title: 'Identities stay masked', text: 'Names become Santa and Giftee in every message.' }, { icon: '#i-flag', bg: '#B8434F', title: 'Report in one tap', text: 'Anything unkind is hidden instantly and reviewed.' }, { icon: '#i-history', bg: '#8C42F0', title: 'Gentle rate limits', text: 'Five messages a minute keeps chats friendly and spam-free.' }],
      trackSteps, trackPct: (Math.max(0, stage) / 3 * 100).toFixed(0),
      notes: thankNotes, noteDraft: S.noteDraft, onNoteDraft: (e) => this.setState({ noteDraft: e.target.value }),
      addNote: () => { const t = S.noteDraft.trim(); if (!t || !G) return; if (!G.has_assignment) { this.toast('Thank-you notes open after the draw.'); return; } this.tryAct('thank_you', { body: t }, 'Your thank-you is on its way to your Secret Santa.').then(gv => { if (gv) { this.setState({ noteDraft: '' }); this.chime([784, 988]); } }); },
      // celebrate
      playCarol: () => { if (!S.sound) { this.setState({ sound: true }); this.later(() => this.jingle(), 40); } else this.jingle(); },
      guessCount: S.guessTries, clues,
      suspects, guessMsg, guessColor: G && G.guess_correct ? '#2F6B4F' : '#25362E',
      cardThemes, stickers, cardBg: cardT[1], cardInk: cardT[2], stickerSym: stk[S.sticker][1], stickerVb: stk[S.sticker][2],
      cardRecipients, cardTarget, onCardTarget: (e) => this.setState({ cardTarget: e.target.value, cardTouched: false }),
      cardMsg, onCardMsg: (e) => this.setState({ cardMsg: e.target.value, cardTouched: true }),
      cardSendLabel: S.cardSent ? 'Card sent!' : 'Send the card',
      sendCard: () => this.sendCard(themes[S.cardTheme][0], stk[S.sticker][0], cardMsg),
      memories, noMemories: memories.length === 0, lightbox: S.lightbox >= 0 && memories.length > 0, lb: lbm, closeLightbox: () => this.setState({ lightbox: -1 }),
      setPhotoInput: this.setPhotoInput, pickPhoto: () => this.pickPhoto(), onPhoto: (e) => this.onPhoto(e),
      stageCls: S.curtain && phase === 'revealed' ? 'opened' : '', curtainLabel: S.curtain && phase === 'revealed' ? 'Close the curtain' : G && G.reveal_locked ? 'Opens on Christmas Day' : 'Raise the curtain', revealLocked: !!(G && G.reveal_locked), revealPairs,
      raiseCurtain: () => this.raiseCurtain(),
      // infra
      endpoints, dbCloud, s3, dbCls: swCls(dbCloud), s3Cls: swCls(s3),
      toggleDb: storageToast, toggleS3: storageToast,
      storageNote: (S.health ? 'Live right now: ' : '') + (dbCloud ? 'AWS DynamoDB' : 'SQLite') + ' keeps the data and ' + (s3 ? 'a private S3 bucket' : 'private local storage') + ' keeps the photos. Switching is one setting, no code changes.',
      tryAsPart: () => this.tryPairs('part'), tryAsOrg: () => this.tryPairs('org'),
      accessMsg: acc[0], accessBg: acc[1], accessFg: acc[2],
      tests, testsRunning: S.testsRunning, testsLabel: S.testsRunning ? 'Running…' : S.testStep >= testNames.length - 1 ? 'All green! Run again' : 'Run the test suite',
      runTests: () => { if (S.testsRunning) return; this.setState({ testsRunning: true, testStep: -1 }); testNames.forEach((_, i) => this.later(() => { this.setState({ testStep: i }); this.chime([523 + i * 90]); if (i === testNames.length - 1) this.setState({ testsRunning: false }); }, 420 * (i + 1))); }
    });
  }
}

  try {
    if (typeof Vue === "undefined") throw new Error("Vue did not load from /vendor/vue.global.prod.js.");
    const pages = ["home", "account", "exchange", "matching", "ai", "social", "celebrate", "infra"];
    const want = new URLSearchParams(location.search).get("page");
    const inst = new Component({ startPage: pages.includes(want) ? want : "home" });
    inst.state = Vue.reactive(inst.state);
    const app = Vue.createApp({
      template: document.getElementById("sv-template").textContent,
      setup() {
        const V = Vue.computed(() => inst.renderVals());
        Vue.onMounted(() => inst.componentDidMount && inst.componentDidMount());
        Vue.onBeforeUnmount(() => inst.componentWillUnmount && inst.componentWillUnmount());
        return { V };
      }
    });
    app.config.errorHandler = (error, instance, info) => {
      const detail = error && error.message ? error.message : String(error);
      window.__svShowBootError(detail + "\n\nVue phase: " + info);
    };
    app.config.warnHandler = (message) => {
      if (/Failed|error|invalid|missing/i.test(message)) window.__svShowBootError("Vue warning: " + message);
    };
    app.mount("#app");
  } catch (error) {
    if (window.__svShowBootError) window.__svShowBootError(error);
    else throw error;
  }
})();
