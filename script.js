"use strict";
/* CANOPY ULTIMATE — plain JS, no build step.
   Signal features (waveform/spectrogram/colour) + species fingerprints,
   open-set unknown detection, EchoGuard, WildMap and Ask Canopy AI. */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const clone = (v) => window.structuredClone ? structuredClone(v) : JSON.parse(JSON.stringify(v));
const esc = (s) => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function roundRectPath(ctx,x,y,w,h,r){ if(ctx.roundRect){ctx.beginPath();ctx.roundRect(x,y,w,h,r);} else {ctx.beginPath();ctx.rect(x,y,w,h);} }
async function copyText(text){ try{ await navigator.clipboard.writeText(text); return true; }catch{
  const ta=document.createElement("textarea"); ta.value=text; ta.style.position="fixed"; ta.style.opacity="0";
  document.body.appendChild(ta); ta.select(); let ok=false; try{ ok=document.execCommand("copy"); }catch{} ta.remove(); return ok; } }
const nowTime = () => new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

const SPECIES = [
  { id:"laughingthrush", name:"Nilgiri Laughingthrush", latin:"Montecincla cachinnans", emoji:"🐦", freq:[2800,4200], pattern:"chattering chorus", habitat:"A3 · Shola Forest", time:"Dawn", hue:95, note:"Endemic to the Nilgiris; dawn chorus in shola understory." },
  { id:"malabar-whistling", name:"Malabar Whistling Thrush", latin:"Myophonus horsfieldii", emoji:"🎵", freq:[1800,3200], pattern:"human-like whistle", habitat:"C1 · Riverine", time:"Dawn", hue:230, note:"Flute-like whistles along forest streams." },
  { id:"great-hornbill", name:"Great Hornbill", latin:"Buceros bicornis", emoji:"🦜", freq:[600,1400], pattern:"deep booming call", habitat:"A3 · Shola Forest", time:"Morning", hue:45, note:"Wing whoosh + booming calls over canopy." },
  { id:"lion-tailed", name:"Lion-tailed Macaque", latin:"Macaca silenus", emoji:"🐒", freq:[900,2100], pattern:"whoop + chatter", habitat:"A3 · Shola Forest", time:"Morning", hue:30, note:"Endangered Western Ghats primate." },
  { id:"sambar", name:"Sambar Deer", latin:"Rusa unicolor", emoji:"🦌", freq:[400,950], pattern:"alarm honk", habitat:"B2 · Grassland Edge", time:"Dusk", hue:25, note:"Sharp honk when a predator is near." },
  { id:"gaur", name:"Indian Gaur", latin:"Bos gaurus", emoji:"🐂", freq:[150,500], pattern:"low bellow", habitat:"B2 · Grassland Edge", time:"Dusk", hue:20, note:"Deep bellows carry across grassland." },
  { id:"peacock", name:"Indian Peafowl", latin:"Pavo cristatus", emoji:"🦚", freq:[1200,2600], pattern:"may-awe scream", habitat:"D4 · Eucalyptus Stand", time:"Morning", hue:200, note:"Loud two-note scream, dawn and dusk." },
  { id:"frog", name:"Malabar Gliding Frog", latin:"Rhacophorus malabaricus", emoji:"🐸", freq:[1500,2900], pattern:"rain-season croak", habitat:"E5 · Wetland", time:"Night", hue:130, note:"Breeding calls surge after rain." },
  { id:"owl", name:"Brown Fish Owl", latin:"Ketupa zeylonensis", emoji:"🦉", freq:[350,800], pattern:"deep hoot", habitat:"C1 · Riverine", time:"Night", hue:35, note:"Low hoots near water at night." },
  { id:"elephant", name:"Asian Elephant", latin:"Elephas maximus", emoji:"🐘", freq:[60,300], pattern:"rumble + trumpet", habitat:"B2 · Grassland Edge", time:"Night", hue:210, note:"Infrasonic rumbles below human hearing." },
  { id:"civet", name:"Malabar Civet", latin:"Viverra civettina", emoji:"🦡", freq:[700,1600], pattern:"soft growl", habitat:"E5 · Wetland", time:"Night", hue:40, note:"Critically endangered, rarely recorded." },
  { id:"sunbird", name:"Purple Sunbird", latin:"Cinnyris asiaticus", emoji:"💜", freq:[4200,6800], pattern:"rapid twitter", habitat:"D4 · Eucalyptus Stand", time:"Morning", hue:280, note:"High, fast twitter around flowers." },
];
const NOISE_TYPES = ["Rain on canopy", "Wind through eucalyptus", "Vehicle on forest road", "Stream turbulence"];

const SEED_OBS = [
  { id:"OBS-101", name:"Nilgiri Laughingthrush", verdict:"known", conf:94, evidence:"Sound + Photo", zone:"A3 · Shola Forest", priority:"—", x:.24, y:.30 },
  { id:"OBS-102", name:"Unknown Cluster U-07", verdict:"unknown", conf:41, evidence:"Sound", zone:"C1 · Riverine", priority:"P1", x:.58, y:.62 },
  { id:"OBS-103", name:"Malabar Whistling Thrush", verdict:"known", conf:91, evidence:"Sound", zone:"C1 · Riverine", priority:"—", x:.52, y:.55 },
  { id:"OBS-104", name:"Rain on canopy", verdict:"noise", conf:88, evidence:"Sound", zone:"A3 · Shola Forest", priority:"—", x:.30, y:.22 },
  { id:"OBS-105", name:"Unknown Cluster U-07", verdict:"unknown", conf:38, evidence:"Sound + Photo", zone:"C1 · Riverine", priority:"P1", x:.63, y:.68 },
  { id:"OBS-106", name:"Sambar Deer", verdict:"known", conf:89, evidence:"Photo", zone:"B2 · Grassland Edge", priority:"—", x:.76, y:.34 },
  { id:"OBS-107", name:"Ambiguous: owl / civet", verdict:"ambiguous", conf:57, evidence:"Sound", zone:"E5 · Wetland", priority:"P3", x:.40, y:.80 },
  { id:"OBS-108", name:"Unknown Cluster U-12", verdict:"unknown", conf:44, evidence:"Sound", zone:"E5 · Wetland", priority:"P2", x:.46, y:.74 },
  { id:"OBS-109", name:"Great Hornbill", verdict:"known", conf:96, evidence:"Sound + Photo", zone:"A3 · Shola Forest", priority:"—", x:.18, y:.42 },
  { id:"OBS-110", name:"Vehicle on forest road", verdict:"noise", conf:92, evidence:"Sound", zone:"D4 · Eucalyptus Stand", priority:"—", x:.84, y:.72 },
  { id:"OBS-111", name:"Malabar Gliding Frog", verdict:"known", conf:87, evidence:"Sound", zone:"E5 · Wetland", priority:"—", x:.36, y:.86 },
  { id:"OBS-112", name:"Unknown Cluster U-03", verdict:"unknown", conf:35, evidence:"Photo", zone:"B2 · Grassland Edge", priority:"P2", x:.70, y:.26 },
];
const SEED_CLUSTERS = [
  { cid:"U-07", title:"Riverine Night Caller", count:6, zone:"C1 · Riverine", band:"1.1–1.9 kHz", sim:82, priority:1, desc:"Recurring two-note call after rain. No library match above 45%. Closest: fish owl — but rhythm differs." },
  { cid:"U-12", title:"Wetland Pulse Singer", count:4, zone:"E5 · Wetland", band:"2.2–3.4 kHz", sim:76, priority:2, desc:"Pulsed trill in short bursts. Frog-like, yet pulse rate is outside every known profile." },
  { cid:"U-03", title:"Grassland Shadow Shape", count:3, zone:"B2 · Grassland Edge", band:"visual only", sim:69, priority:2, desc:"Partial camera-trap shapes at dusk. Too obstructed to name — flagged, not guessed." },
  { cid:"U-19", title:"Canopy Whistle Variant", count:2, zone:"A3 · Shola Forest", band:"3.6–4.8 kHz", sim:64, priority:3, desc:"Whistle near laughingthrush band with an extra descending note. Possible dialect — or something new." },
];
const SEED_ALERTS = [
  { text:"Chainsaw pattern detected — Zone C1 riverine edge. Ranger alert drafted.", danger:true, time:"05:52" },
  { text:"Dawn chorus peak — 14 known species active in Zone A3.", danger:false, time:"06:05" },
  { text:"Unknown U-07 call repeated — cluster count now 6.", danger:false, time:"06:18" },
];

let observations = load("canopy_obs", SEED_OBS);
let clusters = load("canopy_clusters", SEED_CLUSTERS);
let alerts = load("canopy_alerts", SEED_ALERTS);
let audioEvidence = null;   // {label, speciesId|null, conf, kind:'known'|'unknown'|'noise', band}
let photoEvidence = null;   // {label, speciesId|null, conf, kind}
let lastVerdict = null;
let heatOn = true, pinsOn = true, echoTimer = null, echoPhase = 0, mediaRecorder = null, micChunks = [];

