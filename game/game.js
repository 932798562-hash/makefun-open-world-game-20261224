"use strict";
/* Emberfall Vale — a complete open-world courier game in one static page.
   Cross a hand-placed valley on foot or by cart: harbor, windmill hill,
   a snow castle, a lake observatory and the ember shrine. Deliver five
   parcels before dusk, gather stray coins, talk to the valley folk.
   No libraries, no network, no image files: every roof, tree and wave
   below is drawn by this file on a canvas. */

var cv = document.getElementById("world");
var ctx = cv.getContext("2d");
var VW = 1280, VH = 720;
var WORLD_W = 3600, WORLD_H = 2600;

/* ---------- deterministic valley generation ---------- */
var seed = 20261226;
function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
function rr(a, b) { return a + rnd() * (b - a); }
function pick(list) { return list[Math.floor(rnd() * list.length)]; }
function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

/* The five stops of the Dusk Post, in route order. */
var STOPS = [
  { id: "lighthouse", name: "Harbor Lighthouse", x: 430,  y: 2050, parcel: "lamp oil and a birthday cake" },
  { id: "windmill",   name: "Windmill Hill",     x: 1250, y: 620,  parcel: "a sack of golden seed" },
  { id: "castle",     name: "Ember Castle",      x: 3050, y: 520,  parcel: "the queen's winter gloves" },
  { id: "observatory",name: "Lake Observatory",  x: 2400, y: 1750, parcel: "a lens ground from river glass" },
  { id: "shrine",     name: "Ember Shrine",      x: 1750, y: 1180, parcel: "the last ember of autumn" }
];
var VILLAGE = { x: 980, y: 1620 };
var START = { x: 900, y: 1760 };

/* Roads: the postal route plus spurs to the village and the lake dock. */
var ROADS = [
  [START, STOPS[0]], [STOPS[0], VILLAGE], [VILLAGE, STOPS[1]],
  [STOPS[1], STOPS[4]], [STOPS[4], STOPS[2]], [STOPS[1], STOPS[2]],
  [STOPS[4], STOPS[3]], [STOPS[3], VILLAGE], [VILLAGE, START]
];
function roadPoint(a, b, t) {
  var mx = (a.x + b.x) / 2 + Math.sin(a.x * 0.01 + b.y * 0.013) * 190;
  var my = (a.y + b.y) / 2 + Math.cos(a.y * 0.011 + b.x * 0.009) * 150;
  var u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * mx + t * t * b.x,
           y: u * u * a.y + 2 * u * t * my + t * t * b.y };
}
function nearRoad(x, y, pad) {
  for (var i = 0; i < ROADS.length; i++) {
    for (var t = 0; t <= 1.001; t += 0.05) {
      var p = roadPoint(ROADS[i][0], ROADS[i][1], t);
      if (dist(x, y, p.x, p.y) < pad) return true;
    }
  }
  return false;
}

/* Water: a western sea, a winding river, and the observatory lake. */
var LAKE = { x: 2620, y: 1960, rx: 430, ry: 250 };
function inWater(x, y) {
  if (x < 300 + Math.sin(y * 0.004) * 70) return true;
  var lx = (x - LAKE.x) / LAKE.rx, ly = (y - LAKE.y) / LAKE.ry;
  if (lx * lx + ly * ly < 1) return true;
  var riverX = 1980 + Math.sin(y * 0.0022) * 260;
  if (Math.abs(x - riverX) < 46 && y > 240 && y < 2350) return true;
  return false;
}
function biomeAt(x, y) {
  if (y < 620 && x > 2300) return "snow";
  if (x > 2950 && y > 1500) return "sand";
  if (x < 900 && y < 900) return "pine";
  if (y > 2100 && x > 1200 && x < 2300) return "meadow";
  return "grass";
}

/* Scenery, scattered once with the seeded generator. */
var trees = [], rocks = [], flowers = [], tufts = [], houses = [], stalls = [], fences = [];
var i, x, y;
for (i = 0; i < 1500; i++) {
  x = rr(330, WORLD_W - 60); y = rr(70, WORLD_H - 60);
  if (inWater(x, y) || nearRoad(x, y, 74)) continue;
  if (dist(x, y, VILLAGE.x, VILLAGE.y) < 300) continue;
  var nearStop = false;
  for (var s = 0; s < STOPS.length; s++) if (dist(x, y, STOPS[s].x, STOPS[s].y) < 190) nearStop = true;
  if (nearStop) continue;
  var b = biomeAt(x, y);
  if (b === "sand" && rnd() < 0.75) { trees.push({ x: x, y: y, kind: "cactus", r: rr(20, 30) }); continue; }
  if (rnd() < 0.14) { rocks.push({ x: x, y: y, r: rr(14, 34), snow: b === "snow" }); continue; }
  trees.push({ x: x, y: y, kind: b === "pine" || b === "snow" ? "pine" : "oak", r: rr(26, 46), hue: rnd() });
}
for (i = 0; i < 900; i++) {
  x = rr(320, WORLD_W - 40); y = rr(60, WORLD_H - 40);
  if (inWater(x, y)) continue;
  if (rnd() < 0.45) flowers.push({ x: x, y: y, c: pick(["#ff8fb2", "#ffd94d", "#ffffff", "#c39bff", "#ff7a59"]) });
  else tufts.push({ x: x, y: y, r: rr(7, 15) });
}
/* Emberbrook village: two rings of cottages around the market green. */
var ROOFS = ["#c75146", "#8a5aa8", "#3f7f9e", "#d98a3d", "#5d8a4a", "#b04a6e"];
for (i = 0; i < 13; i++) {
  var ang = (i / 13) * Math.PI * 2 + rr(-0.1, 0.1);
  var rad = i % 2 ? 215 : 150;
  houses.push({ x: VILLAGE.x + Math.cos(ang) * rad, y: VILLAGE.y + Math.sin(ang) * rad * 0.78,
                w: rr(74, 104), roof: ROOFS[i % ROOFS.length], lit: rnd() < 0.7 });
}
for (i = 0; i < 5; i++) {
  stalls.push({ x: VILLAGE.x - 110 + i * 56, y: VILLAGE.y + 66 + (i % 2) * 26,
                c: ROOFS[(i * 2 + 1) % ROOFS.length] });
}
for (i = 0; i < 26; i++) {
  fences.push({ x: 560 + i * 34, y: 1330 + Math.sin(i * 0.5) * 26 });
  fences.push({ x: 2680 + i * 30, y: 1080 + Math.cos(i * 0.45) * 22 });
}
/* Stray coins glint along the roads for couriers who wander. */
var coins = [];
for (i = 0; i < 46; i++) {
  var road = ROADS[Math.floor(rnd() * ROADS.length)];
  var p = roadPoint(road[0], road[1], rnd());
  coins.push({ x: p.x + rr(-90, 90), y: p.y + rr(-90, 90), taken: false, phase: rnd() * 6.28 });
}

/* Valley folk with somewhere to be and something to say. */
var FOLK = [
  { name: "Maren the fisher", x: 560, y: 1900, c: "#3f7f9e", line: "Mind the gulls, courier. They steal cake." },
  { name: "Old Bram", x: 1080, y: 1560, c: "#8a5a2e", line: "Five parcels before dusk? Ha! Ride the cart." },
  { name: "Pip", x: 920, y: 1700, c: "#c75146", line: "I counted 46 coins on the roads. Find them all!" },
  { name: "Sister Wren", x: 1300, y: 760, c: "#5d8a4a", line: "The windmill sails turn for whoever climbs." },
  { name: "Captain Ivo", x: 2900, y: 720, c: "#5a4a8a", line: "Castle steps are icy. Walk, don't run." },
  { name: "Noor the stargazer", x: 2280, y: 1620, c: "#b04a6e", line: "Tonight the lake will mirror every star." },
  { name: "Tomas the smith", x: 1620, y: 1300, c: "#6e6e6e", line: "The shrine ember never truly goes out." },
  { name: "Aunt Saffron", x: 3100, y: 1900, c: "#d98a3d", line: "Desert roses bloom where nobody looks." }
];
FOLK.forEach(function (f) { f.homeX = f.x; f.homeY = f.y; f.tx = f.x; f.ty = f.y; f.wait = rr(0, 3); f.step = rnd() * 6.28; });

/* ---------- game state ---------- */
var player, cart, cam, keys, clickTarget, questIdx, coinCount, elapsed, stamina;
var riding, finished, toastUntil, particles, birds, clouds, soundOn, audioCtx;
var shotMode = /shot|map/.test(location.hash);

function resetGame() {
  player = { x: START.x, y: START.y, vx: 0, vy: 0, face: 1, step: 0, moving: false };
  cart = { x: START.x + 96, y: START.y + 34, face: 1 };
  cam = { x: player.x - VW / 2, y: player.y - VH / 2 };
  keys = {}; clickTarget = null;
  questIdx = 0; coinCount = 0; elapsed = 0; stamina = 1;
  riding = false; finished = false; toastUntil = 0; particles = [];
  coins.forEach(function (c) { c.taken = false; });
  STOPS.forEach(function (s) { s.done = false; });
  document.getElementById("ending").hidden = true;
  refreshQuest();
}
birds = [];
for (i = 0; i < 9; i++) birds.push({ x: rr(0, WORLD_W), y: rr(100, 900), v: rr(26, 48), phase: rnd() * 6.28 });
clouds = [];
for (i = 0; i < 16; i++) clouds.push({ x: rr(0, WORLD_W), y: rr(0, WORLD_H), r: rr(120, 300), v: rr(6, 15) });
soundOn = true; audioCtx = null;

