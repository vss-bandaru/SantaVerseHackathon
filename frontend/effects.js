"use strict";
/* Motion layer (v1.2): interactive tsParticles snow, GSAP (SplitText, MotionPath, ScrollTrigger), canvas-confetti.
   Reduced motion switches off snow, sway, shimmer, sleigh, cursor trail, tilt and parallax; the page stays complete.
   Everything pauses while the tab is hidden. Each library is optional: if one fails to load, the page still works. */
(function(){
const reduced=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
const desktop=()=>!!(window.matchMedia&&matchMedia("(pointer: fine)").matches)&&innerWidth>900;
const mobile=()=>innerWidth<720;
const G=()=>window.gsap;
// Capture canvas-confetti now: app.js later defines its own global confetti() wrapper.
const confettiLib=typeof window.confetti==="function"?window.confetti:null;
const bag={tweens:[],listeners:[],timers:[],snow:[],split:null};
const on=(t,ev,fn,opt)=>{t.addEventListener(ev,fn,opt);bag.listeners.push([t,ev,fn,opt])};
const every=(ms,fn)=>{bag.timers.push(setInterval(fn,ms))};
const later=(ms,fn)=>{bag.timers.push(setTimeout(fn,ms))};
const track=t=>{if(t)bag.tweens.push(t);return t};
function cleanup(){bag.tweens.forEach(t=>{try{t.kill()}catch{}});bag.listeners.forEach(([t,e,f,o])=>t.removeEventListener(e,f,o));bag.timers.forEach(id=>{clearInterval(id);clearTimeout(id)});
 bag.snow.forEach(c=>{try{c.destroy()}catch{}});try{bag.split&&bag.split.revert()}catch{}
 Object.assign(bag,{tweens:[],listeners:[],timers:[],snow:[],split:null});document.querySelectorAll(".trail-star").forEach(n=>n.remove())}

/* ---------- snow you can play with ---------- */
let pluginsReady=null;
function loadPlugins(){const T=window.tsParticles;if(!T||!window.loadSnowPreset)return Promise.reject(new Error("no tsParticles"));
 pluginsReady=pluginsReady||(async()=>{await window.loadSnowPreset(T);if(window.loadInteractivityPlugin){await window.loadInteractivityPlugin(T);
  if(window.loadExternalRepulseInteraction)await window.loadExternalRepulseInteraction(T);if(window.loadExternalPushInteraction)await window.loadExternalPushInteraction(T)}})();return pluginsReady}
async function heroSnow(host){if(!host||reduced())return;try{await loadPlugins()}catch{return}
 const m=mobile(),touch=!desktop();
 const layers=[{n:m?26:80,size:[.8,1.8],speed:[.3,.7],op:[.35,.7]},{n:m?14:44,size:[2,3.4],speed:[.7,1.3],op:[.6,.9]},{n:m?6:16,size:[4,6.5],speed:[1.2,2],op:[.85,1]}];
 for(let i=0;i<layers.length;i++){const L=layers[i];if(!host.isConnected)return;const div=document.createElement("div");div.className="snow-layer";host.appendChild(div);
  try{const c=await window.tsParticles.load({element:div,options:{preset:"snow",fullScreen:{enable:false},background:{color:{value:"transparent"}},detectRetina:true,fpsLimit:60,pauseOnBlur:true,pauseOnOutsideViewport:true,
    particles:{number:{value:L.n},color:{value:["#FEF9E1","#BAD7E9"]},opacity:{value:{min:L.op[0],max:L.op[1]}},size:{value:{min:L.size[0],max:L.size[1]}},move:{speed:{min:L.speed[0],max:L.speed[1]}}},
    interactivity:{detectsOn:"window",events:{onHover:{enable:!touch,mode:"repulse"},onClick:{enable:i===2,mode:"push"}},modes:{repulse:{distance:80+i*30,duration:.5,speed:.6},push:{quantity:5}}}}});
   bag.snow.push(c)}catch{}}}

/* ---------- headline: letters drop in, then the shimmer takes over ---------- */
function headline(root){const h1=root.querySelector(".hero-title"),gsap=G();if(!h1)return;
 if(!gsap||reduced()||!window.SplitText){h1.classList.add("ready");return}
 gsap.registerPlugin(window.SplitText);h1.classList.add("splitting");
 const split=new window.SplitText(h1,{type:"words,chars",charsClass:"ch",wordsClass:"wd"});bag.split=split;
 track(gsap.from(split.chars,{y:-130,opacity:0,rotate:()=>gsap.utils.random(-22,22),duration:1.15,ease:"bounce.out",stagger:.045,delay:.15,
  onComplete:()=>{try{split.revert()}catch{}bag.split=null;h1.classList.remove("splitting");h1.classList.add("ready")}}))}

/* ---------- ornaments swing; hover swings harder, then settles ---------- */
function ornaments(root){const gsap=G();if(!gsap||reduced())return;
 root.querySelectorAll(".orn").forEach((o,i)=>{const amp=3+(i%3)*1.3,dur=2.1+(i%5)*.33;
  const idle=track(gsap.fromTo(o,{rotate:-amp},{rotate:amp,duration:dur,yoyo:true,repeat:-1,ease:"sine.inOut",transformOrigin:"50% 0%"}));idle.progress((i*.37)%1);
  const swing=o.querySelector(".orn-swing");let shaking=null;
  on(o,"pointerenter",()=>{if(shaking&&shaking.isActive())return;shaking=track(gsap.timeline().to(swing,{rotate:18,duration:.22,ease:"power2.out",transformOrigin:"50% 0%"}).to(swing,{rotate:-13,duration:.42,ease:"sine.inOut"}).to(swing,{rotate:8,duration:.42,ease:"sine.inOut"}).to(swing,{rotate:-4,duration:.42,ease:"sine.inOut"}).to(swing,{rotate:0,duration:.5,ease:"sine.out"}))})})}

/* ---------- gift stack: float, tilt, glow, click to open ---------- */
function giftStack(root){const gsap=G(),art=root.querySelector(".hero-art"),el=art&&art.querySelector(".giftstack");if(!el)return;
 const stack=el.querySelector(".stack"),ground=el.querySelector(".ground"),lid=el.querySelector(".box3 .lid"),star=el.querySelector(".topstar"),halo=star&&star.querySelector(".star-halo");
 if(gsap&&!reduced()){track(gsap.to(stack,{y:-18,duration:2.8,yoyo:true,repeat:-1,ease:"sine.inOut"}));
  track(gsap.to(ground,{scaleX:.82,scaleY:.8,opacity:.32,svgOrigin:"260 574",duration:2.8,yoyo:true,repeat:-1,ease:"sine.inOut"}));
  if(halo)track(gsap.to(halo,{scale:1.3,opacity:.95,transformOrigin:"50% 50%",duration:1.3,yoyo:true,repeat:-1,ease:"sine.inOut"}));
  if(desktop()){gsap.set(art,{transformPerspective:900});const rx=gsap.quickTo(art,"rotationX",{duration:.7,ease:"power3"}),ry=gsap.quickTo(art,"rotationY",{duration:.7,ease:"power3"});
   on(window,"pointermove",e=>{const r=art.getBoundingClientRect(),dx=(e.clientX-(r.left+r.width/2))/innerWidth,dy=(e.clientY-(r.top+r.height/2))/innerHeight;ry(dx*18);rx(-dy*12)})}}
 let busy=false;
 const open=e=>{if(e&&e.target&&e.target.closest&&e.target.closest(".stamp"))return;if(busy)return;busy=true;
  const r=el.getBoundingClientRect(),origin={x:(r.left+r.width/2)/innerWidth,y:(r.top+r.height*.32)/innerHeight};
  if(typeof window.chime==="function")try{window.chime()}catch{}
  if(!gsap||reduced()){confetti(true,origin);setTimeout(()=>busy=false,1200);return}
  track(gsap.timeline({onComplete:()=>{busy=false}})
   .to(lid,{y:-74,rotate:-18,transformOrigin:"20% 100%",duration:.45,ease:"back.out(2.2)"})
   .to(star,{y:-280,rotate:720,transformOrigin:"50% 50%",duration:1.15,ease:"power2.out"},"<")
   .add(()=>confetti(true,origin),"<.12")
   .to(star,{opacity:0,duration:.3},">-.3")
   .to({},{duration:2})
   .set(star,{y:-140,rotate:0})
   .to(star,{y:0,opacity:1,duration:1,ease:"bounce.out"})
   .to(lid,{y:0,rotate:0,duration:.7,ease:"bounce.out"},"<"))};
 on(art,"click",open);on(art,"keydown",e=>{if((e.key==="Enter"||e.key===" ")&&!e.target.closest(".stamp")){e.preventDefault();open()}})}

/* ---------- background: sparkles parallax, sleigh every 25 s ---------- */
function parallax(root){const gsap=G();if(!gsap||reduced()||!desktop())return;
 const qs=[...root.querySelectorAll(".hero .deco")].map((el,i)=>[gsap.quickTo(el,"x",{duration:1.1,ease:"power3"}),gsap.quickTo(el,"y",{duration:1.1,ease:"power3"}),(i%3+1)*12]);
 on(window,"pointermove",e=>{const dx=e.clientX/innerWidth-.5,dy=e.clientY/innerHeight-.5;qs.forEach(([qx,qy,d])=>{qx(-dx*d);qy(-dy*d)})})}
function spark(host,x,y){const gsap=G(),s=document.createElement("span");s.className="trail-spark";s.style.left=x+"px";s.style.top=y+"px";host.appendChild(s);
 gsap.to(s,{y:"+="+(16+Math.random()*26),x:"-="+(8+Math.random()*24),opacity:0,scale:.2,rotate:90,duration:1.1+Math.random()*.7,ease:"power1.out",onComplete:()=>s.remove()})}
function sleigh(root){const gsap=G();if(!gsap||reduced()||!window.MotionPathPlugin)return;gsap.registerPlugin(window.MotionPathPlugin);
 const hero=root.querySelector(".hero"),el=hero&&hero.querySelector(".sleigh-wrap");if(!el)return;
 const fly=()=>{if(document.hidden||!el.isConnected)return;const W=hero.clientWidth,m=mobile();let n=0;gsap.set(el,{opacity:1,x:-360,y:170});
  track(gsap.to(el,{duration:m?7:10,ease:"none",motionPath:{path:[{x:-360,y:170},{x:W*.22,y:96},{x:W*.5,y:140},{x:W*.78,y:72},{x:W+60,y:110}],curviness:1.3},
   onUpdate(){if(++n%3)return;const r=el.getBoundingClientRect(),h=hero.getBoundingClientRect();spark(hero,r.left-h.left+r.width*.03,r.top-h.top+r.height*.75)},onComplete:()=>gsap.set(el,{opacity:0})}))};
 later(3500,fly);every(25000,fly)}

/* ---------- details: flip countdown, icicles, cursor trail ---------- */
function flipCountdown(root){const el=root.querySelector("[data-flip-to]");if(!el)return;const target=Date.parse(el.dataset.flipTo);
 const tick=()=>{const s=Math.max(0,Math.floor((target-Date.now())/1000)),v={d:Math.floor(s/86400),h:Math.floor(s/3600)%24,m:Math.floor(s/60)%60,s:s%60};
  for(const k in v){const str=String(v[k]).padStart(2,"0");el.querySelectorAll('[data-u="'+k+'"] .fd').forEach((d,i)=>{if(d.textContent!==str[i]){d.textContent=str[i];if(!reduced()){d.classList.remove("flip");void d.offsetWidth;d.classList.add("flip")}}})}
  el.setAttribute("aria-label","Christmas in "+v.d+" days and "+v.h+" hours")};
 tick();every(1000,tick)}
function icicles(root){const gsap=G();if(!gsap||reduced())return;root.querySelectorAll(".icicle").forEach((ic,i)=>track(gsap.fromTo(ic,{rotate:-3},{rotate:3,transformOrigin:"50% 0%",duration:1.8+(i%5)*.3,yoyo:true,repeat:-1,ease:"sine.inOut"}).progress((i*.29)%1)))}
function cursorTrail(root){const gsap=G();if(!gsap||reduced()||!desktop())return;let last=0,live=0;
 on(window,"pointermove",e=>{const now=performance.now();if(now-last<38||live>40||!root.querySelector(".hero"))return;last=now;live++;
  const s=document.createElement("span");s.className="trail-star";s.style.left=e.clientX+"px";s.style.top=e.clientY+"px";document.body.appendChild(s);
  gsap.fromTo(s,{scale:1,opacity:1,rotate:0},{y:20+Math.random()*24,x:(Math.random()-.5)*26,scale:.2,opacity:0,rotate:120,duration:.9+Math.random()*.4,ease:"power1.out",onComplete:()=>{s.remove();live--}})})}

/* ---------- page-level entry points ---------- */
function reveals(root){const gsap=G();if(!gsap||reduced()||!window.ScrollTrigger)return;gsap.registerPlugin(window.ScrollTrigger);
 root.querySelectorAll("[data-reveal]").forEach(el=>{const items=el.querySelectorAll("[data-reveal-item]");const tw=gsap.from(items.length?items:el,{y:46,opacity:0,duration:.8,stagger:.12,ease:"power3.out",scrollTrigger:{trigger:el,start:"top 85%",once:true}});track(tw);if(tw.scrollTrigger)track(tw.scrollTrigger)});
 window.ScrollTrigger.refresh()}
function landing(root){cleanup();heroSnow(root.querySelector(".hero-snow"));headline(root);ornaments(root);giftStack(root);parallax(root);sleigh(root);flipCountdown(root);icicles(root);cursorTrail(root);reveals(root);
 const gsap=G();if(gsap&&!reduced())track(gsap.from(".hero .chip, .hero .tagline, .hero .lead, .hero .actions .btn, .hero .frost",{y:18,opacity:0,stagger:.08,duration:.6,delay:.5,ease:"power3.out",clearProps:"transform,opacity"}))}
function decorate(root){ornaments(root)}
function workspace(root){cleanup();const gsap=G();if(!gsap||reduced())return;
 gsap.from(root.querySelectorAll(".workspace .app-title, .workspace .card, .workspace .welcome, .workspace .gift-reveal, .workspace .group-card"),{y:18,opacity:0,duration:.45,stagger:.04,ease:"power2.out",clearProps:"transform,opacity"})}
function sway(){}

function confetti(big=true,origin){if(reduced()||!confettiLib)return;
 const canvas=document.querySelector("#confetti"),shoot=confetti.s=confetti.s||(canvas&&confettiLib.create?confettiLib.create(canvas,{resize:true,useWorker:false}):confettiLib);
 const colors=["#FFC107","#F08C00","#FFD51E","#B22222","#DC2525","#347433","#FEF9E1","#D84040","#96E5D1"],o=origin||{x:.5,y:.55};
 shoot({particleCount:big?170:70,spread:big?100:70,startVelocity:big?50:36,origin:o,colors,scalar:1.1,ticks:240});
 if(big&&!origin)setTimeout(()=>{shoot({particleCount:70,angle:60,spread:60,origin:{x:0,y:.7},colors});shoot({particleCount:70,angle:120,spread:60,origin:{x:1,y:.7},colors})},220)}

function unwrap(button){return new Promise(resolve=>{const gsap=G();if(!gsap||reduced()||!button){resolve();return}button.classList.add("opening");
 const art=button.querySelector(".present-art"),lid=button.querySelector(".lid"),glow=button.querySelector(".glow");
 gsap.timeline({onComplete:resolve}).to(art,{rotate:-5,duration:.08,yoyo:true,repeat:5,ease:"sine.inOut",transformOrigin:"50% 90%"}).to(art,{rotate:0,scaleY:.92,scaleX:1.05,duration:.14,transformOrigin:"50% 100%"}).to(art,{scaleY:1,scaleX:1,duration:.3,ease:"elastic.out(1,.4)"})
  .to(lid,{y:-170,x:60,rotate:28,opacity:0,duration:.75,ease:"power2.out",transformOrigin:"50% 50%"},"-=.25").to(glow,{opacity:1,scale:1.6,transformOrigin:"50% 50%",duration:.5},"-=.6")})}
function revealName(root){const gsap=G(),n=root.querySelector(".reveal-name");if(!gsap||!n||reduced())return;gsap.from(n,{scale:.3,opacity:0,duration:1,ease:"back.out(2.2)"});
 gsap.from(root.querySelectorAll(".reveal-card > *:not(.reveal-name)"),{y:16,opacity:0,stagger:.08,delay:.35,duration:.5})}

/* Pause everything while the tab is hidden. */
document.addEventListener("visibilitychange",()=>{const gsap=G();if(document.hidden){if(gsap)gsap.globalTimeline.pause();bag.snow.forEach(c=>{try{c.pause()}catch{}})}else{if(gsap)gsap.globalTimeline.resume();bag.snow.forEach(c=>{try{c.play()}catch{}})}});

window.FX={landing,decorate,workspace,confetti,unwrap,revealName,sway,cleanup,reduced,snow:()=>bag.snow.slice()};
})();