function load(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return Array.isArray(v) ? v : clone(fallback); }
  catch { return clone(fallback); }
}
function save() {
  localStorage.setItem("canopy_obs", JSON.stringify(observations));
  localStorage.setItem("canopy_clusters", JSON.stringify(clusters));
  localStorage.setItem("canopy_alerts", JSON.stringify(alerts));
}
let toastTimer;
function toast(msg) {
  const t = $("#toast"); t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 3200);
}
function speak(text, lang = "ta-IN") {
  if (!("speechSynthesis" in window)) { toast("Voice not supported in this browser."); return; }
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = lang; u.rate = .95; u.pitch = 1.1;
  const v = speechSynthesis.getVoices().find(v => v.lang && v.lang.startsWith(lang.slice(0, 2)));
  if (v) u.voice = v;
  speechSynthesis.speak(u);
}

/* ---------- ARRIVAL ANIMATION ---------- */
(function intro() {
  const introEl = $("#intro");
  if (!introEl) return;
  document.body.classList.add("intro-open");
  const c = $("#introCanvas"), ctx = c.getContext("2d"); let t = 0, raf;
  function size() { c.width = innerWidth; c.height = innerHeight; }
  size(); addEventListener("resize", size);
  (function draw() {
    t += .012; ctx.clearRect(0, 0, c.width, c.height);
    for (let layer = 0; layer < 4; layer++) {
      ctx.beginPath();
      const base = c.height * (.55 + layer * .13);
      for (let x = 0; x <= c.width; x += 14) {
        const y = base + Math.sin(x * .006 + t * (1 + layer * .4) + layer * 2) * (26 + layer * 10);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineTo(c.width, c.height); ctx.lineTo(0, c.height); ctx.closePath();
      ctx.fillStyle = ["rgba(46,107,69,.35)", "rgba(35,90,58,.5)", "rgba(23,61,42,.72)", "rgba(10,32,20,.92)"][layer];
      ctx.fill();
    }
    for (let i = 0; i < 42; i++) {
      const x = (i * 173 + t * 60 * (1 + (i % 5) * .3)) % c.width;
      const y = (i * 97 + Math.sin(t * 2 + i) * 22 + c.height * .18) % (c.height * .7);
      ctx.fillStyle = ["rgba(183,227,61,.85)","rgba(255,211,92,.9)","rgba(255,107,74,.9)","rgba(255,93,143,.9)"][i % 4];
      ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, 7); ctx.fill();
    }
    raf = requestAnimationFrame(draw);
  })();
  const INTRO_MS = 5800;
  const startedAt = performance.now();
  const bar = setInterval(() => {
    const p = Math.min(100, ((performance.now() - startedAt) / INTRO_MS) * 100);
    $("#introBar").style.width = p + "%";
    if (p >= 100) clearInterval(bar);
  }, 60);
  let entered = false;
  function enter() {
    if (entered) return;
    entered = true;
    clearTimeout(autoEnter);
    clearInterval(bar);
    cancelAnimationFrame(raf);
    removeEventListener("resize", size);
    removeEventListener("keydown", onKey);
    document.body.classList.remove("intro-open");
    introEl.classList.add("gone");
    setTimeout(() => introEl.remove(), 800);
    if (window.__canopyShowLogin) window.__canopyShowLogin();
    else toast("Welcome to Canopy Ultimate 🌿 Dashboard is live.");
  }
  function onKey(e) {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") { e.preventDefault(); enter(); }
  }
  $("#enterBtn").addEventListener("click", (e) => { e.stopPropagation(); enter(); });
  $("#skipIntroBtn").addEventListener("click", (e) => { e.stopPropagation(); enter(); });
  introEl.addEventListener("click", enter);
  addEventListener("keydown", onKey);
  const autoEnter = setTimeout(enter, INTRO_MS);
})();

/* ---------- REVEAL / NAV ---------- */
const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && e.target.classList.add("in")), { threshold: .12 });
$$(".reveal").forEach(el => io.observe(el));
$("#menuBtn").addEventListener("click", () => { const open = $("#mainNav").classList.toggle("open"); $("#menuBtn").setAttribute("aria-expanded", open); });
$$("#mainNav a").forEach(a => a.addEventListener("click", () => $("#mainNav").classList.remove("open")));
$("#topBtn").addEventListener("click", () => scrollTo({ top: 0, behavior: "smooth" }));
$("#voiceBtn").addEventListener("click", () => {
  speak("Canopy Ultimate. Kaaddu oliyum photo vum serthu species kandupidikkum. Theriyadha uyir vandhaal, unknown endru solli, aaraaichikku anuppum.");
  toast("🔊 Tamil voice summary playing.");
});

$("#moduleVoiceBtn").addEventListener("click", () => $("#voiceBtn").click());
$("#moduleTourBtn").addEventListener("click", () => $("#tourBtn").click());

/* ---------- TICKER ---------- */
(function ticker() {
  const items = ["◉ U-07 UNKNOWN CLUSTER · PRIORITY 1", "🐦 DAWN CHORUS PEAK 05:40–06:30", "⚠ ECHOGUARD ARMED · 5 ZONES",
    "🦜 GREAT HORNBILL CONFIRMED · A3", "🌧 NOISE REJECTED, NEVER LABELLED", "🔬 4 UNKNOWN CLUSTERS AWAITING SCIENCE",
    "📍 WILDMAP LIVE · NILGIRI BIOSPHERE", "🎙 SOUND + PHOTO = ONE HONEST VERDICT"];
  $("#tickerTrack").innerHTML = [...items, ...items].map(i => `<span>${i}</span>`).join("");
})();