/* ---------- tiny synthesized sounds ---------- */
function beep(freq, dur, type, gain) {
  if (!soundOn) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    var o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.type = type || "sine"; o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    o.connect(g); g.connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch (e) { /* silence is fine */ }
}
function chime(notes) { notes.forEach(function (n, k) { setTimeout(function () { beep(n, 0.35, "triangle", 0.09); }, k * 110); }); }

/* ---------- HUD ---------- */
var elQuest = document.getElementById("questText");
var elRoute = document.getElementById("routeList");
var elTimer = document.getElementById("timer");
var elCoins = document.getElementById("coins");
var elToast = document.getElementById("toast");
var elPrompt = document.getElementById("prompt");
var elCompassArrow = document.getElementById("compassArrow");
var elCompassText = document.getElementById("compassText");
var elStamina = document.getElementById("staminaFill");

function refreshQuest() {
  elRoute.innerHTML = "";
  STOPS.forEach(function (s, k) {
    var li = document.createElement("li");
    li.textContent = (s.done ? "\u2713 " : (k === questIdx ? "\u25B8 " : "\u00B7 ")) + s.name;
    li.className = s.done ? "done" : (k === questIdx ? "now" : "");
    elRoute.appendChild(li);
  });
  if (questIdx < STOPS.length) {
    elQuest.innerHTML = "Carry <b>" + STOPS[questIdx].parcel + "</b> to <b>" + STOPS[questIdx].name + "</b>.";
  } else {
    elQuest.innerHTML = "Every parcel delivered. The vale glows again.";
  }
}
function toast(msg, seconds) {
  elToast.textContent = msg;
  elToast.hidden = false;
  toastUntil = performance.now() / 1000 + (seconds || 3.2);
}
function fmtTime(sec) {
  var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
}

/* ---------- input: keyboard and click-to-walk ---------- */
document.addEventListener("keydown", function (e) {
  var k = e.key.toLowerCase();
  keys[k] = true;
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].indexOf(k) >= 0) e.preventDefault();
  if (k === "e") interact();
  if (k === "r") { resetGame(); toast("A new morning on the Dusk Post route."); }
  if (k === "m") toggleMap();
  if (k === "escape") document.getElementById("mapOverlay").hidden = true;
});
document.addEventListener("keyup", function (e) { keys[e.key.toLowerCase()] = false; });
cv.addEventListener("pointerdown", function (e) {
  var r = cv.getBoundingClientRect();
  var wx = cam.x + (e.clientX - r.left) / r.width * VW;
  var wy = cam.y + (e.clientY - r.top) / r.height * VH;
  clickTarget = { x: clamp(wx, 40, WORLD_W - 40), y: clamp(wy, 40, WORLD_H - 40) };
  burst(clickTarget.x, clickTarget.y, "#ffe9b8", 8);
});
document.getElementById("soundBtn").addEventListener("click", function () {
  soundOn = !soundOn;
  this.style.opacity = soundOn ? "1" : "0.4";
  if (soundOn) beep(660, 0.15, "triangle");
});
document.getElementById("againBtn").addEventListener("click", resetGame);
function toggleMap() {
  var ov = document.getElementById("mapOverlay");
  ov.hidden = !ov.hidden;
  if (!ov.hidden) drawBigMap();
}

function burst(x, y, color, n) {
  for (var k = 0; k < n; k++) {
    particles.push({ x: x, y: y, vx: rr(-90, 90), vy: rr(-150, -30),
                     life: rr(0.5, 1.1), color: color, r: rr(2.5, 5.5) });
  }
}

/* E: deliver a parcel, or climb on / off the swift cart. */
function interact() {
  if (finished) return;
  var stop = STOPS[questIdx];
  if (stop && dist(player.x, player.y, stop.x, stop.y) < 150) {
    stop.done = true;
    burst(stop.x, stop.y - 60, "#ffd94d", 42);
    burst(stop.x, stop.y - 60, "#ff8fb2", 24);
    chime([523, 659, 784, 1047]);
    questIdx++;
    refreshQuest();
    if (questIdx >= STOPS.length) { winGame(); return; }
    toast("Delivered! Next: " + STOPS[questIdx].name + " \u2014 " + STOPS[questIdx].parcel + ".", 4);
    return;
  }
  if (riding) {
    riding = false;
    player.x = cart.x + 44; player.y = cart.y + 26;
    toast("You hop down. The pony waits patiently.");
    beep(392, 0.18, "triangle");
  } else if (dist(player.x, player.y, cart.x, cart.y) < 120) {
    riding = true;
    clickTarget = null;
    toast("Giddy-up! The swift cart crosses the vale in half the time.");
    chime([440, 587]);
  }
}
function winGame() {
  finished = true;
  var rank = elapsed < 240 ? "Legend of the Dusk Post" :
             elapsed < 420 ? "Swift Courier of Emberbrook" :
             elapsed < 720 ? "Trusty Valley Postie" : "Scenic Route Enjoyer";
  document.getElementById("endingText").innerHTML =
    "All five parcels delivered in <b>" + fmtTime(elapsed) + "</b>, with <b>" + coinCount +
    " of 46</b> stray coins gathered.<br>Rank: <b>" + rank + "</b>.<br>" +
    "From lighthouse to shrine, every window in Emberfall Vale is lit tonight.";
  document.getElementById("ending").hidden = false;
  chime([523, 659, 784, 1047, 1319]);
  for (var k = 0; k < 5; k++) burst(player.x + rr(-260, 260), player.y - rr(60, 220), pick(["#ffd94d", "#ff8fb2", "#9be7ff", "#b8ff9b"]), 30);
}

/* ---------- simulation ---------- */
function update(dt, now) {
  if (!finished) elapsed += dt;
  var mx = 0, my = 0;
  if (keys["a"] || keys["arrowleft"]) mx -= 1;
  if (keys["d"] || keys["arrowright"]) mx += 1;
  if (keys["w"] || keys["arrowup"]) my -= 1;
  if (keys["s"] || keys["arrowdown"]) my += 1;
  if (mx || my) clickTarget = null;
  else if (clickTarget) {
    var dx = clickTarget.x - player.x, dy = clickTarget.y - player.y;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d < 14) clickTarget = null;
    else { mx = dx / d; my = dy / d; }
  }
  var running = (keys["shift"]) && stamina > 0.02 && !riding;
  var speed = riding ? 470 : (running ? 330 : 205);
  if (inWater(player.x, player.y) && !riding) speed *= 0.55;
  var len = Math.sqrt(mx * mx + my * my) || 1;
  player.moving = !!(mx || my);
  if (player.moving) {
    player.x = clamp(player.x + mx / len * speed * dt, 36, WORLD_W - 36);
    player.y = clamp(player.y + my / len * speed * dt, 46, WORLD_H - 30);
    if (mx) player.face = mx > 0 ? 1 : -1;
    player.step += dt * (riding ? 4 : (running ? 13 : 9));
    if (running) stamina = Math.max(0, stamina - dt * 0.34);
  }
  if (!running) stamina = Math.min(1, stamina + dt * 0.22);
  if (riding) { cart.x = player.x; cart.y = player.y; cart.face = player.face; }

  /* camera eases after the courier */
  var tx = clamp(player.x - VW / 2, 0, WORLD_W - VW);
  var ty = clamp(player.y - VH / 2, 0, WORLD_H - VH);
  cam.x += (tx - cam.x) * Math.min(1, dt * 5);
  cam.y += (ty - cam.y) * Math.min(1, dt * 5);

  coins.forEach(function (c) {
    if (!c.taken && dist(player.x, player.y, c.x, c.y) < 44) {
      c.taken = true; coinCount++;
      burst(c.x, c.y - 14, "#ffd94d", 10);
      beep(1180, 0.14, "sine", 0.06);
    }
  });
  FOLK.forEach(function (f) {
    f.wait -= dt;
    if (f.wait <= 0) { f.tx = f.homeX + rr(-190, 190); f.ty = f.homeY + rr(-130, 130); f.wait = rr(2.5, 6); }
    var fx = f.tx - f.x, fy = f.ty - f.y, fd = Math.sqrt(fx * fx + fy * fy);
    if (fd > 8) { f.x += fx / fd * 46 * dt; f.y += fy / fd * 46 * dt; f.step += dt * 7; f.face = fx > 0 ? 1 : -1; }
  });
  birds.forEach(function (bd) {
    bd.x += bd.v * dt; bd.y += Math.sin(now * 1.4 + bd.phase) * 14 * dt;
    if (bd.x > WORLD_W + 80) { bd.x = -80; bd.y = rr(100, 900); }
  });
  clouds.forEach(function (cl) {
    cl.x += cl.v * dt;
    if (cl.x - cl.r > WORLD_W) cl.x = -cl.r;
  });
  particles = particles.filter(function (p) {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
    return p.life > 0;
  });

  /* HUD refresh */
  elTimer.textContent = fmtTime(elapsed);
  elCoins.textContent = "\u25CF " + coinCount + " / 46";
  elStamina.style.width = Math.round(stamina * 100) + "%";
  if (now > toastUntil) elToast.hidden = true;
  var stop = STOPS[questIdx];
  if (stop) {
    var ang = Math.atan2(stop.y - player.y, stop.x - player.x);
    elCompassArrow.style.transform = "rotate(" + (ang * 180 / Math.PI) + "deg)";
    elCompassText.textContent = stop.name + " \u00B7 " + Math.round(dist(player.x, player.y, stop.x, stop.y) / 10) + "m";
  } else {
    elCompassText.textContent = "Route complete \u00B7 well ridden";
  }
  var nearStop = stop && dist(player.x, player.y, stop.x, stop.y) < 150;
  var nearCart = !riding && dist(player.x, player.y, cart.x, cart.y) < 120;
  if (nearStop) { elPrompt.innerHTML = "Press <b>E</b> to deliver: " + stop.parcel; elPrompt.hidden = false; }
  else if (nearCart) { elPrompt.innerHTML = "Press <b>E</b> to ride the swift cart"; elPrompt.hidden = false; }
  else if (riding) { elPrompt.innerHTML = "Riding the swift cart \u00B7 <b>E</b> to hop down"; elPrompt.hidden = false; }
  else elPrompt.hidden = true;
}

