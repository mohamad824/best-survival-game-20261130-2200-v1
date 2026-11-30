// Day/night cycle, lighting, weather (ash-fall / rain / wind).
import { DAY_LEN, NIGHT_LEN, log, addScore } from './state.js';
import { sfx } from './audio.js';

export function updateClock(G, dt) {
  const span = DAY_LEN + NIGHT_LEN;
  G.clock = (G.clock + dt / span) % 1;
  const wasNight = G.night;
  G.night = G.clock > DAY_LEN / span;
  if (G.night && !wasNight) {
    G.nightCount++;
    log(G, 'Night ' + G.nightCount + ' falls — cold bites, ash-wolves hunt');
    if (G.day === 3 && !G.bossWarned) { G.bossWarned = true; spawnBoss(G); }
    spawnWolves(G, 2 + G.nightCount);
    sfx.wolf();
  }
  if (!G.night && wasNight) {
    G.day++;
    addScore(G, 200, 'Survived the night');
    log(G, 'Dawn of Day ' + G.day + ' — you lived. +' + (200 * G.chain) + ' pts');
    if (G.day > 3 && !G.over) { G.won = true; G.over = true; sfx.win(); log(G, 'YOU SURVIVED ALL 3 NIGHTS!'); }
  }
  // weather drift
  G.rainT -= dt;
  if (G.rainT <= 0) {
    G.weather = G.rng() < 0.45 ? 'rain' : G.rng() < 0.5 ? 'wind' : 'ash';
    G.rainT = 14 + G.rng() * 16;
    if (G.weather === 'rain') log(G, 'Rain hisses on the embers — fires burn faster');
    if (G.weather === 'wind') log(G, 'Wind gusts — ash stings your eyes');
  }
  G.wind = G.weather === 'wind' ? 2.2 : G.weather === 'rain' ? 0.9 : 0.4;
  // particles
  if (G.parts.length < 90) {
    G.parts.push({ x: G.cam.x + G.rng() * 1280, y: G.cam.y - 10, vx: (G.rng() - 0.5) * 40 - G.wind * 30, vy: 30 + G.rng() * 50, s: 1 + G.rng() * 3, kind: G.weather });
  }
  for (const p of G.parts) { p.x += (p.vx + G.wind * 20) * dt; p.y += p.vy * dt; }
  G.parts = G.parts.filter(p => p.y < G.cam.y + 740 && p.x > G.cam.x - 40 && p.x < G.cam.x + 1320);
}

export function spawnWolves(G, n) {
  for (let i = 0; i < n; i++) {
    const a = G.rng() * Math.PI * 2;
    G.enemies.push({ kind: 'wolf', x: G.player.x + Math.cos(a) * 520, y: G.player.y + Math.sin(a) * 420, hp: 40, maxHp: 40, r: 20, speed: 120 + G.day * 8, atkCd: 0, flash: 0 });
  }
}
export function spawnBoss(G) {
  G.boss = { name: 'ASH ALPHA', x: G.player.x, y: G.player.y - 420, hp: 620, maxHp: 620, phase: 1, r: 44, speed: 110, atkCd: 2, flash: 0, howl: 0 };
  log(G, 'THE ASH ALPHA rises — a three-phase beast of cinders!');
  sfx.boss();
}

// 0 = noon bright, 1 = midnight dark
export function darkness(G) {
  if (!G.night) return 0.12 + 0.15 * Math.abs(G.clock - 0.3) * 2;
  return 0.78;
}
export function sunDir() { return { x: -0.6, y: -0.8 }; }

export function drawWeather(ctx, G) {
  for (const p of G.parts) {
    if (p.kind === 'rain') { ctx.strokeStyle = 'rgba(170,210,235,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - 4, p.y + 12); ctx.stroke(); }
    else if (p.kind === 'wind') { ctx.strokeStyle = 'rgba(200,190,170,0.4)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + 14, p.y + 2); ctx.stroke(); }
    else { ctx.fillStyle = p.s > 2.4 ? 'rgba(255,150,60,0.85)' : 'rgba(210,200,190,0.6)'; ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, Math.PI * 2); ctx.fill(); }
  }
}

let lightCanvas = null;
export function drawLighting(ctx, G) {
  const d = darkness(G);
  if (!lightCanvas) { lightCanvas = document.createElement('canvas'); lightCanvas.width = 1280; lightCanvas.height = 720; }
  const lc = lightCanvas.getContext('2d');
  lc.setTransform(1, 0, 0, 1, 0, 0);
  lc.clearRect(0, 0, 1280, 720);
  lc.fillStyle = 'rgba(6,10,26,' + d.toFixed(2) + ')';
  lc.fillRect(0, 0, 1280, 720);
  // punch glow holes in the dark layer only — never erase the world itself
  lc.globalCompositeOperation = 'destination-out';
  const hole = (sx, sy, r) => {
    const g = lc.createRadialGradient(sx, sy, 10, sx, sy, r);
    g.addColorStop(0, 'rgba(0,0,0,0.95)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    lc.fillStyle = g; lc.beginPath(); lc.arc(sx, sy, r, 0, Math.PI * 2); lc.fill();
  };
  for (const f of G.fires) hole(f.x - G.cam.x, f.y - G.cam.y, f.r + 70);
  if (G.player.torchOn) hole(G.player.x - G.cam.x, G.player.y - G.cam.y, 190);
  lc.globalCompositeOperation = 'source-over';
  ctx.drawImage(lightCanvas, G.cam.x, G.cam.y);
  // warm tint over fires
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const f of G.fires) {
    const g = ctx.createRadialGradient(f.x, f.y, 5, f.x, f.y, f.r + 40);
    g.addColorStop(0, 'rgba(255,140,40,0.28)'); g.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, f.r + 40, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