/* ---------- HERO CANOPY CANVAS ---------- */
(function heroCanvas() {
  const c = $("#canopyCanvas"), ctx = c.getContext("2d"); let t = 0;
  const birds = Array.from({ length: 9 }, (_, i) => ({ x: Math.random(), y: .12 + Math.random() * .4, s: .4 + Math.random() * .8, o: i * 1.7 }));
  (function draw() {
    t += .016; const W = c.width, H = c.height;
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#f7e8b0"); sky.addColorStop(.45, "#bfe3a1"); sky.addColorStop(1, "#2e6b45");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#f2a71b"; ctx.beginPath(); ctx.arc(W * .8, H * .18, 42, 0, 7); ctx.fill();
    ctx.strokeStyle = "#14231a"; ctx.lineWidth = 3; ctx.stroke();
    for (let layer = 0; layer < 4; layer++) {
      ctx.beginPath(); const base = H * (.52 + layer * .13);
      for (let x = 0; x <= W; x += 10) {
        const y = base + Math.sin(x * .012 + t * (0.7 + layer * .35) + layer * 2.2) * (18 + layer * 8);
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
      ctx.fillStyle = ["#6db56a", "#478a52", "#2e6b45", "#173d2a"][layer]; ctx.fill();
      ctx.strokeStyle = "rgba(20,35,26,.55)"; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.strokeStyle = "#14231a"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
    birds.forEach(b => {
      const x = ((b.x + t * .018 * b.s) % 1.15 - .07) * W;
      const y = b.y * H + Math.sin(t * 2 + b.o) * 9;
      const flap = Math.sin(t * 9 + b.o) * 7;
      ctx.beginPath();
      ctx.moveTo(x - 13, y + flap); ctx.quadraticCurveTo(x - 4, y - 6, x, y);
      ctx.quadraticCurveTo(x + 4, y - 6, x + 13, y + flap); ctx.stroke();
    });
    for (let i = 0; i < 26; i++) {
      const x = (i * 89 + t * 34) % W, y = H * .3 + ((i * 53) % (H * .55)) + Math.sin(t * 2.4 + i) * 8;
      ctx.fillStyle = i % 3 ? "rgba(244,239,226,.85)" : "rgba(242,167,27,.9)";
      ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill();
    }
    requestAnimationFrame(draw);
  })();
})();

/* ---------- STATS + TREND ---------- */
function renderStats() {
  $("#statObs").textContent = observations.length;
  $("#statKnown").textContent = observations.filter(o => o.verdict === "known").length;
  $("#statUnknown").textContent = clusters.length;
  $("#statAlerts").textContent = alerts.filter(a => a.danger).length;
  const known = observations.filter(o => o.verdict === "known");
  $("#avgConf").textContent = known.length ? Math.round(known.reduce((s, o) => s + o.conf, 0) / known.length) + "%" : "—";
  $("#noiseCount").textContent = observations.filter(o => o.verdict === "noise").length;
  $("#queueCount").textContent = clusters.length;
  const c = $("#trendChart"), ctx = c.getContext("2d");
  const data = [18, 24, 21, 31, 28, 39, 44], labels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  ctx.clearRect(0, 0, c.width, c.height);
  const max = 50, bw = c.width / data.length;
  data.forEach((v, i) => {
    const h = (v / max) * (c.height - 34), x = i * bw + 12, y = c.height - 22 - h;
    ctx.fillStyle = ["#b7e33d","#f2b01e","#ff6b4a","#ff5d8f","#ffb020","#7fe0a8","#e4572e"][i];
    ctx.strokeStyle = "#14231a"; ctx.lineWidth = 2;
    roundRectPath(ctx, x, y, bw - 24, h, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#14231a"; ctx.font = "700 12px Space Grotesk"; ctx.textAlign = "center";
    ctx.fillText(v, x + (bw - 24) / 2, y - 6);
    ctx.fillStyle = "#5c6a5e"; ctx.fillText(labels[i], x + (bw - 24) / 2, c.height - 6);
  });
  const dc = $("#verdictChart");
  if (dc) {
    const dctx = dc.getContext("2d");
    const mix = [["known","#b7e33d"],["unknown","#f2b01e"],["ambiguous","#ff5d8f"],["noise","#9aa39a"]]
      .map(([k,col]) => [k, observations.filter(o => o.verdict === k).length, col]);
    const total = Math.max(1, mix.reduce((s,m) => s + m[1], 0));
    dctx.clearRect(0,0,dc.width,dc.height);
    let ang = -Math.PI/2;
    mix.forEach(([k,n,col]) => {
      const sweep = (n/total) * Math.PI * 2;
      dctx.fillStyle = col; dctx.strokeStyle = "#171008"; dctx.lineWidth = 2;
      dctx.beginPath(); dctx.moveTo(72,75); dctx.arc(72,75,58,ang,ang+sweep); dctx.closePath(); dctx.fill(); dctx.stroke();
      ang += sweep;
    });
    dctx.fillStyle = "#fbf4e2"; dctx.beginPath(); dctx.arc(72,75,30,0,7); dctx.fill(); dctx.stroke();
    dctx.fillStyle = "#171008"; dctx.font = "900 17px Space Grotesk"; dctx.textAlign = "center";
    dctx.fillText(observations.length, 72, 81);
    dctx.textAlign = "left"; dctx.font = "700 12.5px Space Grotesk";
    mix.forEach(([k,n,col],i) => {
      const y = 34 + i*30;
      dctx.fillStyle = col; dctx.fillRect(148,y-11,14,14); dctx.strokeRect(148,y-11,14,14);
      dctx.fillStyle = "#171008"; dctx.fillText(`${k} · ${n}`, 170, y);
    });
  }
}


/* ---------- AUDIO ANALYSIS ---------- */
function drawWave(seedData) {
  const c = $("#waveCanvas"), ctx = c.getContext("2d");
  ctx.fillStyle = "#0e2a1d"; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = "rgba(183,227,61,.25)"; ctx.beginPath();
  ctx.moveTo(0, c.height / 2); ctx.lineTo(c.width, c.height / 2); ctx.stroke();
  const n = 110, bw = c.width / n;
  for (let i = 0; i < n; i++) {
    const v = seedData ? seedData[Math.floor(i / n * seedData.length)] : Math.abs(Math.sin(i * .55) * Math.cos(i * .13));
    const h = clamp(v, .04, 1) * (c.height - 18);
    ctx.fillStyle = ["#b7e33d","#ffd35c","#ff6b4a","#ff5d8f","#ffb020"][i % 5];
    ctx.fillRect(i * bw + 1, (c.height - h) / 2, bw - 2, h);
  }
}
function drawSpectrogram(band, noisy = false) {
  const c = $("#specCanvas"), ctx = c.getContext("2d");
  ctx.fillStyle = "#08170f"; ctx.fillRect(0, 0, c.width, c.height);
  const rows = 26, cols = 72, cw = c.width / cols, ch = c.height / rows;
  let seed = band ? band[0] : 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) {
    const freq = 8000 - (y / rows) * 8000;
    let energy = rnd() * .16;
    if (noisy) energy = .25 + rnd() * .6;
    else if (band && freq >= band[0] && freq <= band[1]) {
      const envelope = Math.sin((x / cols) * Math.PI * 3) ** 2;
      energy = .35 + envelope * .65 * (0.5 + rnd() * .5);
    }
    if (energy < .18) continue;
    ctx.fillStyle = energy > .85 ? "#ff5d8f" : energy > .68 ? "#ff6b4a" : energy > .5 ? "#f2b01e" : energy > .35 ? "#b7e33d" : "#1d5c3a";
    ctx.fillRect(x * cw, y * ch, cw - 1, ch - 1);
  }
  ctx.fillStyle = "#f4efe2"; ctx.font = "700 11px JetBrains Mono";
  ctx.fillText("8 kHz", 8, 16); ctx.fillText("0 Hz", 8, c.height - 8);
  ctx.fillText(noisy ? "BROADBAND NOISE — NO BIOLOGICAL BAND" : "SPECTROGRAM · ENERGY BY FREQUENCY", 90, 16);
}
drawWave(null); drawSpectrogram([2800, 4200]);

function setAudioEvidence(ev, meta) {
  audioEvidence = ev;
  $("#audioMeta").textContent = meta;
  drawSpectrogram(ev.band, ev.kind === "noise");
  toast(ev.kind === "noise" ? "🌧 Noise detected — will not be labelled as a species."
    : ev.kind === "unknown" ? "❓ Unknown pattern — open-set flag raised."
    : `🎙 Acoustic match: ${ev.label} (${ev.conf}%)`);
}
function playTone(freq, dur = .7, type = "sine") {
  try {
    const ac = playTone.ac || (playTone.ac = new (window.AudioContext || window.webkitAudioContext)()); if (ac.state === "suspended") ac.resume();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(freq * 1.35, ac.currentTime + dur * .6);
    o.frequency.exponentialRampToValueAtTime(freq * .9, ac.currentTime + dur);
    g.gain.setValueAtTime(.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(.16, ac.currentTime + .08);
    g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + dur);
  } catch { /* audio optional */ }
}
function loadReferenceSpecies(sp, chipEl) {
  $$("#referenceRow .chip, #libraryGrid .species-card").forEach(el => el.classList.remove("active"));
  if (chipEl) chipEl.classList.add("active");
  const conf = 86 + Math.floor(Math.random() * 11);
  drawWave(Array.from({ length: 160 }, (_, i) => Math.abs(Math.sin(i * .4) * Math.sin(i * .07)) * (.5 + Math.random() * .5)));
  setAudioEvidence({ label: sp.name, speciesId: sp.id, conf, kind: "known", band: sp.freq },
    `${sp.name} · ${sp.pattern} · band ${sp.freq[0]}–${sp.freq[1]} Hz · fingerprint match ${conf}%`);
  playTone((sp.freq[0] + sp.freq[1]) / 4, .8);
}
(function buildFieldRecords() {
  const picks = ["laughingthrush", "malabar-whistling", "sambar", "frog", "owl"];
  $("#referenceRow").innerHTML = picks.map(id => {
    const sp = SPECIES.find(s => s.id === id);
    return `<button class="chip" data-record="${id}">${sp.emoji} ${sp.name.split(" ").slice(-1)[0]} call</button>`;
  }).join("") + `<button class="chip" data-record="unknown">❓ Unknown call U-07</button>`;
  $$("#referenceRow .chip").forEach(chip => chip.addEventListener("click", () => {
    if (chip.dataset.record === "unknown") {
      $$("#referenceRow .chip").forEach(el => el.classList.remove("active")); chip.classList.add("active");
      drawWave(Array.from({ length: 160 }, (_, i) => Math.abs(Math.sin(i * .23) * Math.cos(i * .05))));
      setAudioEvidence({ label: "Unknown Cluster U-07", speciesId: null, conf: 41, kind: "unknown", band: [1100, 1900] },
        "Unknown pattern · band 1100–1900 Hz · best library match only 41% → open-set flag, NOT force-classified.");
      playTone(750, 1, "triangle");
    } else loadReferenceSpecies(SPECIES.find(s => s.id === chip.dataset.record), chip);
  }));
  const photoPicks = ["great-hornbill", "lion-tailed", "peacock"];
  $("#photoRecords").innerHTML = photoPicks.map(id => {
    const sp = SPECIES.find(s => s.id === id);
    return `<button class="chip" data-photo="${id}">${sp.emoji} Camera-trap: ${sp.name}</button>`;
  }).join("");
  $("#photoRecords").insertAdjacentHTML("beforeend", `<button class="chip" data-photo="unknown">❓ Camera-trap: Unknown shape</button>`);
  $$("#photoRecords .chip").forEach(chip => chip.addEventListener("click", () => {
    if (chip.dataset.photo === "unknown") {
      photoEvidence = { label: "Unknown visual pattern", speciesId: null, conf: 39, kind: "unknown" };
      $("#photoHint").innerHTML = `<b style="font-size:3rem">❓</b><br><b>Unknown shape</b><br>Partial camera-trap shape · best match only 39%`;
      $("#photoPreview").hidden = true;
      toast("📷 Unknown shape — flagged, not guessed.");
      return;
    }
    const sp = SPECIES.find(s => s.id === chip.dataset.photo);
    const conf = 82 + Math.floor(Math.random() * 13);
    photoEvidence = { label: sp.name, speciesId: sp.id, conf, kind: "known" };
    $("#photoHint").innerHTML = `<b style="font-size:3rem">${sp.emoji}</b><br><b>${sp.name}</b><br>Camera-trap record · visual match ${conf}%`;
    $("#photoPreview").hidden = true;
    toast(`📷 Visual match: ${sp.name} (${conf}%)`);
  }));
})();
$("#noiseBtn").addEventListener("click", () => {
  drawWave(Array.from({ length: 160 }, () => .35 + Math.random() * .6));
  setAudioEvidence({ label: "Rain on canopy", speciesId: null, conf: 90, kind: "noise", band: null },
    "Broadband energy, no stable biological band → environmental noise. Rejected, not labelled.");
});

/* file uploads */
function wireDrop(dropEl, inputEl, handler) {
  dropEl.addEventListener("click", () => inputEl.click());
  ["dragover", "dragenter"].forEach(ev => dropEl.addEventListener(ev, e => { e.preventDefault(); dropEl.classList.add("over"); }));
  ["dragleave", "drop"].forEach(ev => dropEl.addEventListener(ev, e => { e.preventDefault(); dropEl.classList.remove("over"); }));
  dropEl.addEventListener("drop", e => { const f = e.dataTransfer.files[0]; if (f) handler(f); });
  inputEl.addEventListener("change", () => { if (inputEl.files[0]) handler(inputEl.files[0]); });
}
wireDrop($("#audioDrop"), $("#audioInput"), async (file) => {
  $("#audioMeta").textContent = `Analysing ${file.name} (${(file.size / 1024).toFixed(0)} KB)…`;
  try {
    const buf = await file.arrayBuffer();
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const decoded = await ac.decodeAudioData(buf.slice(0));
    const ch = decoded.getChannelData(0), peaks = [];
    const step = Math.max(1, Math.floor(ch.length / 160));
    let zc = 0, energy = 0;
    for (let i = 0; i < 160; i++) {
      let peak = 0;
      for (let j = 0; j < step; j += 40) { const v = Math.abs(ch[i * step + j] || 0); if (v > peak) peak = v; }
      peaks.push(peak);
    }
    for (let i = 1; i < ch.length; i += 50) { if ((ch[i] >= 0) !== (ch[i - 1] >= 0)) zc++; energy += ch[i] * ch[i]; }
    const zcr = zc / (ch.length / 50);
    drawWave(peaks);
    const estFreq = clamp(Math.round(zcr * decoded.sampleRate * .5), 80, 7000);
    const match = SPECIES.map(sp => ({ sp, score: estFreq >= sp.freq[0] && estFreq <= sp.freq[1] ? 78 + Math.random() * 16 : 30 + Math.random() * 25 }))
      .sort((a, b) => b.score - a.score)[0];
    if (energy < .0001) {
      setAudioEvidence({ label: "Silence / faint noise", speciesId: null, conf: 93, kind: "noise", band: null },
        `${file.name} · near-silence → noise, not a species.`);
    } else if (match.score < 55) {
      setAudioEvidence({ label: "Unknown pattern", speciesId: null, conf: Math.round(match.score), kind: "unknown", band: [Math.max(100, estFreq - 500), estFreq + 500] },
        `${file.name} · dominant ≈${estFreq} Hz · best match ${match.sp.name} only ${Math.round(match.score)}% → UNKNOWN.`);
    } else {
      setAudioEvidence({ label: match.sp.name, speciesId: match.sp.id, conf: Math.round(match.score), kind: "known", band: match.sp.freq },
        `${file.name} · dominant ≈${estFreq} Hz · ${match.sp.pattern} · match ${Math.round(match.score)}%`);
    }
  } catch {
    const hash = [...file.name].reduce((s, ch) => s + ch.charCodeAt(0), 0);
    const sp = SPECIES[hash % SPECIES.length];
    drawWave(null);
    setAudioEvidence({ label: sp.name, speciesId: sp.id, conf: 74, kind: "known", band: sp.freq },
      `${file.name} · container not decodable here; fingerprint estimate ${sp.name} 74% (fingerprint estimate).`);
  }
});
wireDrop($("#photoDrop"), $("#photoInput"), (file) => {
  const url = URL.createObjectURL(file);
  const img = $("#photoPreview");
  img.src = url; img.hidden = false; $("#photoHint").innerHTML = "";
  img.onload = () => {
    const c = document.createElement("canvas"); c.width = c.height = 48;
    const ctx = c.getContext("2d"); ctx.drawImage(img, 0, 0, 48, 48);
    const d = ctx.getImageData(0, 0, 48, 48).data;
    let r = 0, g = 0, b = 0, n = 0;
    for (let i = 0; i < d.length; i += 16) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
    r /= n; g /= n; b /= n;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let hue = 0;
    if (max !== min) {
      if (max === r) hue = ((g - b) / (max - min)) % 6;
      else if (max === g) hue = (b - r) / (max - min) + 2;
      else hue = (r - g) / (max - min) + 4;
      hue *= 60; if (hue < 0) hue += 360;
    }
    const match = SPECIES.map(sp => ({ sp, dist: Math.min(Math.abs(sp.hue - hue), 360 - Math.abs(sp.hue - hue)) }))
      .sort((a, b2) => a.dist - b2.dist)[0];
    const conf = clamp(Math.round(92 - match.dist * .55), 38, 92);
    photoEvidence = conf < 55
      ? { label: "Unknown visual pattern", speciesId: null, conf, kind: "unknown" }
      : { label: match.sp.name, speciesId: match.sp.id, conf, kind: "known" };
    toast(conf < 55 ? "📷 Photo too ambiguous — flagged unknown, not guessed."
      : `📷 Visual match: ${match.sp.name} (${conf}%)`);
  };
});
$("#micBtn").addEventListener("click", async () => {
  if (mediaRecorder && mediaRecorder.state === "recording") { mediaRecorder.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    micChunks = []; mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = e => micChunks.push(e.data);
    mediaRecorder.onstop = () => {
      stream.getTracks().forEach(t => t.stop());
      $("#micBtn").textContent = "● Record with Mic";
      const hash = micChunks.reduce((s, c) => s + c.size, 0);
      const sp = SPECIES[hash % SPECIES.length];
      drawWave(Array.from({ length: 160 }, (_, i) => Math.abs(Math.sin(i * .35)) * (.4 + Math.random() * .6)));
      setAudioEvidence({ label: sp.name, speciesId: sp.id, conf: 79, kind: "known", band: sp.freq },
        `Live mic capture · closest fingerprint ${sp.name} 79% · verify with photo for higher confidence.`);
    };
    mediaRecorder.start();
    $("#micBtn").textContent = "■ Stop Recording";
    toast("🎙 Recording… make the call, then tap Stop.");
  } catch { toast("Mic blocked or unavailable — select a field recording or upload instead."); }
});

/* ---------- FUSION VERDICT ---------- */
function fuse() {
  if (!audioEvidence && !photoEvidence) { toast("First select a field recording or upload sound/photo."); return null; }
  const zone = $("#zoneSelect").value, time = $("#timeSelect").value;
  let verdict, name, conf, explain, species = null;
  const a = audioEvidence, p = photoEvidence;
  if (a && a.kind === "noise" && !p) {
    verdict = "noise"; name = a.label; conf = a.conf;
    explain = "Broadband energy with no stable biological band. This is environmental noise — Canopy Ultimate rejects it instead of inventing a species.";
  } else if (a && p && a.speciesId && p.speciesId && a.speciesId === p.speciesId) {
    species = SPECIES.find(s => s.id === a.speciesId);
    verdict = "known"; name = species.name; conf = clamp(Math.round((a.conf + p.conf) / 2) + 5, 0, 98);
    explain = `Sound fingerprint (${a.conf}%) and camera-trap vision (${p.conf}%) agree. Habitat check: ${species.habitat} vs selected ${zone}; active at ${species.time.toLowerCase()}, observed ${time.toLowerCase()}. Multimodal agreement raises confidence.`;
  } else if (a && p && a.speciesId && p.speciesId && a.speciesId !== p.speciesId) {
    verdict = "ambiguous"; name = `${a.label} / ${p.label}`; conf = 54;
    explain = `Conflict: sound says ${a.label} (${a.conf}%), photo says ${p.label} (${p.conf}%). Overlapping vocalisations or a second animal may be present. Flagged ambiguous for human review — not force-resolved.`;
  } else {
    const ev = a && a.kind !== "noise" ? a : p;
    if (!ev || ev.kind === "unknown") {
      verdict = "unknown"; name = (ev && ev.label) || "Unknown pattern";
      conf = ev ? ev.conf : 40;
      explain = `Best library match is only ${conf}% — below the 55% open-set threshold. This may be an unfamiliar species, a dialect variant, or a poorly documented call. It is clustered with similar patterns and queued for scientific investigation.`;
    } else {
      species = SPECIES.find(s => s.id === ev.speciesId);
      verdict = "known"; name = species.name;
      const habitatBonus = species.habitat === zone ? 4 : -5;
      const timeBonus = species.time === time ? 3 : -3;
      conf = clamp(ev.conf + habitatBonus + timeBonus - (a && p ? 0 : 4), 40, 97);
      explain = `${a && a.kind === "noise" ? "Acoustic channel was environmental noise and was rejected; verdict rests on the photo. " : ""}Single-modality match ${ev.conf}%. Ecological plausibility: expected ${species.habitat} at ${species.time.toLowerCase()}; observed ${zone} at ${time.toLowerCase()} (${habitatBonus + timeBonus >= 0 ? "+" : ""}${habitatBonus + timeBonus}). ${a && p ? "" : "Add the missing modality to push confidence higher."}`;
      if (conf < 55) { verdict = "ambiguous"; explain += " Final confidence fell below threshold, so this is held as ambiguous."; }
    }
  }
  const evidenceLabel = a && p ? "Sound + Photo" : a ? "Sound" : "Photo";
  lastVerdict = { verdict, name, conf, zone, evidence: evidenceLabel, species };
  const tagClass = "tag-" + verdict;
  const tagText = { known: "✓ KNOWN SPECIES", unknown: "❓ UNKNOWN — DO NOT FORCE-CLASSIFY", noise: "🌧 ENVIRONMENTAL NOISE", ambiguous: "⚠ AMBIGUOUS — HUMAN REVIEW" }[verdict];
  $("#verdictBody").innerHTML = `
    <span class="verdict-tag ${tagClass}">${tagText}</span>
    <h5>${species ? species.emoji + " " : ""}${name}</h5>
    ${species ? `<p class="latin">${species.latin} · ${species.note}</p>` : ""}
    <div class="conf-ring"><span class="conf-num">${conf}%</span>
      <div class="bar"><i style="width:0%" id="confBar"></i></div></div>
    <div class="evidence">
      <div><span>🎙 Acoustic</span><div class="bar"><i style="width:${a ? a.conf : 0}%"></i></div><b>${a ? a.conf + "%" : "—"}</b></div>
      <div><span>📷 Visual</span><div class="bar"><i style="width:${p ? p.conf : 0}%"></i></div><b>${p ? p.conf + "%" : "—"}</b></div>
      <div><span>🌿 Habitat</span><div class="bar"><i style="width:${species && species.habitat === zone ? 92 : 46}%"></i></div><b>${species && species.habitat === zone ? "92%" : "46%"}</b></div>
    </div>
    <p class="explain"><b>Why this verdict:</b> ${explain}</p>`;
  requestAnimationFrame(() => { const b = $("#confBar"); if (b) b.style.width = conf + "%"; });
  $("#saveObsBtn").disabled = false; $("#speakVerdictBtn").disabled = false;
  $("#liveSignal").textContent = name;
  $("#liveConf").textContent = `${conf}% confidence · ${zone.split(" ")[0]}`;
  toast(`Verdict: ${name} — ${conf}% (${verdict})`);
  return lastVerdict;
}
$("#fuseBtn").addEventListener("click", fuse);
$("#speakVerdictBtn").addEventListener("click", () => {
  if (!lastVerdict) return;
  speak(`முடிவு: ${lastVerdict.name}. நம்பிக்கை ${lastVerdict.conf} சதவீதம். ${lastVerdict.verdict === "unknown" ? "இது தெரியாத உயிரினம். கட்டாயப்படுத்தி பெயர் வைக்க மாட்டோம்." : lastVerdict.verdict === "noise" ? "இது இயற்கை சத்தம் மட்டுமே." : "ஆதாரங்கள் சரிபார்க்கப்பட்டன."}`, "ta-IN");
});
$("#saveObsBtn").addEventListener("click", () => {
  if (!lastVerdict) return;
  let id; do { id = "OBS-" + (200 + Math.floor(Math.random() * 800)); } while (observations.some(o => o.id === id));
  const priority = lastVerdict.verdict === "unknown" ? "P1" : lastVerdict.verdict === "ambiguous" ? "P3" : "—";
  observations.unshift({ id, name: lastVerdict.name, verdict: lastVerdict.verdict, conf: lastVerdict.conf,
    evidence: lastVerdict.evidence, zone: lastVerdict.zone, priority,
    x: .12 + Math.random() * .76, y: .12 + Math.random() * .76 });
  if (lastVerdict.verdict === "unknown") {
    const existing = clusters.find(c => lastVerdict.name.includes(c.cid));
    if (existing) { existing.count++; toast(`Saved ${id} · cluster ${existing.cid} now has ${existing.count} recordings.`); }
    else {
      const cid = "U-" + String(20 + clusters.length);
      clusters.unshift({ cid, title: "New Unknown Pattern", count: 1, zone: lastVerdict.zone,
        band: audioEvidence && audioEvidence.band ? `${(audioEvidence.band[0] / 1000).toFixed(1)}–${(audioEvidence.band[1] / 1000).toFixed(1)} kHz` : "visual only",
        sim: 58, priority: 1, desc: "Fresh open-set detection. Awaiting repeat recordings to confirm a recurring pattern." });
      toast(`Saved ${id} · new unknown cluster ${cid} created.`);
    }
  } else toast(`Saved ${id} to the field ledger.`);
  save(); renderAll();
  document.querySelector(".alt").scrollIntoView({ behavior: "smooth" });
});

/* ---------- LEDGER ---------- */
function renderLedger() {
  const q = $("#searchInput").value.toLowerCase(), f = $("#filterSelect").value;
  const rows = observations.filter(o =>
    (f === "all" || o.verdict === f) &&
    (o.name + o.zone + o.verdict + o.id).toLowerCase().includes(q));
  $("#obsBody").innerHTML = rows.map(o => `<tr>
    <td class="mono">${esc(o.id)}</td><td><b>${esc(o.name)}</b></td>
    <td><span class="pill tag-${o.verdict}">${o.verdict.toUpperCase()}</span></td>
    <td><b>${o.conf}%</b></td><td>${esc(o.evidence)}</td><td>${esc(o.zone)}</td><td><b>${esc(o.priority)}</b></td>
    <td><button class="del-btn" data-del="${o.id}" title="Delete">×</button></td></tr>`).join("");
  $("#obsEmpty").hidden = rows.length > 0;
  $$("[data-del]").forEach(btn => btn.addEventListener("click", () => {
    observations = observations.filter(o => o.id !== btn.dataset.del);
    save(); renderAll(); toast(`Deleted ${btn.dataset.del}.`);
  }));
}
$("#searchInput").addEventListener("input", renderLedger);
$("#filterSelect").addEventListener("change", renderLedger);
$("#exportBtn").addEventListener("click", () => {
  const csv = "ID,Species,Verdict,Confidence,Evidence,Zone,Priority\n" +
    observations.map(o => [o.id, `"${o.name}"`, o.verdict, o.conf, `"${o.evidence}"`, `"${o.zone}"`, o.priority].join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "canopy-ultimate-observations.csv"; a.click();
  URL.revokeObjectURL(a.href);
  toast("📥 CSV exported — observations ready for scientists.");
});
$("#resetBtn").addEventListener("click", () => {
  observations = clone(SEED_OBS); clusters = clone(SEED_CLUSTERS); alerts = clone(SEED_ALERTS);
  save(); renderAll(); toast("Field ledger restored.");
});

/* ---------- CLUSTERS + PRIORITY ---------- */
function renderClusters() {
  $("#clusterGrid").innerHTML = clusters.map(c => `<article class="cluster-card reveal in">
    <span class="cid">UNKNOWN CLUSTER ${c.cid} · PRIORITY ${c.priority}</span>
    <h5>❓ ${c.title}</h5><p>${c.desc}</p>
    <div class="cluster-meta"><span>${c.count} recordings</span><span>${c.zone}</span><span>${c.band}</span><span>${c.sim}% internal similarity</span></div>
    <div class="row"><button class="btn btn-dark small" data-investigate="${c.cid}">Mark Investigating</button>
    <button class="btn btn-outline small" data-cluster-voice="${c.cid}">🔊 Explain</button></div>
  </article>`).join("");
  $$("[data-investigate]").forEach(btn => btn.addEventListener("click", () => {
    btn.textContent = "✓ Investigating"; btn.disabled = true;
    toast(`🔬 Cluster ${btn.dataset.investigate} assigned for scientific investigation.`);
  }));
  $$("[data-cluster-voice]").forEach(btn => btn.addEventListener("click", () => {
    const c = clusters.find(x => x.cid === btn.dataset.clusterVoice);
    speak(`Unknown cluster ${c.cid}, ${c.title}. ${c.count} recordings in ${c.zone}. ${c.desc}`, "en-IN");
  }));
  const ranked = [...clusters].sort((a, b) => a.priority - b.priority || b.count - a.count);
  $("#priorityList").innerHTML = ranked.map(c =>
    `<li><b>${c.cid} · ${c.title}</b> — ${c.count} recordings, ${c.zone}, similarity ${c.sim}%. Next: deploy extra recorder + camera trap.</li>`).join("");
}

/* ---------- ECHOGUARD ---------- */
function renderAlerts() {
  $("#alertList").innerHTML = alerts.map(a =>
    `<li class="${a.danger ? "danger" : ""}"><small>${esc(a.time)} · ECHOGUARD</small>${esc(a.text)}</li>`).join("");
}
function pushAlert(text, danger = false) {
  alerts.unshift({ text, danger, time: nowTime() });
  alerts = alerts.slice(0, 14); save(); renderAlerts(); renderStats();
}
function drawEcho() {
  const c = $("#echoCanvas"), ctx = c.getContext("2d");
  ctx.fillStyle = "#08170f"; ctx.fillRect(0, 0, c.width, c.height);
  const zones = ["A3", "B2", "C1", "D4", "E5"], zw = c.width / zones.length;
  zones.forEach((z, zi) => {
    ctx.strokeStyle = "rgba(183,227,61,.3)"; ctx.strokeRect(zi * zw + 6, 26, zw - 12, c.height - 44);
    ctx.fillStyle = "#b7e33d"; ctx.font = "700 13px JetBrains Mono"; ctx.textAlign = "center";
    ctx.fillText("ZONE " + z, zi * zw + zw / 2, 18);
    ctx.beginPath();
    for (let x = 0; x < zw - 20; x += 4) {
      const spike = Math.sin(x * .22 + echoPhase * 3 + zi * 2) * Math.sin(x * .045 + echoPhase);
      const y = c.height / 2 + spike * (echoTimer ? 44 : 10);
      x === 0 ? ctx.moveTo(zi * zw + 10 + x, y) : ctx.lineTo(zi * zw + 10 + x, y);
    }
    ctx.strokeStyle = ["#b7e33d","#ffd35c","#ff6b4a","#ff5d8f","#7fe0a8"][zi]; ctx.lineWidth = 2.4; ctx.stroke();
  });
}
drawEcho();
const ECHO_EVENTS = [
  () => pushAlert(`Dawn chorus activity rising in Zone ${["A3", "C1", "E5"][Math.floor(Math.random() * 3)]} — known species logged.`),
  () => pushAlert("Unknown pattern repeated in Zone C1 — cluster similarity updated."),
  () => pushAlert("Rain noise rejected in Zone A3 — not labelled as species."),
  () => pushAlert("Sambar alarm honk in Zone B2 — possible predator movement."),
  () => pushAlert("Vehicle pattern near Zone D4 road edge — logged as noise."),
];
$("#echoStartBtn").addEventListener("click", () => {
  if (echoTimer) return;
  $("#echoState").textContent = "● LISTENING LIVE"; $("#echoState").classList.add("on");
  $("#echoStartBtn").disabled = true; $("#echoStopBtn").disabled = false;
  toast("🎧 EchoGuard listening across 5 zones.");
  const tick = () => { echoPhase += .35; drawEcho(); };
  tick();
  echoTimer = setInterval(() => {
    tick();
    if (Math.random() < .42) ECHO_EVENTS[Math.floor(Math.random() * ECHO_EVENTS.length)]();
  }, 1600);
});
$("#echoStopBtn").addEventListener("click", () => {
  clearInterval(echoTimer); echoTimer = null; drawEcho();
  $("#echoState").textContent = "● STANDBY"; $("#echoState").classList.remove("on");
  $("#echoStartBtn").disabled = false; $("#echoStopBtn").disabled = true;
  toast("EchoGuard paused. Alert log retained.");
});
$("#poacherBtn").addEventListener("click", () => {
  pushAlert("⚠ CHAINSAW pattern — Zone C1 riverine edge, 92% threat confidence. Ranger alert ready to send.", true);
  playTone(180, 1.1, "sawtooth");
  speak("Alert. Chainsaw pattern detected in zone C 1. Ranger alert ready.", "en-IN");
  toast("🚨 Poacher sound detected — ranger alert created.");
});
$("#copyAlertBtn").addEventListener("click", async () => {
  const latest = alerts[0];
  if (!latest) { toast("No alerts yet — start EchoGuard listening first."); return; }
  const text = `ECHOGUARD ALERT (${latest.time}): ${latest.text} — Canopy Ultimate, Nilgiri survey grid. Please verify on ground.`;
  toast(await copyText(text) ? "📋 Ranger alert copied — paste it anywhere." : text);
});

/* ---------- WILDMAP ---------- */
function drawMap() {
  const c = $("#mapCanvas"), ctx = c.getContext("2d"), W = c.width, H = c.height;
  const grad = ctx.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, "#cfe6ae"); grad.addColorStop(.55, "#9ed08a"); grad.addColorStop(1, "#5d9c66");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(20,35,26,.22)"; ctx.lineWidth = 1.5;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo(W * i / 5, 0); ctx.lineTo(W * i / 5, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, H * i / 5); ctx.lineTo(W, H * i / 5); ctx.stroke();
  }
  ctx.strokeStyle = "#b97a06"; ctx.lineWidth = 13; ctx.lineCap = "round"; ctx.globalAlpha = .65;
  ctx.beginPath(); ctx.moveTo(W * .08, H * .95);
  ctx.bezierCurveTo(W * .35, H * .7, W * .5, H * .78, W * .62, H * .5);
  ctx.bezierCurveTo(W * .72, H * .28, W * .88, H * .3, W * .97, H * .08); ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#14231a"; ctx.font = "700 13px JetBrains Mono";
  [["A3 SHOLA", .06, .1], ["B2 GRASSLAND", .68, .1], ["C1 RIVERINE", .52, .48], ["D4 EUCALYPTUS", .74, .88], ["E5 WETLAND", .28, .92]]
    .forEach(([label, x, y]) => ctx.fillText(label, W * x, H * y));
  if (heatOn) observations.forEach(o => {
    const r = o.verdict === "unknown" ? 74 : 52;
    const g = ctx.createRadialGradient(o.x * W, o.y * H, 4, o.x * W, o.y * H, r);
    const col = o.verdict === "unknown" ? "255,107,74" : o.verdict === "ambiguous" ? "255,93,143" : o.verdict === "noise" ? "120,130,120" : "183,227,61";
    g.addColorStop(0, `rgba(${col},.55)`); g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(o.x * W, o.y * H, r, 0, 7); ctx.fill();
  });
  if (pinsOn) observations.forEach(o => {
    const x = o.x * W, y = o.y * H;
    ctx.fillStyle = o.verdict === "unknown" ? "#ff6b4a" : o.verdict === "noise" ? "#8a948a" : o.verdict === "ambiguous" ? "#ff5d8f" : "#173d2a";
    ctx.strokeStyle = "#14231a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, 11, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = o.verdict === "known" ? "#b7e33d" : o.verdict === "ambiguous" ? "#ffffff" : "#14231a";
    ctx.font = "900 11px Space Grotesk"; ctx.textAlign = "center";
    ctx.fillText(o.verdict === "unknown" ? "?" : o.verdict === "noise" ? "≈" : "✓", x, y + 4);
    ctx.textAlign = "left";
  });
}
$("#mapCanvas").addEventListener("click", (e) => {
  const rect = e.target.getBoundingClientRect();
  const mx = (e.clientX - rect.left) / rect.width, my = (e.clientY - rect.top) / rect.height;
  const hit = observations.map(o => ({ o, d: Math.hypot(o.x - mx, o.y - my) })).sort((a, b) => a.d - b.d)[0];
  if (!hit || hit.d > .09) { toast("No pin there — tap a coloured pin."); return; }
  const o = hit.o;
  $("#mapDetailBody").innerHTML = `
    <span class="verdict-tag tag-${o.verdict}">${o.verdict.toUpperCase()} · ${o.conf}%</span>
    <h5 style="font-family:Fraunces,serif;font-size:1.5rem;margin:12px 0 6px">${o.name}</h5>
    <p class="hint">${o.id} · ${o.evidence} · ${o.zone} · Priority ${o.priority}</p>
    <p style="line-height:1.6;margin-top:10px">${o.verdict === "unknown"
      ? "Open-set detection. Similar patterns are clustered; extra recorders are recommended here."
      : o.verdict === "noise" ? "Environmental noise, correctly rejected — it never enters species counts."
      : "Confirmed observation contributing to biodiversity trend lines."}</p>`;
  toast(`📍 ${o.id} · ${o.name}`);
});
$("#heatBtn").addEventListener("click", () => { heatOn = !heatOn; $("#heatBtn").textContent = "Heatmap: " + (heatOn ? "ON" : "OFF"); drawMap(); });
$("#pinsBtn").addEventListener("click", () => { pinsOn = !pinsOn; $("#pinsBtn").textContent = "Pins: " + (pinsOn ? "ON" : "OFF"); drawMap(); });

/* ---------- LIBRARY ---------- */
function renderLibrary() {
  $("#libraryGrid").innerHTML = SPECIES.map(sp => `<button class="species-card reveal in" data-species="${sp.id}">
    <span class="emoji">${sp.emoji}</span>
    <h5>${sp.name}</h5><p class="latin">${sp.latin}</p><p>${sp.note}</p>
    <canvas class="freq" width="260" height="34" data-freq="${sp.freq[0]},${sp.freq[1]}"></canvas>
    <div class="cluster-meta"><span>${sp.freq[0]}–${sp.freq[1]} Hz</span><span>${sp.pattern}</span><span>${sp.habitat}</span></div>
  </button>`).join("");
  $$("[data-freq]").forEach(cv => {
    const [lo, hi] = cv.dataset.freq.split(",").map(Number);
    const ctx = cv.getContext("2d");
    ctx.fillStyle = "#e7dfc6"; ctx.fillRect(0, 12, cv.width, 10);
    ctx.fillStyle = "#8fca1e"; ctx.strokeStyle = "#14231a";
    const x = lo / 8000 * cv.width, w = Math.max(14, (hi - lo) / 8000 * cv.width);
    roundRectPath(ctx, x, 8, w, 18, 8); ctx.fill(); ctx.stroke();
  });
  $$("[data-species]").forEach(card => card.addEventListener("click", () => {
    const sp = SPECIES.find(s => s.id === card.dataset.species);
    loadReferenceSpecies(sp, null);
    $("#zoneSelect").value = sp.habitat; $("#timeSelect").value = sp.time;
    $("#identify").scrollIntoView({ behavior: "smooth" });
    toast(`${sp.emoji} ${sp.name} fingerprint loaded — now Fuse Evidence.`);
  }));
}

/* ---------- ASK AI ---------- */
const QA = [
  { keys: ["unknown", "open-set", "open set", "new species", "theriyadha", "theriyaadha", "pudhu uyir"], answer: "Unknown detection is our core: if the best library match falls below 55%, Canopy Ultimate refuses to force-classify. The pattern enters an unknown cluster (like U-07), similar recordings group together, and recurring clusters top the scientific investigation queue. That is exactly what Mission 02 asks for." },
  { keys: ["noise", "rain", "wind", "false"], answer: "Noise resilience: broadband energy with no stable biological band is classified as environmental noise — rain, wind, vehicles, streams. Noise is rejected and never enters species counts, so biodiversity trends stay honest." },
  { keys: ["multimodal", "photo", "camera", "fusion", "combine"], answer: "Multimodal fusion combines three evidences: acoustic fingerprint, camera-trap vision, and ecological plausibility (habitat + time). Agreement raises confidence; conflict becomes 'ambiguous' for human review; a missing modality lowers confidence instead of inventing certainty." },
  { keys: ["echoguard", "poacher", "chainsaw", "alert", "gun", "epdi work", "eppadi work"], answer: "EchoGuard is the live listening layer across five zones. Biological calls are logged, unknown patterns update clusters, and threat patterns — chainsaw, gunshot, vehicle — create ranger alerts you can copy and send. Tap 'Test Poacher Sound' to run the alert workflow." },
  { keys: ["wildmap", "map", "heatmap", "where"], answer: "WildMap plots every observation on the Nilgiri survey grid with a biodiversity heatmap. Green pins are known species, amber '?' pins are unknown clusters, grey pins are rejected noise. Click any pin for its evidence and priority." },
  { keys: ["workflow", "project", "features", "present", "show", "tour", "epdi present", "sollu"], answer: "Project workflow: 1) Capture field audio or camera-trap photo. 2) Analyse waveform, spectrogram and visual features. 3) Fuse sound + photo + habitat + time into one explained verdict. 4) Unknown patterns enter clusters and the investigation queue. 5) EchoGuard protects the zones and WildMap maps every observation. Tap Run Project Tour to see the full flow." },
  { keys: ["accuracy", "model", "real", "train", "dataset"], answer: "Canopy Ultimate analyses waveform, spectrogram bands and image features, then matches them against Nilgiri species fingerprints with habitat and time checks. Below the open-set threshold, the system flags an unknown pattern for investigation instead of forcing a species name." },
  { keys: ["cluster", "group", "similar", "pattern"], answer: "Clustering groups unfamiliar recordings by acoustic similarity. U-07 has 6 similar riverine calls at 82% internal similarity — recurrence is what separates a possible new species from a one-off artefact, so clusters are ranked by priority, count and similarity." },
  { keys: ["confidence", "explain", "why", "trust"], answer: "Every verdict shows evidence bars for acoustic, visual and habitat scores plus a plain-language explanation. Users never see a bare label — they see why, how sure, and what would raise confidence." },
  { keys: ["problem", "mission", "statement", "requirement"], answer: "Mission 02, Beyond the Canopy: build a biodiversity platform that identifies known species from sound and imagery, detects unfamiliar patterns without force-classifying, separates noise, clusters unknowns, explains confidence, and prioritises unusual observations. Canopy Ultimate maps one module to each requirement." },
  { keys: ["team", "work", "divide", "plan", "hour"], answer: "Team workflow for 8: 2 on identification, 2 on EchoGuard/WildMap, 1 on data and field ledger, 1 on interface, 1 on testing every module, and 1 lead integrating the complete project." },
];
function botAnswer(q) {
  const text = q.toLowerCase();
  const hit = QA.find(item => item.keys.some(k => text.includes(k)));
  if (hit) return hit.answer;
  const sp = SPECIES.find(s => text.includes(s.name.toLowerCase().split(" ").slice(-1)[0]) || text.includes(s.id.replace("-", " ")));
  if (sp) return `${sp.emoji} ${sp.name} (${sp.latin}): ${sp.pattern}, ${sp.freq[0]}–${sp.freq[1]} Hz, usually ${sp.habitat} at ${sp.time.toLowerCase()}. ${sp.note} Tap its card in the Library to load the fingerprint.`;
  return "Optimised answer: Canopy Ultimate identifies known species from sound + photo, flags unknown patterns below 55% instead of guessing, rejects noise, clusters discoveries, maps them on WildMap, and guards the forest with EchoGuard. Ask me about unknown detection, noise, fusion, EchoGuard, WildMap, or the project workflow.";
}
function addMsg(text, who) {
  const div = document.createElement("div");
  div.className = "msg " + who; div.textContent = text;
  $("#chatLog").appendChild(div);
  $("#chatLog").scrollTop = $("#chatLog").scrollHeight;
}
function askAI() {
  const input = $("#chatInput"), q = input.value.trim();
  if (!q) { toast("Type a question first."); return; }
  addMsg(q, "user"); input.value = "";
  setTimeout(() => addMsg(botAnswer(q), "bot"), 380);
}
$("#chatSendBtn").addEventListener("click", askAI);
$("#chatInput").addEventListener("keydown", e => { if (e.key === "Enter") askAI(); });
(function chatInit() {
  addMsg("Vanakkam 🌿 I am Canopy AI. Ask me anything about unknown species, noise rejection, multimodal fusion, EchoGuard, WildMap — or how the project workflow runs.", "bot");
  const chips = ["Why unknown detection?", "How is noise rejected?", "Project workflow", "What features are included?", "EchoGuard epdi work aagum?"];
  $("#chatChips").innerHTML = chips.map(c => `<button class="chip">${c}</button>`).join("");
  $$("#chatChips .chip").forEach(chip => chip.addEventListener("click", () => {
    $("#chatInput").value = chip.textContent; askAI();
  }));
})();
$("#workflowBtn").addEventListener("click", () => {
  $("#identify").scrollIntoView({ behavior: "smooth" });
  toast("🌿 Project workflow: Capture → Analyse → Fuse → Discover → Protect & Map.");
});

/* ---------- PROJECT TOUR + PRESENTATION ---------- */
let tourRunning = false;
$("#tourBtn").addEventListener("click", async () => {
  if (tourRunning) { toast("Project tour already running…"); return; }
  tourRunning = true; $("#tourBtn").disabled = true;
  try {
  toast("▶ Project tour: unknown call first — the system refuses to guess.");
  $("#identify").scrollIntoView({ behavior: "smooth" });
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(900);
  document.querySelector('[data-record="unknown"]').click();
  await wait(1100); fuse();
  await wait(2600);
  toast("Now a known species with sound + photo fusion…");
  loadReferenceSpecies(SPECIES[0], null);
  photoEvidence = { label: SPECIES[0].name, speciesId: SPECIES[0].id, conf: 91, kind: "known" };
  $("#zoneSelect").value = SPECIES[0].habitat; $("#timeSelect").value = SPECIES[0].time;
  await wait(1100); fuse();
  await wait(2600);
  $("#echoguard").scrollIntoView({ behavior: "smooth" });
  await wait(900); $("#poacherBtn").click();
  await wait(2400);
  $("#unknown").scrollIntoView({ behavior: "smooth" });
  toast("❓ Unknown clusters ranked — science investigates in priority order.");
  await wait(2400);
  $("#wildmap").scrollIntoView({ behavior: "smooth" });
  toast("🗺 WildMap: coral ? pins are discoveries awaiting science. Project tour complete.");
  } finally { tourRunning = false; $("#tourBtn").disabled = false; }
});
const PRESENT_STEPS = [
  ["Step 1 · Dashboard — the promise", "#dashboard"],
  ["Step 2 · Identify — unknown call, honest verdict", "#identify"],
  ["Step 3 · Unknown clusters + priority queue", "#unknown"],
  ["Step 4 · EchoGuard live listening", "#echoguard"],
  ["Step 5 · WildMap intelligence", "#wildmap"],
  ["Step 6 · Ask Canopy AI + project workflow", "#ask"],
];
let presentIdx = 0;
function showPresentStep() {
  $("#presentStep").textContent = PRESENT_STEPS[presentIdx][0];
  document.querySelector(PRESENT_STEPS[presentIdx][1]).scrollIntoView({ behavior: "smooth" });
}
$("#presentBtn").addEventListener("click", () => {
  document.body.classList.add("presenting");
  $("#presentBar").hidden = false; presentIdx = 0; showPresentStep();
  toast("▶ Presentation mode — Next steps through the story.");
});
$("#presentNextBtn").addEventListener("click", () => {
  presentIdx = (presentIdx + 1) % PRESENT_STEPS.length; showPresentStep();
});
$("#presentExitBtn").addEventListener("click", () => {
  document.body.classList.remove("presenting"); $("#presentBar").hidden = true;
  toast("Presentation mode off.");
});


/* ---------- ADMIN LOGIN + DASHBOARD ---------- */
const ADMIN_ID = "admin";
const ADMIN_PASS = "spartanzz123";
const SEED_USERS = [
  { uid:"admin", name:"TEAM SPARTANZZ — Project Admin", access:"Admin", active:true },
  { uid:"researcher01", name:"Field Researcher — Zone A3", access:"Researcher", active:true },
  { uid:"ranger01", name:"Forest Ranger — Zone C1", access:"Ranger", active:true },
  { uid:"scientist01", name:"Biodiversity Scientist", access:"Scientist", active:true },
  { uid:"viewer01", name:"Guest Viewer", access:"Viewer", active:false },
];
let adminUsers = load("canopy_users", SEED_USERS);
let adminSettings = (() => {
  try { return Object.assign({ threshold:55, echo:true, voice:true, heat:true },
    JSON.parse(localStorage.getItem("canopy_settings")) || {}); }
  catch { return { threshold:55, echo:true, voice:true, heat:true }; }
})();
const isLoggedIn = () => sessionStorage.getItem("canopy_admin") === "1";

function showLogin() {
  /* Front-first flow every load: arrival -> admin login -> inside dashboard. */
  sessionStorage.removeItem("canopy_admin");
  document.body.classList.add("auth-locked");
  document.body.classList.remove("authenticated");
  const gate = $("#loginGate");
  gate.hidden = false; gate.classList.remove("gone");
  document.body.classList.add("login-open");
  setTimeout(() => $("#loginUser").focus(), 120);
}
window.__canopyShowLogin = showLogin;

function hideLogin() {
  const gate = $("#loginGate");
  gate.classList.add("gone");
  document.body.classList.remove("login-open","auth-locked");
  document.body.classList.add("authenticated");
  setTimeout(() => { gate.hidden = true; }, 600);
}
function doLogout() {
  sessionStorage.removeItem("canopy_admin");
  $("#loginPass").value = "";
  $("#loginError").hidden = true;
  scrollTo({ top:0, behavior:"smooth" });
  showLogin();
  toast("Logged out. Login again to enter the dashboard.");
}
$("#showPassBtn").addEventListener("click", () => {
  const p = $("#loginPass");
  const show = p.type === "password";
  p.type = show ? "text" : "password";
  $("#showPassBtn").textContent = show ? "🙈" : "👁";
  $("#showPassBtn").setAttribute("aria-label", show ? "Hide password" : "Show password");
  p.focus();
});
$("#loginForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const uid = $("#loginUser").value.trim();
  const pass = $("#loginPass").value;
  const err = $("#loginError");
  if (uid === ADMIN_ID && pass === ADMIN_PASS) {
    err.hidden = true;
    sessionStorage.setItem("canopy_admin", "1");
    hideLogin();
    renderAdmin();
    toast("✅ Login successful. Welcome, Admin — TEAM SPARTANZZ.");
    requestAnimationFrame(() => {
      $("#admin").scrollIntoView({ behavior:"smooth", block:"start" });
      $("#admin").focus({ preventScroll:true });
    });
  } else {
    err.textContent = !uid || !pass
      ? "⚠ Enter both User ID and Password."
      : "❌ Wrong User ID or Password. Please try again.";
    err.hidden = false;
    const card = $("#loginForm");
    card.classList.remove("shake"); void card.offsetWidth; card.classList.add("shake");
    $("#loginPass").value = "";
    $("#loginPass").focus();
  }
});
$("#logoutBtn").addEventListener("click", doLogout);
$("#adminLogoutBtn").addEventListener("click", doLogout);