/* ---------- drawing helpers ---------- */
function ellipse(x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.284); ctx.fill();
}
function poly(points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (var k = 1; k < points.length; k++) ctx.lineTo(points[k][0], points[k][1]);
  ctx.closePath(); ctx.fill();
}
function label(x, y, text, big) {
  ctx.font = (big ? "700 21px" : "600 14px") + " Georgia, serif";
  var w = ctx.measureText(text).width + 22;
  ctx.fillStyle = "rgba(24,18,6,0.72)";
  ctx.beginPath(); ctx.roundRect(x - w / 2, y - 15, w, 28, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,207,110,0.85)"; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = "#ffeec4"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 1);
}

/* Ground: one big painted valley — meadows, snowfield, desert, sea. */
function drawGround(now) {
  var g = ctx.createLinearGradient(0, -cam.y, 0, WORLD_H - cam.y);
  g.addColorStop(0, "#8fd07a"); g.addColorStop(0.45, "#74bd63");
  g.addColorStop(0.8, "#5da854"); g.addColorStop(1, "#4f9a52");
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH);
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  /* biome washes */
  ellipse(3050, 330, 780, 430, "#eef4fb");            /* snowfield */
  ellipse(3350, 2050, 620, 640, "#f2d492");           /* desert */
  ellipse(480, 420, 640, 520, "#5da86b");             /* pinewood */
  ellipse(1750, 2350, 760, 340, "#93d67e");           /* south meadow */
  ellipse(1750, 1180, 330, 240, "#a8c98a");           /* shrine hill */
  /* mown field stripes near the village */
  for (var k = 0; k < 7; k++) {
    ctx.fillStyle = k % 2 ? "rgba(255,225,130,0.20)" : "rgba(120,180,70,0.20)";
    ctx.fillRect(420 + k * 86, 1180, 86, 300);
    ctx.fillRect(2380 + k * 80, 620, 80, 260);
  }
  /* sea with a scalloped shore */
  var sea = ctx.createLinearGradient(0, 0, 420, 0);
  sea.addColorStop(0, "#1d6fa8"); sea.addColorStop(0.8, "#2f97c9"); sea.addColorStop(1, "#7fd4e8");
  ctx.fillStyle = sea;
  ctx.beginPath(); ctx.moveTo(0, 0);
  for (var yy = 0; yy <= WORLD_H; yy += 60) ctx.lineTo(300 + Math.sin(yy * 0.004) * 70, yy);
  ctx.lineTo(0, WORLD_H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,246,200,0.9)"; ctx.lineWidth = 16;
  ctx.beginPath();
  for (yy = 0; yy <= WORLD_H; yy += 60) {
    var sx = 306 + Math.sin(yy * 0.004) * 70;
    if (yy === 0) ctx.moveTo(sx, yy); else ctx.lineTo(sx, yy);
  }
  ctx.stroke();
  /* waves */
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  for (k = 0; k < 26; k++) {
    var wx = 40 + (k * 137) % 230, wy = (k * 211 + Math.sin(now * 0.9 + k) * 9) % WORLD_H;
    ctx.beginPath(); ctx.arc(wx, wy, 17, 0.25, 2.6); ctx.stroke();
  }
  /* river */
  ctx.strokeStyle = "#3fa7d6"; ctx.lineWidth = 92; ctx.lineCap = "round";
  ctx.beginPath();
  for (yy = 220; yy <= 2380; yy += 70) {
    var rx = 1980 + Math.sin(yy * 0.0022) * 260;
    if (yy === 220) ctx.moveTo(rx, yy); else ctx.lineTo(rx, yy);
  }
  ctx.stroke();
  ctx.strokeStyle = "rgba(190,240,255,0.65)"; ctx.lineWidth = 30;
  ctx.beginPath();
  for (yy = 220; yy <= 2380; yy += 70) {
    rx = 1972 + Math.sin(yy * 0.0022) * 260;
    if (yy === 220) ctx.moveTo(rx, yy); else ctx.lineTo(rx, yy);
  }
  ctx.stroke();
  /* lake */
  var lg = ctx.createRadialGradient(LAKE.x - 90, LAKE.y - 60, 60, LAKE.x, LAKE.y, LAKE.rx);
  lg.addColorStop(0, "#8fdcf2"); lg.addColorStop(0.7, "#3fa7d6"); lg.addColorStop(1, "#2b84bd");
  ellipse(LAKE.x, LAKE.y, LAKE.rx + 22, LAKE.ry + 18, "#f4e3ae");
  ellipse(LAKE.x, LAKE.y, LAKE.rx, LAKE.ry, lg);
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 3;
  for (k = 0; k < 12; k++) {
    var lx = LAKE.x - 320 + (k * 173) % 640;
    var ly = LAKE.y - 150 + (k * 97) % 300 + Math.sin(now * 1.2 + k * 2) * 4;
    ctx.beginPath(); ctx.arc(lx, ly, 20, 0.3, 2.5); ctx.stroke();
  }
  /* roads: pale ribbon, then the dashed gold postal route on top */
  ROADS.forEach(function (road) {
    ctx.strokeStyle = "#e8d5a3"; ctx.lineWidth = 44; ctx.lineCap = "round";
    ctx.beginPath();
    for (var t = 0; t <= 1.001; t += 0.04) {
      var p = roadPoint(road[0], road[1], t);
      if (t === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.strokeStyle = "rgba(160,120,60,0.5)"; ctx.lineWidth = 3;
    ctx.setLineDash([4, 26]);
    ctx.stroke(); ctx.setLineDash([]);
  });
  /* bridge where the shrine road crosses the river */
  var bx = 1980 + Math.sin(1180 * 0.0022) * 260;
  ctx.fillStyle = "#9a6a3d"; ctx.fillRect(bx - 95, 1146, 190, 68);
  ctx.fillStyle = "#b9834e";
  for (k = 0; k < 9; k++) ctx.fillRect(bx - 92 + k * 21, 1150, 15, 60);
  ctx.fillStyle = "#7c5327"; ctx.fillRect(bx - 95, 1142, 190, 9); ctx.fillRect(bx - 95, 1207, 190, 9);
  /* flowers and grass tufts */
  tufts.forEach(function (t2) {
    if (t2.x < cam.x - 30 || t2.x > cam.x + VW + 30 || t2.y < cam.y - 30 || t2.y > cam.y + VH + 30) return;
    ctx.strokeStyle = "rgba(38,110,44,0.75)"; ctx.lineWidth = 2.4;
    for (var b2 = -1; b2 <= 1; b2++) {
      ctx.beginPath(); ctx.moveTo(t2.x + b2 * 4, t2.y);
      ctx.quadraticCurveTo(t2.x + b2 * 7, t2.y - t2.r * 0.7, t2.x + b2 * 10, t2.y - t2.r);
      ctx.stroke();
    }
  });
  flowers.forEach(function (f) {
    if (f.x < cam.x - 20 || f.x > cam.x + VW + 20 || f.y < cam.y - 20 || f.y > cam.y + VH + 20) return;
    ctx.fillStyle = f.c;
    for (var p2 = 0; p2 < 5; p2++) {
      var a = p2 / 5 * 6.284;
      ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4, 3.4, 0, 6.284); ctx.fill();
    }
    ctx.fillStyle = "#ffcf3d";
    ctx.beginPath(); ctx.arc(f.x, f.y, 2.8, 0, 6.284); ctx.fill();
  });
  /* market green */
  ellipse(VILLAGE.x, VILLAGE.y, 150, 108, "#a5dd8a");
  ellipse(VILLAGE.x, VILLAGE.y, 104, 74, "#b9e89c");
  ctx.restore();
}

/* ---------- buildings and landmarks ---------- */
function cottage(h) {
  var w = h.w, wallH = w * 0.52;
  ellipse(h.x, h.y + 6, w * 0.62, w * 0.2, "rgba(30,60,25,0.30)");
  ctx.fillStyle = "#fdf3da"; ctx.fillRect(h.x - w / 2, h.y - wallH, w, wallH);
  ctx.fillStyle = "#f0dfba"; ctx.fillRect(h.x - w / 2, h.y - wallH, w * 0.24, wallH);
  poly([[h.x - w * 0.62, h.y - wallH], [h.x, h.y - wallH - w * 0.52], [h.x + w * 0.62, h.y - wallH]], h.roof);
  poly([[h.x, h.y - wallH - w * 0.52], [h.x + w * 0.62, h.y - wallH], [h.x + w * 0.3, h.y - wallH]], "rgba(0,0,0,0.16)");
  ctx.fillStyle = "#7c5327"; ctx.fillRect(h.x - 9, h.y - 34, 18, 34);
  ctx.fillStyle = h.lit ? "#ffd94d" : "#9fc6d8";
  ctx.fillRect(h.x - w * 0.36, h.y - wallH + 14, 16, 16);
  ctx.fillRect(h.x + w * 0.2, h.y - wallH + 14, 16, 16);
  ctx.strokeStyle = "#7c5327"; ctx.lineWidth = 2;
  ctx.strokeRect(h.x - w * 0.36, h.y - wallH + 14, 16, 16);
  ctx.strokeRect(h.x + w * 0.2, h.y - wallH + 14, 16, 16);
  ctx.fillStyle = "#a85b4a"; ctx.fillRect(h.x + w * 0.26, h.y - wallH - w * 0.46, 13, 30);
}
function stallDraw(s) {
  ellipse(s.x, s.y + 4, 40, 12, "rgba(30,60,25,0.3)");
  ctx.fillStyle = "#9a6a3d"; ctx.fillRect(s.x - 30, s.y - 22, 60, 24);
  for (var k = 0; k < 6; k++) {
    ctx.fillStyle = k % 2 ? "#fff6e0" : s.c;
    poly([[s.x - 38 + k * 13, s.y - 22], [s.x - 32 + k * 13, s.y - 48], [s.x - 19 + k * 13, s.y - 48], [s.x - 25 + k * 13, s.y - 22]], ctx.fillStyle);
  }
  var goods = ["#e85447", "#ffb03a", "#7ac74f", "#c39bff"];
  for (k = 0; k < 8; k++) {
    ctx.fillStyle = goods[k % 4];
    ctx.beginPath(); ctx.arc(s.x - 22 + (k % 4) * 15, s.y - 16 + Math.floor(k / 4) * 11, 6, 0, 6.284); ctx.fill();
  }
}
function treeDraw(t, now) {
  var sway = Math.sin(now * 1.1 + t.x * 0.01) * 2;
  ellipse(t.x, t.y + 4, t.r * 0.85, t.r * 0.3, "rgba(30,60,25,0.32)");
  if (t.kind === "cactus") {
    ctx.fillStyle = "#4a9a5c";
    ctx.beginPath(); ctx.roundRect(t.x - 9, t.y - t.r * 1.9, 18, t.r * 1.9, 9); ctx.fill();
    ctx.beginPath(); ctx.roundRect(t.x - 24, t.y - t.r * 1.35, 12, t.r * 0.8, 6); ctx.fill();
    ctx.beginPath(); ctx.roundRect(t.x + 13, t.y - t.r * 1.55, 12, t.r * 0.9, 6); ctx.fill();
    ctx.fillStyle = "#ff8fb2";
    ctx.beginPath(); ctx.arc(t.x, t.y - t.r * 1.95, 6, 0, 6.284); ctx.fill();
    return;
  }
  ctx.fillStyle = "#7c5327"; ctx.fillRect(t.x - 5, t.y - t.r * 0.7, 10, t.r * 0.75);
  if (t.kind === "pine") {
    var greens = ["#2e6b46", "#358254", "#3f9a63"];
    for (var k = 0; k < 3; k++) {
      var wdt = t.r * (1.25 - k * 0.3), top = t.y - t.r * (1.15 + k * 0.62);
      poly([[t.x - wdt + sway * k * 0.4, top + t.r * 0.85], [t.x + sway * (k + 1) * 0.4, top], [t.x + wdt + sway * k * 0.4, top + t.r * 0.85]], greens[k]);
    }
    if (biomeAt(t.x, t.y) === "snow") {
      poly([[t.x - t.r * 0.34, t.y - t.r * 2.18], [t.x, t.y - t.r * 2.42], [t.x + t.r * 0.34, t.y - t.r * 2.18]], "#ffffff");
    }
    return;
  }
  var cols = t.hue < 0.16 ? ["#e8843d", "#f2a541", "#ffc44d"] :
             t.hue < 0.3 ? ["#c7517e", "#e87aa5", "#ffa8c5"] :
                           ["#3f8a4a", "#55a85a", "#79c46d"];
  ellipse(t.x + sway, t.y - t.r * 1.25, t.r, t.r * 0.88, cols[0]);
  ellipse(t.x - t.r * 0.45 + sway, t.y - t.r * 0.95, t.r * 0.66, t.r * 0.58, cols[1]);
  ellipse(t.x + t.r * 0.45 + sway, t.y - t.r * 0.95, t.r * 0.66, t.r * 0.58, cols[1]);
  ellipse(t.x + sway, t.y - t.r * 1.55, t.r * 0.62, t.r * 0.52, cols[2]);
  ctx.fillStyle = "rgba(255,90,80,0.9)";
  for (var a2 = 0; a2 < 5; a2++) {
    ctx.beginPath();
    ctx.arc(t.x + Math.cos(a2 * 2.4 + t.x) * t.r * 0.55, t.y - t.r * 1.15 + Math.sin(a2 * 2.4) * t.r * 0.4, 4, 0, 6.284);
    ctx.fill();
  }
}
function rockDraw(rk) {
  ellipse(rk.x, rk.y + 4, rk.r, rk.r * 0.34, "rgba(30,40,30,0.3)");
  poly([[rk.x - rk.r, rk.y], [rk.x - rk.r * 0.4, rk.y - rk.r * 0.95], [rk.x + rk.r * 0.45, rk.y - rk.r * 1.1], [rk.x + rk.r, rk.y]], "#8d99a6");
  poly([[rk.x - rk.r * 0.4, rk.y - rk.r * 0.95], [rk.x + rk.r * 0.45, rk.y - rk.r * 1.1], [rk.x + rk.r * 0.2, rk.y]], "#aab6c2");
  if (rk.snow) poly([[rk.x - rk.r * 0.42, rk.y - rk.r * 0.92], [rk.x + rk.r * 0.45, rk.y - rk.r * 1.1], [rk.x + rk.r * 0.3, rk.y - rk.r * 0.72], [rk.x - rk.r * 0.2, rk.y - rk.r * 0.7]], "#ffffff");
}