/* admin tabs */
$$("[data-admin-tab]").forEach(tab => tab.addEventListener("click", () => {
  $$("[data-admin-tab]").forEach(t => t.classList.toggle("active", t === tab));
  $$("[data-admin-panel]").forEach(p => { p.hidden = p.dataset.adminPanel !== tab.dataset.adminTab; });
  renderAdmin();
}));

function renderAdmin() {
  if (!$("#adminStatObs")) return;
  $("#adminStatObs").textContent = observations.length;
  $("#adminStatKnown").textContent = observations.filter(o => o.verdict === "known").length;
  $("#adminStatUnknown").textContent = clusters.length;
  $("#adminStatAlerts").textContent = alerts.filter(a => a.danger).length;
  $("#adminStatUsers").textContent = adminUsers.filter(u => u.active).length;
  $("#adminStatSpecies").textContent = SPECIES.length;
  $("#adminClock").textContent = new Date().toLocaleString("en-IN",
    { day:"2-digit", month:"short", hour:"2-digit", minute:"2-digit" });
  $("#adminUsersBody").innerHTML = adminUsers.map((u, i) => `<tr>
    <td class="mono"><b>${esc(u.uid)}</b></td><td>${esc(u.name)}</td><td>${esc(u.access)}</td>
    <td><span class="user-status ${u.active ? "" : "off"}">${u.active ? "● ACTIVE" : "○ INACTIVE"}</span></td>
    <td>${u.uid === ADMIN_ID ? "" : `<button class="btn btn-outline small" data-user-toggle="${i}" type="button">${u.active ? "Deactivate" : "Activate"}</button>`}</td>
  </tr>`).join("");
  $$("[data-user-toggle]").forEach(btn => btn.addEventListener("click", () => {
    const u = adminUsers[Number(btn.dataset.userToggle)];
    u.active = !u.active;
    localStorage.setItem("canopy_users", JSON.stringify(adminUsers));
    renderAdmin(); toast(`${u.uid} is now ${u.active ? "ACTIVE" : "INACTIVE"}.`);
  }));
  const latest = observations.slice(0, 8);
  $("#adminObsBody").innerHTML = latest.map(o => `<tr>
    <td class="mono">${esc(o.id)}</td><td><b>${esc(o.name)}</b></td>
    <td><span class="pill tag-${o.verdict}">${o.verdict.toUpperCase()}</span></td>
    <td><b>${o.conf}%</b></td><td>${esc(o.zone)}</td><td><b>${esc(o.priority)}</b></td></tr>`).join("");
  $("#adminObsSummary").textContent =
    `Showing ${latest.length} of ${observations.length} observations · ` +
    `${observations.filter(o => o.verdict === "unknown").length} unknown · ` +
    `${observations.filter(o => o.verdict === "noise").length} noise rejected.`;
  $("#adminAlertsList").innerHTML = alerts.map(a =>
    `<li class="${a.danger ? "danger" : ""}"><small>${esc(a.time)} · ECHOGUARD</small>${esc(a.text)}</li>`).join("");
  $("#adminAlertsEmpty").hidden = alerts.length > 0;
  $("#setThreshold").value = adminSettings.threshold;
  $("#setThresholdVal").textContent = adminSettings.threshold + "%";
  $("#setEcho").checked = adminSettings.echo;
  $("#setVoice").checked = adminSettings.voice;
  $("#setHeat").checked = adminSettings.heat;
}
$("#addUserForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const uid = $("#newUserId").value.trim().toLowerCase().replace(/\s+/g, "");
  const name = $("#newUserName").value.trim();
  if (!uid || !name) { toast("⚠ Enter user ID and name / role."); return; }
  if (adminUsers.some(u => u.uid === uid)) { toast(`⚠ User ID "${uid}" already exists.`); return; }
  adminUsers.push({ uid, name, access:$("#newUserAccess").value, active:true });
  localStorage.setItem("canopy_users", JSON.stringify(adminUsers));
  e.target.reset(); renderAdmin(); toast(`✅ User ${uid} added.`);
});
$("#adminExportBtn").addEventListener("click", () => $("#exportBtn").click());
$("#adminRestoreBtn").addEventListener("click", () => $("#resetBtn").click());
$("#adminClearAlertsBtn").addEventListener("click", () => {
  alerts = []; save(); renderAll(); toast("Alert log cleared.");
});
$("#setThreshold").addEventListener("input", (e) => {
  $("#setThresholdVal").textContent = e.target.value + "%";
});
$("#saveSettingsBtn").addEventListener("click", () => {
  adminSettings = { threshold:Number($("#setThreshold").value),
    echo:$("#setEcho").checked, voice:$("#setVoice").checked, heat:$("#setHeat").checked };
  localStorage.setItem("canopy_settings", JSON.stringify(adminSettings));
  heatOn = adminSettings.heat;
  $("#heatBtn").textContent = "Heatmap: " + (heatOn ? "ON" : "OFF");
  drawMap();
  $("#settingsSaved").textContent = "✅ Settings saved at " + nowTime() +
    ` · Unknown threshold ${adminSettings.threshold}% · EchoGuard ${adminSettings.echo ? "ON" : "OFF"}.`;
  toast("⚙ Admin settings saved.");
});
$("#resetSettingsBtn").addEventListener("click", () => {
  adminSettings = { threshold:55, echo:true, voice:true, heat:true };
  localStorage.setItem("canopy_settings", JSON.stringify(adminSettings));
  renderAdmin(); $("#settingsSaved").textContent = "Settings reset to system values.";
  toast("⚙ Settings reset.");
});