function drawLighthouse(s, now) {
  ellipse(s.x, s.y + 8, 120, 34, "rgba(30,60,25,0.3)");
  /* harbor cottages and a moored boat */
  cottage({ x: s.x + 150, y: s.y + 66, w: 86, roof: "#3f7f9e", lit: true });
  cottage({ x: s.x + 238, y: s.y + 10, w: 72, roof: "#c75146", lit: true });
  ctx.fillStyle = "#9a6a3d"; ctx.fillRect(s.x - 210, s.y + 96, 190, 16);
  poly([[s.x - 196, s.y + 66], [s.x - 96, s.y + 66], [s.x - 116, s.y + 96], [s.x - 176, s.y + 96]], "#b04a3a");
  ctx.strokeStyle = "#6e4a22"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(s.x - 146, s.y + 66); ctx.lineTo(s.x - 146, s.y - 26); ctx.stroke();
  poly([[s.x - 146, s.y - 24], [s.x - 146, s.y + 58], [s.x - 104, s.y + 58]], "#fff6e0");
  /* the tower */
  var tw = 62, th = 250;
  for (var k = 0; k < 5; k++) {
    ctx.fillStyle = k % 2 ? "#e85447" : "#fdf3da";
    var y0 = s.y - th + k * (th / 5);
    poly([[s.x - tw / 2 + k * 3.4, y0 + th / 5], [s.x - tw / 2 + (k - 1) * 3.4, y0],
          [s.x + tw / 2 - (k - 1) * 3.4, y0], [s.x + tw / 2 - k * 3.4, y0 + th / 5]], ctx.fillStyle);
  }
  ctx.fillStyle = "#4a3410"; ctx.fillRect(s.x - 13, s.y - 44, 26, 44);
  ctx.fillStyle = "#ffd94d"; ctx.fillRect(s.x - 8, s.y - 168, 16, 22);
  /* lamp room and rotating beam */
  ctx.fillStyle = "#33415e"; ctx.fillRect(s.x - 34, s.y - th - 16, 68, 14);
  var glow = ctx.createRadialGradient(s.x, s.y - th - 38, 4, s.x, s.y - th - 38, 90);
  glow.addColorStop(0, "rgba(255,240,170,0.95)"); glow.addColorStop(1, "rgba(255,240,170,0)");
  ellipse(s.x, s.y - th - 38, 90, 90, glow);
  ctx.fillStyle = "#ffe98a"; ctx.fillRect(s.x - 20, s.y - th - 56, 40, 38);
  ctx.strokeStyle = "#33415e"; ctx.lineWidth = 4; ctx.strokeRect(s.x - 20, s.y - th - 56, 40, 38);
  poly([[s.x - 30, s.y - th - 56], [s.x, s.y - th - 96], [s.x + 30, s.y - th - 56]], "#c75146");
  var beamA = now * 0.55;
  ctx.save();
  ctx.translate(s.x, s.y - th - 38); ctx.rotate(Math.sin(beamA) * 0.5 - 2.6);
  var bg = ctx.createLinearGradient(0, 0, 430, 0);
  bg.addColorStop(0, "rgba(255,240,170,0.5)"); bg.addColorStop(1, "rgba(255,240,170,0)");
  poly([[0, -8], [430, -64], [430, 64], [0, 8]], bg);
  ctx.restore();
  label(s.x, s.y - th - 128, s.name, true);
}
function drawWindmill(s, now) {
  ellipse(s.x, s.y + 8, 150, 40, "rgba(30,60,25,0.28)");
  ellipse(s.x, s.y + 26, 210, 58, "rgba(255,225,130,0.35)");
  poly([[s.x - 58, s.y], [s.x - 34, s.y - 190], [s.x + 34, s.y - 190], [s.x + 58, s.y]], "#f7ead0");
  poly([[s.x + 6, s.y], [s.x + 34, s.y - 190], [s.x + 58, s.y]], "rgba(120,80,30,0.18)");
  ctx.fillStyle = "#7c5327"; ctx.fillRect(s.x - 14, s.y - 52, 28, 52);
  ctx.fillStyle = "#ffd94d";
  ctx.fillRect(s.x - 30, s.y - 128, 17, 20); ctx.fillRect(s.x + 14, s.y - 96, 17, 20);
  poly([[s.x - 46, s.y - 188], [s.x, s.y - 252], [s.x + 46, s.y - 188]], "#8a5a2e");
  /* four sails, turning */
  var hubX = s.x, hubY = s.y - 196, a0 = now * 0.7;
  for (var k = 0; k < 4; k++) {
    var a = a0 + k * Math.PI / 2;
    var ex = hubX + Math.cos(a) * 128, ey = hubY + Math.sin(a) * 128;
    var px = Math.cos(a + Math.PI / 2), py = Math.sin(a + Math.PI / 2);
    poly([[hubX, hubY], [ex, ey], [ex + px * 34, ey + py * 34], [hubX + px * 34, hubY + py * 34]], "rgba(255,248,228,0.94)");
    ctx.strokeStyle = "#8a6a35"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(hubX, hubY); ctx.lineTo(ex, ey); ctx.stroke();
  }
  ctx.fillStyle = "#6e4a22";
  ctx.beginPath(); ctx.arc(hubX, hubY, 13, 0, 6.284); ctx.fill();
  /* hay bales and a fence of sunflowers */
  [[-170, 60], [180, 84], [130, 30]].forEach(function (o) {
    ellipse(s.x + o[0], s.y + o[1], 34, 26, "#f2c94d");
    ctx.strokeStyle = "#d9a832"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(s.x + o[0], s.y + o[1], 18, 0, 6.284); ctx.stroke();
  });
  for (k = 0; k < 7; k++) {
    var fx = s.x - 210 + k * 34, fy = s.y + 128 + Math.sin(k) * 8;
    ctx.strokeStyle = "#3f8a4a"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx, fy - 44); ctx.stroke();
    ctx.fillStyle = "#ffb03a";
    for (var p = 0; p < 8; p++) {
      var pa = p / 8 * 6.284;
      ctx.beginPath(); ctx.arc(fx + Math.cos(pa) * 11, fy - 52 + Math.sin(pa) * 11, 7, 0, 6.284); ctx.fill();
    }
    ctx.fillStyle = "#7c4a12";
    ctx.beginPath(); ctx.arc(fx, fy - 52, 9, 0, 6.284); ctx.fill();
  }
  label(s.x, s.y - 292, s.name, true);
}
function drawCastle(s, now) {
  ellipse(s.x, s.y + 10, 230, 52, "rgba(60,80,110,0.3)");
  /* curtain wall */
  ctx.fillStyle = "#b9c4d4"; ctx.fillRect(s.x - 190, s.y - 120, 380, 120);
  ctx.fillStyle = "#a3b1c4"; ctx.fillRect(s.x - 190, s.y - 120, 380, 22);
  for (var k = 0; k < 11; k++) ctx.fillRect(s.x - 190 + k * 36, s.y - 142, 22, 24);
  /* keep */
  ctx.fillStyle = "#ccd6e4"; ctx.fillRect(s.x - 86, s.y - 300, 172, 210);
  ctx.fillStyle = "#b9c4d4"; ctx.fillRect(s.x + 40, s.y - 300, 46, 210);
  for (k = 0; k < 6; k++) ctx.fillRect(s.x - 86 + k * 31, s.y - 322, 19, 24);
  /* twin towers with ember-red roofs */
  [-196, 196].forEach(function (o) {
    ctx.fillStyle = "#c3cedd"; ctx.fillRect(s.x + o - 42, s.y - 268, 84, 268);
    ctx.fillStyle = "#aebbd0"; ctx.fillRect(s.x + o + 14, s.y - 268, 28, 268);
    poly([[s.x + o - 56, s.y - 264], [s.x + o, s.y - 372], [s.x + o + 56, s.y - 264]], "#c75146");
    poly([[s.x + o, s.y - 372], [s.x + o + 56, s.y - 264], [s.x + o + 18, s.y - 264]], "rgba(0,0,0,0.18)");
    ellipse(s.x + o, s.y - 366, 30, 10, "#ffffff");
    ctx.fillStyle = "#ffd94d"; ctx.fillRect(s.x + o - 9, s.y - 216, 18, 30);
    /* pennant */
    var wav = Math.sin(now * 4 + o) * 6;
    ctx.strokeStyle = "#6e4a22"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(s.x + o, s.y - 372); ctx.lineTo(s.x + o, s.y - 412); ctx.stroke();
    poly([[s.x + o, s.y - 412], [s.x + o + 52, s.y - 400 + wav], [s.x + o, s.y - 388]], "#ffcf3d");
  });
  /* gate, windows, banners */
  ctx.fillStyle = "#4a3410";
  ctx.beginPath(); ctx.roundRect(s.x - 34, s.y - 92, 68, 92, [34, 34, 0, 0]); ctx.fill();
  ctx.fillStyle = "#ffd94d";
  [[-52, -256], [30, -256], [-12, -196], [-140, -84], [116, -84]].forEach(function (o) {
    ctx.fillRect(s.x + o[0], s.y + o[1], 20, 30);
  });
  [-118, 92].forEach(function (o) {
    poly([[s.x + o, s.y - 118], [s.x + o + 30, s.y - 118], [s.x + o + 30, s.y - 40], [s.x + o + 15, s.y - 56], [s.x + o, s.y - 40]], "#8a2f4a");
    ctx.fillStyle = "#ffcf3d";
    ctx.beginPath(); ctx.arc(s.x + o + 15, s.y - 92, 8, 0, 6.284); ctx.fill();
  });
  label(s.x, s.y - 448, s.name, true);
}
function drawObservatory(s, now) {
  ellipse(s.x, s.y + 8, 170, 44, "rgba(30,60,25,0.3)");
  /* stone drum and copper dome */
  ctx.fillStyle = "#e8dcc2"; ctx.fillRect(s.x - 96, s.y - 150, 192, 150);
  ctx.fillStyle = "#d9c9a4"; ctx.fillRect(s.x + 44, s.y - 150, 52, 150);
  ctx.fillStyle = "#b08d45"; ctx.fillRect(s.x - 104, s.y - 164, 208, 16);
  var dg = ctx.createLinearGradient(s.x - 110, 0, s.x + 110, 0);
  dg.addColorStop(0, "#3f9a8a"); dg.addColorStop(0.5, "#63c7ae"); dg.addColorStop(1, "#2e7a6c");
  ctx.fillStyle = dg;
  ctx.beginPath(); ctx.arc(s.x, s.y - 162, 108, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = "rgba(20,80,70,0.5)"; ctx.lineWidth = 3;
  for (var k = -2; k <= 2; k++) {
    ctx.beginPath();
    ctx.moveTo(s.x + k * 42, s.y - 162);
    ctx.quadraticCurveTo(s.x + k * 30, s.y - 244, s.x, s.y - 270);
    ctx.stroke();
  }
  /* telescope poking from the dome slit */
  ctx.save(); ctx.translate(s.x + 26, s.y - 238); ctx.rotate(-0.62);
  ctx.fillStyle = "#c9a24d"; ctx.fillRect(0, -13, 150, 26);
  ctx.fillStyle = "#8a6a35"; ctx.fillRect(128, -17, 26, 34);
  ctx.fillStyle = "#9be7ff"; ctx.fillRect(146, -13, 8, 26);
  ctx.restore();
  /* door, round windows, star chart board */
  ctx.fillStyle = "#5a3d16";
  ctx.beginPath(); ctx.roundRect(s.x - 20, s.y - 76, 40, 76, [20, 20, 0, 0]); ctx.fill();
  [[-62, -104], [52, -104]].forEach(function (o) {
    ctx.fillStyle = "#ffe98a";
    ctx.beginPath(); ctx.arc(s.x + o[0], s.y + o[1], 16, 0, 6.284); ctx.fill();
    ctx.strokeStyle = "#8a6a35"; ctx.lineWidth = 3; ctx.stroke();
  });
  ctx.fillStyle = "#26335e"; ctx.fillRect(s.x + 128, s.y - 96, 74, 60);
  ctx.strokeStyle = "#8a6a35"; ctx.strokeRect(s.x + 128, s.y - 96, 74, 60);
  ctx.fillStyle = "#ffffff";
  for (k = 0; k < 14; k++) {
    ctx.beginPath();
    ctx.arc(s.x + 138 + (k * 37) % 56, s.y - 88 + (k * 23) % 44, 2.2, 0, 6.284);
    ctx.fill();
  }
  /* dock and rowboat on the lake shore */
  ctx.fillStyle = "#9a6a3d"; ctx.fillRect(s.x + 120, s.y + 118, 210, 18);
  for (k = 0; k < 5; k++) ctx.fillRect(s.x + 132 + k * 46, s.y + 118, 10, 34);
  poly([[s.x + 196, s.y + 176], [s.x + 300, s.y + 176], [s.x + 278, s.y + 204], [s.x + 216, s.y + 204]], "#7a4a8a");
  ctx.fillStyle = "#f7ead0"; ctx.fillRect(s.x + 228, s.y + 182, 40, 8);
  label(s.x, s.y - 316, s.name, true);
}
function drawShrine(s, now) {
  ellipse(s.x, s.y + 10, 200, 50, "rgba(30,60,25,0.3)");
  /* stepped stone terrace */
  ctx.fillStyle = "#cdbb96"; ctx.fillRect(s.x - 190, s.y - 26, 380, 30);
  ctx.fillStyle = "#bfa87e"; ctx.fillRect(s.x - 156, s.y - 56, 312, 32);
  ctx.fillStyle = "#b1986c"; ctx.fillRect(s.x - 122, s.y - 86, 244, 32);
  /* six pillars with a broken architrave */
  for (var k = 0; k < 6; k++) {
    var px = s.x - 150 + k * 60;
    var ph = (k === 2 || k === 3) ? 168 : 132;
    ctx.fillStyle = "#e8dcc2"; ctx.fillRect(px - 13, s.y - 86 - ph, 26, ph);
    ctx.fillStyle = "#d9c9a4"; ctx.fillRect(px + 4, s.y - 86 - ph, 9, ph);
    ctx.fillStyle = "#b08d45"; ctx.fillRect(px - 17, s.y - 92 - ph, 34, 12);
    ctx.fillRect(px - 17, s.y - 98, 34, 12);
  }
  ctx.fillStyle = "#e8dcc2"; ctx.fillRect(s.x - 176, s.y - 272, 352, 22);
  ctx.fillStyle = "#b08d45"; ctx.fillRect(s.x - 176, s.y - 252, 352, 8);
  /* the great ember, breathing */
  var pulse = 1 + Math.sin(now * 2.6) * 0.1;
  var eg = ctx.createRadialGradient(s.x, s.y - 150, 6, s.x, s.y - 150, 130 * pulse);
  eg.addColorStop(0, "rgba(255,220,140,0.95)");
  eg.addColorStop(0.4, "rgba(255,140,50,0.55)");
  eg.addColorStop(1, "rgba(255,110,40,0)");
  ellipse(s.x, s.y - 150, 130 * pulse, 130 * pulse, eg);
  ctx.fillStyle = "#5a3d16";
  poly([[s.x - 52, s.y - 86], [s.x + 52, s.y - 86], [s.x + 34, s.y - 122], [s.x - 34, s.y - 122]], "#6e4a22");
  for (k = 0; k < 3; k++) {
    var fh = (74 - k * 18) * pulse, fw = 34 - k * 8;
    var sway = Math.sin(now * 5 + k * 1.7) * 7;
    poly([[s.x - fw, s.y - 116], [s.x + sway, s.y - 116 - fh], [s.x + fw, s.y - 116]],
         ["#ff7a2e", "#ffb03a", "#ffe98a"][k]);
  }
  /* floating sparks */
  ctx.fillStyle = "#ffcf6e";
  for (k = 0; k < 12; k++) {
    var sa = now * 0.7 + k * 2.4;
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(sa) * (70 + (k % 3) * 26), s.y - 150 + Math.sin(sa * 1.3) * 56, 3.4, 0, 6.284);
    ctx.fill();
  }
  label(s.x, s.y - 312, s.name, true);
}
var LANDMARK_DRAW = {
  lighthouse: drawLighthouse, windmill: drawWindmill, castle: drawCastle,
  observatory: drawObservatory, shrine: drawShrine
};

/* ---------- people, pony cart, beacon ---------- */
function personDraw(x, y, face, step, coat, hat, parcel) {
  var bob = Math.abs(Math.sin(step)) * 4;
  ellipse(x, y + 4, 22, 8, "rgba(30,60,25,0.35)");
  var legSwing = Math.sin(step) * 11;
  ctx.strokeStyle = "#4a3a5e"; ctx.lineWidth = 8; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + legSwing, y - 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x - legSwing, y - 2); ctx.stroke();
  /* coat with a swinging hem */
  poly([[x - 15, y - 24 - bob], [x - 11, y - 62 - bob], [x + 11, y - 62 - bob], [x + 15, y - 24 - bob]], coat);
  ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(x - 3, y - 62 - bob, 6, 34);
  /* arms */
  ctx.strokeStyle = coat; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x - 10, y - 56 - bob); ctx.lineTo(x - 16 - legSwing * 0.5, y - 30 - bob); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 10, y - 56 - bob); ctx.lineTo(x + 16 + legSwing * 0.5, y - 30 - bob); ctx.stroke();
  /* head, hair, hat */
  ctx.fillStyle = "#f6c79b";
  ctx.beginPath(); ctx.arc(x, y - 76 - bob, 14, 0, 6.284); ctx.fill();
  ctx.fillStyle = "#5a3d16";
  ctx.beginPath(); ctx.arc(x - face * 3, y - 82 - bob, 13, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (hat) {
    ellipse(x, y - 88 - bob, 24, 7, hat);
    ctx.fillStyle = hat;
    ctx.beginPath(); ctx.roundRect(x - 13, y - 106 - bob, 26, 20, 8); ctx.fill();
    ctx.fillStyle = "#ffcf3d"; ctx.fillRect(x - 13, y - 92 - bob, 26, 5);
  }
  ctx.fillStyle = "#33241a";
  ctx.beginPath(); ctx.arc(x + face * 6, y - 76 - bob, 2.2, 0, 6.284); ctx.fill();
  if (parcel) {
    /* the parcel rides in a satchel on the back */
    ctx.fillStyle = "#c98d4b";
    ctx.beginPath(); ctx.roundRect(x - face * 30 - 13, y - 58 - bob, 27, 24, 4); ctx.fill();
    ctx.strokeStyle = "#8a5a2e"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(x - face * 30 - 13, y - 46 - bob); ctx.lineTo(x - face * 30 + 14, y - 46 - bob); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - face * 30, y - 58 - bob); ctx.lineTo(x - face * 30, y - 34 - bob); ctx.stroke();
    ctx.fillStyle = "#e85447";
    ctx.beginPath(); ctx.arc(x - face * 30, y - 46 - bob, 4, 0, 6.284); ctx.fill();
  }
}
function cartDraw(c, now, gallop) {
  var f = c.face, bob = gallop ? Math.abs(Math.sin(now * 11)) * 4 : 0;
  ellipse(c.x, c.y + 8, 96, 24, "rgba(30,60,25,0.35)");
  /* pony */
  var px = c.x + f * 74, py = c.y - 6 - bob;
  ellipse(px, py - 30, 44, 26, "#a8703f");
  ellipse(px + f * 42, py - 52, 22, 16, "#b9834e");
  poly([[px + f * 30, py - 66], [px + f * 40, py - 86], [px + f * 48, py - 64]], "#8a5a2e");
  ctx.fillStyle = "#5a3d16";
  ctx.beginPath(); ctx.arc(px + f * 50, py - 54, 3.4, 0, 6.284); ctx.fill();
  /* mane and tail */
  poly([[px + f * 18, py - 72], [px + f * 34, py - 78], [px + f * 22, py - 34], [px + f * 6, py - 40]], "#5a3d16");
  var tailSway = Math.sin(now * 3.2) * 8;
  poly([[px - f * 42, py - 44], [px - f * 66, py - 8 + tailSway], [px - f * 36, py - 18]], "#5a3d16");
  /* legs */
  ctx.strokeStyle = "#8a5a2e"; ctx.lineWidth = 9; ctx.lineCap = "round";
  var ls = gallop ? Math.sin(now * 11) * 20 : 0;
  [[-28, ls], [-14, -ls], [22, -ls], [34, ls]].forEach(function (o) {
    ctx.beginPath(); ctx.moveTo(px + o[0], py - 14); ctx.lineTo(px + o[0] + o[1] * 0.7, py + 16); ctx.stroke();
  });
  /* shafts and cart bed */
  ctx.strokeStyle = "#7c5327"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(px - f * 30, py - 26); ctx.lineTo(c.x - f * 6, c.y - 30 - bob); ctx.stroke();
  ctx.fillStyle = "#b9834e";
  ctx.beginPath(); ctx.roundRect(c.x - 58, c.y - 58 - bob, 104, 44, 8); ctx.fill();
  ctx.fillStyle = "#9a6a3d"; ctx.fillRect(c.x - 58, c.y - 58 - bob, 104, 12);
  /* parcels and a lantern in the back */
  ctx.fillStyle = "#c98d4b"; ctx.fillRect(c.x - 46, c.y - 82 - bob, 34, 28);
  ctx.fillStyle = "#e0aa63"; ctx.fillRect(c.x - 8, c.y - 78 - bob, 30, 24);
  ctx.strokeStyle = "#8a5a2e"; ctx.lineWidth = 2.4;
  ctx.strokeRect(c.x - 46, c.y - 82 - bob, 34, 28);
  ctx.strokeRect(c.x - 8, c.y - 78 - bob, 30, 24);
  var lg = ctx.createRadialGradient(c.x + 40, c.y - 74 - bob, 2, c.x + 40, c.y - 74 - bob, 44);
  lg.addColorStop(0, "rgba(255,230,150,0.95)"); lg.addColorStop(1, "rgba(255,230,150,0)");
  ellipse(c.x + 40, c.y - 74 - bob, 44, 44, lg);
  ctx.fillStyle = "#ffe98a"; ctx.fillRect(c.x + 33, c.y - 84 - bob, 14, 18);
  ctx.strokeStyle = "#5a3d16"; ctx.lineWidth = 2.6; ctx.strokeRect(c.x + 33, c.y - 84 - bob, 14, 18);
  /* big spoked wheels */
  [-34, 30].forEach(function (o) {
    var wx = c.x + o, wy = c.y - 8;
    ctx.strokeStyle = "#6e4a22"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(wx, wy, 25, 0, 6.284); ctx.stroke();
    ctx.lineWidth = 3.4;
    var rot = gallop ? now * 7 : 0.6;
    for (var k = 0; k < 6; k++) {
      var a = rot + k * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.cos(a) * 24, wy + Math.sin(a) * 24); ctx.stroke();
    }
    ctx.fillStyle = "#c9a24d";
    ctx.beginPath(); ctx.arc(wx, wy, 6, 0, 6.284); ctx.fill();
  });
}
function beaconDraw(s, now) {
  var pulse = (now * 0.9) % 1;
  ctx.strokeStyle = "rgba(255,207,61," + (0.85 * (1 - pulse)) + ")";
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(s.x, s.y + 6, 60 + pulse * 110, 20 + pulse * 36, 0, 0, 6.284); ctx.stroke();
  var bobY = Math.sin(now * 2.8) * 9;
  ctx.fillStyle = "#ffcf3d";
  poly([[s.x, s.y - 196 + bobY], [s.x - 19, s.y - 240 + bobY], [s.x + 19, s.y - 240 + bobY]], "#ffcf3d");
  ctx.strokeStyle = "#8a5a00"; ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(s.x, s.y - 196 + bobY); ctx.lineTo(s.x - 19, s.y - 240 + bobY);
  ctx.lineTo(s.x + 19, s.y - 240 + bobY); ctx.closePath(); ctx.stroke();
  ctx.fillStyle = "#7a4d00"; ctx.font = "700 21px Georgia, serif";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText("!", s.x, s.y - 228 + bobY);
}