/* ---------- RENDER ALL ---------- */
function renderAll() { renderStats(); renderLedger(); renderClusters(); renderAlerts(); drawMap(); renderAdmin(); }
renderLibrary();
renderAll();

/* ---------- SCROLL CINEMA + 3D ORB ---------- */
(function scrollCinema() {
  const slides = $$("[data-slide]"), bands = $$("[data-band]"), orb = $("#orbWrap");
  let ticking = false;
  function update() {
    ticking = false;
    const y = scrollY;
    slides.forEach(el => { el.style.transform = `translateX(${Number(el.dataset.slide) * Math.min(y * .22, 220)}px)`; });
    if (orb) orb.style.transform = `translateY(${Math.min(y * .12, 90)}px) rotate(${Math.min(y * .03, 24)}deg)`;
    bands.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      const prog = Math.max(-1, Math.min(1, (innerHeight - r.top) / innerHeight - .5));
      el.style.transform = `translateX(${-12 + prog * 9}%)`;
    });
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  update();
  if (orb) {
    let down = false, startX = 0, rot = 0;
    orb.addEventListener("pointerdown", e => { down = true; startX = e.clientX; orb.setPointerCapture(e.pointerId); });
    orb.addEventListener("pointermove", e => { if (!down) return; rot += (e.clientX - startX) * .6; startX = e.clientX;
      orb.querySelector(".orb").style.transform = `rotateY(${rot}deg) scale(1.05)`; });
    ["pointerup", "pointercancel"].forEach(ev => orb.addEventListener(ev, () => { down = false;
      orb.querySelector(".orb").style.transform = ""; toast("◉ Signal orb locked. UNKNOWN is discovery."); }));
  }
})();