/* ---------- render one frame ---------- */
function render(now) {
  drawGround(now);
  ctx.save(); ctx.translate(-cam.x, -cam.y);
  var viewL = cam.x - 260, viewR = cam.x + VW + 260, viewT = cam.y - 340, viewB = cam.y + VH + 160;
  /* coins */
  coins.forEach(function (c) {
    if (c.taken || c.x < viewL || c.x > viewR || c.y < viewT || c.y > viewB) return;
    var bobY = Math.sin(now * 3 + c.phase) * 4;
    var squash = Math.abs(Math.cos(now * 2.6 + c.phase)) * 0.75 + 0.25;
    ellipse(c.x, c.y + 8, 13, 4.5, "rgba(30,60,25,0.3)");
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath(); ctx.ellipse(c.x, c.y - 12 + bobY, 12 * squash, 12, 0, 0, 6.284); ctx.fill();
    ctx.strokeStyle = "#c99600"; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = "#c99600"; ctx.font = "700 13px Georgia, serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    if (squash > 0.55) ctx.fillText("\u2605", c.x, c.y - 11 + bobY);
  });
  /* fences */
  ctx.fillStyle = "#9a6a3d";
  fences.forEach(function (f) {
    if (f.x < viewL || f.x > viewR || f.y < viewT || f.y > viewB) return;
    ctx.fillRect(f.x - 3, f.y - 30, 7, 32);
    ctx.fillRect(f.x - 18, f.y - 24, 36, 5);
    ctx.fillRect(f.x - 18, f.y - 13, 36, 5);
  });
  /* depth-sorted world: scenery, buildings, folk, courier */
  var drawables = [];
  trees.forEach(function (t) { if (t.x > viewL && t.x < viewR && t.y > viewT && t.y < viewB) drawables.push({ y: t.y, fn: function () { treeDraw(t, now); } }); });
  rocks.forEach(function (rk) { if (rk.x > viewL && rk.x < viewR && rk.y > viewT && rk.y < viewB) drawables.push({ y: rk.y, fn: function () { rockDraw(rk); } }); });
  houses.forEach(function (h) { drawables.push({ y: h.y, fn: function () { cottage(h); } }); });
  stalls.forEach(function (s) { drawables.push({ y: s.y, fn: function () { stallDraw(s); } }); });
  STOPS.forEach(function (s) { drawables.push({ y: s.y + 2, fn: function () { LANDMARK_DRAW[s.id](s, now); } }); });
  FOLK.forEach(function (f) {
    drawables.push({ y: f.y, fn: function () {
      personDraw(f.x, f.y, f.face || 1, f.step, f.c, null, false);
      if (dist(player.x, player.y, f.x, f.y) < 210) {
        ctx.font = "italic 600 15px Georgia, serif";
        var w = Math.min(330, ctx.measureText(f.line).width + 26);
        ctx.fillStyle = "rgba(255,250,235,0.96)";
        ctx.beginPath(); ctx.roundRect(f.x - w / 2, f.y - 168, w, 46, 12); ctx.fill();
        ctx.strokeStyle = "#b08d45"; ctx.lineWidth = 1.6; ctx.stroke();
        poly([[f.x - 8, f.y - 122], [f.x + 8, f.y - 122], [f.x, f.y - 106]], "rgba(255,250,235,0.96)");
        ctx.fillStyle = "#4a3410"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(f.name, f.x, f.y - 154);
        ctx.font = "italic 14px Georgia, serif";
        ctx.fillText(f.line, f.x, f.y - 134);
      }
    } });
  });
  if (!riding) drawables.push({ y: cart.y, fn: function () { cartDraw(cart, now, false); } });
  drawables.push({ y: player.y + 1, fn: function () {
    if (riding) {
      cartDraw(cart, now, player.moving);
      personDraw(player.x - player.face * 6, player.y - 52, player.face, player.moving ? now * 2 : 0, "#2e7a6c", "#c75146", true);
    } else {
      personDraw(player.x, player.y, player.face, player.moving ? player.step : 0, "#2e7a6c", "#c75146", questIdx < STOPS.length);
    }
    label(player.x, player.y - 138, "You \u00B7 the courier", false);
  } });
  drawables.sort(function (a, b) { return a.y - b.y; });
  drawables.forEach(function (d) { d.fn(); });
  /* village sign */
  if (VILLAGE.x > viewL && VILLAGE.x < viewR && VILLAGE.y > viewT && VILLAGE.y < viewB) {
    label(VILLAGE.x, VILLAGE.y - 196, "Emberbrook Village", true);
  }
  var stop = STOPS[questIdx];
  if (stop) beaconDraw(stop, now);
  if (clickTarget) {
    ctx.strokeStyle = "rgba(255,233,184,0.9)"; ctx.lineWidth = 3;
    var pr = 12 + Math.sin(now * 6) * 4;
    ctx.beginPath(); ctx.ellipse(clickTarget.x, clickTarget.y, pr, pr * 0.4, 0, 0, 6.284); ctx.stroke();
  }
  /* particles */
  particles.forEach(function (p) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.284); ctx.fill();
  });
  ctx.globalAlpha = 1;
  /* drifting cloud shadows */
  clouds.forEach(function (cl) {
    if (cl.x + cl.r < cam.x || cl.x - cl.r > cam.x + VW || cl.y + cl.r < cam.y || cl.y - cl.r > cam.y + VH) return;
    ellipse(cl.x, cl.y, cl.r, cl.r * 0.42, "rgba(30,50,90,0.13)");
    ellipse(cl.x - cl.r * 0.4, cl.y + 14, cl.r * 0.6, cl.r * 0.3, "rgba(30,50,90,0.10)");
  });
  /* birds */
  ctx.strokeStyle = "rgba(30,40,70,0.8)"; ctx.lineWidth = 3; ctx.lineCap = "round";
  birds.forEach(function (bd) {
    if (bd.x < viewL || bd.x > viewR || bd.y < viewT || bd.y > viewB) return;
    var flap = Math.sin(now * 9 + bd.phase) * 7;
    ctx.beginPath();
    ctx.moveTo(bd.x - 15, bd.y + flap);
    ctx.quadraticCurveTo(bd.x - 5, bd.y - 6, bd.x, bd.y);
    ctx.quadraticCurveTo(bd.x + 5, bd.y - 6, bd.x + 15, bd.y + flap);
    ctx.stroke();
  });
  ctx.restore();
  /* warm dusk vignette creeping in as the route goes on */
  var dusk = questIdx / STOPS.length;
  var vg = ctx.createRadialGradient(VW / 2, VH / 2, VH * 0.42, VW / 2, VH / 2, VH * 0.95);
  vg.addColorStop(0, "rgba(255,150,60,0)");
  vg.addColorStop(1, "rgba(70,30,90," + (0.10 + dusk * 0.16) + ")");
  ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  drawMinimap(now);
}

/* ---------- maps: the whole valley at a glance ---------- */
function paintMap(g, w, h, detailed) {
  var sx = w / WORLD_W, sy = h / WORLD_H;
  function X(v) { return v * sx; }
  function Y(v) { return v * sy; }
  var grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, "#9ed48a"); grad.addColorStop(1, "#6db35e");
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.fillStyle = "#eef4fb";
  g.beginPath(); g.ellipse(X(3050), Y(330), 780 * sx, 430 * sy, 0, 0, 6.284); g.fill();
  g.fillStyle = "#f2d492";
  g.beginPath(); g.ellipse(X(3350), Y(2050), 620 * sx, 640 * sy, 0, 0, 6.284); g.fill();
  g.fillStyle = "#2f97c9";
  g.beginPath(); g.moveTo(0, 0);
  for (var yy = 0; yy <= WORLD_H; yy += 90) g.lineTo(X(300 + Math.sin(yy * 0.004) * 70), Y(yy));
  g.lineTo(0, h); g.closePath(); g.fill();
  g.strokeStyle = "#3fa7d6"; g.lineWidth = Math.max(3, 92 * sx); g.lineCap = "round";
  g.beginPath();
  for (yy = 220; yy <= 2380; yy += 90) {
    var rx = 1980 + Math.sin(yy * 0.0022) * 260;
    if (yy === 220) g.moveTo(X(rx), Y(yy)); else g.lineTo(X(rx), Y(yy));
  }
  g.stroke();
  g.fillStyle = "#3fa7d6";
  g.beginPath(); g.ellipse(X(LAKE.x), Y(LAKE.y), LAKE.rx * sx, LAKE.ry * sy, 0, 0, 6.284); g.fill();
  /* roads, then the gold postal route */
  ROADS.forEach(function (road) {
    g.strokeStyle = "#e8d5a3"; g.lineWidth = detailed ? 7 : 3.4;
    g.beginPath();
    for (var t = 0; t <= 1.001; t += 0.05) {
      var p = roadPoint(road[0], road[1], t);
      if (t === 0) g.moveTo(X(p.x), Y(p.y)); else g.lineTo(X(p.x), Y(p.y));
    }
    g.stroke();
  });
  var routePts = [START].concat(STOPS);
  g.strokeStyle = "#ff9d1c"; g.lineWidth = detailed ? 4.4 : 2.6;
  g.setLineDash([9, 7]);
  g.beginPath();
  for (var k = 0; k < routePts.length - 1; k++) {
    for (var t2 = 0; t2 <= 1.001; t2 += 0.05) {
      var p2 = roadPoint(routePts[k], routePts[k + 1], t2);
      if (k === 0 && t2 === 0) g.moveTo(X(p2.x), Y(p2.y)); else g.lineTo(X(p2.x), Y(p2.y));
    }
  }
  g.stroke(); g.setLineDash([]);
  /* village and stops */
  g.fillStyle = "#c75146";
  g.beginPath(); g.arc(X(VILLAGE.x), Y(VILLAGE.y), detailed ? 9 : 5, 0, 6.284); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 2; g.stroke();
  if (detailed) {
    g.fillStyle = "#4a3410"; g.font = "700 17px Georgia, serif";
    g.textAlign = "center";
    g.fillText("Emberbrook Village", X(VILLAGE.x), Y(VILLAGE.y) - 16);
    g.fillStyle = "rgba(20,70,110,0.85)"; g.font = "italic 700 19px Georgia, serif";
    g.fillText("the Shimmering Sea", X(150), Y(1200));
    g.fillText("Mirror Lake", X(LAKE.x), Y(LAKE.y) + 6);
    g.fillStyle = "rgba(90,110,140,0.9)";
    g.fillText("the Snowfield", X(3050), Y(180));
    g.fillStyle = "rgba(150,105,30,0.95)";
    g.fillText("Saffron Desert", X(3300), Y(2150));
    g.fillStyle = "rgba(40,100,50,0.9)";
    g.fillText("Pinewood", X(560), Y(420));
  }
  STOPS.forEach(function (s, idx) {
    var isNow = idx === questIdx;
    g.fillStyle = s.done ? "#55a85a" : (isNow ? "#ffcf3d" : "#ffffff");
    g.beginPath(); g.arc(X(s.x), Y(s.y), detailed ? 13 : 7, 0, 6.284); g.fill();
    g.strokeStyle = "#7a4d00"; g.lineWidth = 2.4; g.stroke();
    g.fillStyle = "#4a3410";
    g.font = "700 " + (detailed ? 16 : 10) + "px Georgia, serif";
    g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(s.done ? "\u2713" : String(idx + 1), X(s.x), Y(s.y) + 1);
    if (detailed) {
      g.font = "700 18px Georgia, serif";
      var tw = g.measureText(s.name).width + 18;
      g.fillStyle = "rgba(255,248,228,0.92)";
      g.beginPath(); g.roundRect(X(s.x) - tw / 2, Y(s.y) - 44, tw, 27, 13); g.fill();
      g.strokeStyle = "#b08d45"; g.lineWidth = 1.6; g.stroke();
      g.fillStyle = "#4a3410";
      g.fillText(s.name, X(s.x), Y(s.y) - 30);
    }
  });
  /* the courier, blinking */
  var blink = 0.65 + Math.sin(performance.now() / 220) * 0.35;
  g.fillStyle = "rgba(46,122,108," + blink + ")";
  g.beginPath(); g.arc(X(player.x), Y(player.y), detailed ? 11 : 6.5, 0, 6.284); g.fill();
  g.strokeStyle = "#ffffff"; g.lineWidth = 2.6; g.stroke();
  g.fillStyle = "#ffffff";
  g.beginPath(); g.arc(X(player.x), Y(player.y), detailed ? 4 : 2.6, 0, 6.284); g.fill();
}
var mini = document.getElementById("minimap");
function drawMinimap() { paintMap(mini.getContext("2d"), mini.width, mini.height, false); }
function drawBigMap() {
  var big = document.getElementById("bigmap");
  paintMap(big.getContext("2d"), big.width, big.height, true);
}

/* ---------- screenshot poses (real renders, staged starts) ---------- */
function stageShot() {
  var hash = location.hash;
  var poses = {
    "#shot1": { x: 1170, y: 610, quest: 1, coins: 11, time: 214, ride: false, face: 1 },
    "#shot2": { x: 720, y: 1920, quest: 0, coins: 7, time: 96, ride: false, face: -1 },
    "#shot3": { x: 2690, y: 330, quest: 2, coins: 18, time: 268, ride: true, face: 1 },
    "#shot4": { x: 1750, y: 1330, quest: 4, coins: 31, time: 512, ride: false, face: 1 }
  };
  var pose = poses[hash];
  if (hash === "#map") {
    player.x = 1500; player.y = 1400; questIdx = 2; coinCount = 14; elapsed = 301;
    STOPS[0].done = STOPS[1].done = true;
    refreshQuest(); toggleMap();
    return;
  }
  if (!pose) return;
  player.x = pose.x; player.y = pose.y; player.face = pose.face;
  cart.x = pose.x + 96; cart.y = pose.y + 30; cart.face = pose.face;
  questIdx = pose.quest; coinCount = pose.coins; elapsed = pose.time;
  for (var k = 0; k < pose.quest; k++) STOPS[k].done = true;
  if (pose.ride) { riding = true; cart.x = player.x; cart.y = player.y; }
  cam.x = clamp(player.x - VW / 2, 0, WORLD_W - VW);
  cam.y = clamp(player.y - VH / 2, 0, WORLD_H - VH);
  refreshQuest();
  toast("Parcel " + (pose.quest + 1) + " of 5: " + STOPS[pose.quest].parcel + " \u2192 " + STOPS[pose.quest].name, 60);
}

/* ---------- main loop ---------- */
resetGame();
stageShot();
if (!shotMode) {
  toast("Welcome to Emberfall Vale! Deliver five parcels before dusk \u2014 WASD or click to walk, E at the golden marker.", 6);
}
var lastT = performance.now() / 1000;
function frame() {
  var now = performance.now() / 1000;
  var dt = Math.min(0.05, now - lastT);
  lastT = now;
  update(dt, now);
  render(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
