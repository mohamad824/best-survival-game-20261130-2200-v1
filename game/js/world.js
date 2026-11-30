// World: ember-isle terrain, resource nodes, volcano, drawing.
import { WORLD_W, WORLD_H } from './state.js';
import { makeRng, range, irange, pick } from './rng.js';

export function genWorld(G) {
  const rng = makeRng(777);
  G.nodes = [];
  const kinds = ['tree', 'tree', 'tree', 'rock', 'rock', 'bush', 'bush', 'fish'];
  for (let i = 0; i < 64; i++) {
    const kind = kinds[i % kinds.length];
    let x, y, ok = false, tries = 0;
    while (!ok && tries++ < 20) {
      x = range(rng, 180, WORLD_W - 180); y = range(rng, 220, WORLD_H - 140);
      const d = Math.hypot(x - 1100, y - 760);
      ok = d > 260 && d < 900;
    }
    const base = { tree: { hp: 3, yield: 'wood', n: 3 }, rock: { hp: 4, yield: 'stone', n: 2 }, bush: { hp: 2, yield: 'berry', n: 3 }, fish: { hp: 2, yield: 'fish', n: 2 } }[kind];
    G.nodes.push({ kind, x, y, hp: base.hp, maxHp: base.hp, yield: base.yield, n: base.n, sway: rng() * 6.28, r: kind === 'tree' ? 26 : kind === 'rock' ? 24 : 20 });
  }
  // volcano at the north centre, lava pools
  G.volcano = { x: 1100, y: 150 };
  G.lava = [{ x: 980, y: 300, r: 46 }, { x: 1240, y: 320, r: 38 }, { x: 1100, y: 420, r: 30 }];
}

function islandPath(ctx) {
  ctx.beginPath();
  ctx.ellipse(1100, 780, 980, 640, 0, 0, Math.PI * 2);
  ctx.closePath();
}

export function drawWorld(ctx, G) {
  const t = G.time;
  // sea
  const sea = ctx.createLinearGradient(0, 0, 0, 1500);
  sea.addColorStop(0, '#0a2e3d'); sea.addColorStop(1, '#06222e');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // waves
  ctx.strokeStyle = 'rgba(120,220,230,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 14; i++) {
    const wy = 60 + i * 100 + Math.sin(t * 0.7 + i) * 8;
    ctx.beginPath();
    for (let x = 0; x < WORLD_W; x += 60) ctx.lineTo(x, wy + Math.sin(x * 0.01 + t + i) * 7);
    ctx.stroke();
  }
  // beach + grass
  islandPath(ctx); ctx.fillStyle = '#c9a86a'; ctx.fill();
  ctx.save(); islandPath(ctx); ctx.clip();
  ctx.beginPath(); ctx.ellipse(1100, 800, 900, 570, 0, 0, Math.PI * 2); ctx.fillStyle = '#4a6b35'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(1100, 820, 760, 470, 0, 0, Math.PI * 2); ctx.fillStyle = '#557a3a'; ctx.fill();
  // grass tufts
  const rng = makeRng(42);
  for (let i = 0; i < 260; i++) {
    const x = range(rng, 260, 1940), y = range(rng, 260, 1340);
    if (Math.hypot((x - 1100) / 900, (y - 800) / 570) > 1) continue;
    ctx.strokeStyle = rng() > 0.5 ? 'rgba(140,190,90,0.5)' : 'rgba(90,140,60,0.5)';
    ctx.lineWidth = 2; ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 3, y - 9); ctx.moveTo(x + 5, y); ctx.lineTo(x + 8, y - 8);
    ctx.stroke();
  }
  // ash-scorched patches near volcano
  for (const p of [{ x: 900, y: 380, r: 110 }, { x: 1300, y: 400, r: 95 }, { x: 1100, y: 560, r: 80 }]) {
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r, p.r * 0.6, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(40,36,32,0.32)'; ctx.fill();
  }
  // lava pools
  for (const L of G.lava) {
    ctx.beginPath(); ctx.arc(L.x, L.y, L.r + Math.sin(t * 2 + L.x) * 3, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5a1e'; ctx.fill();
    ctx.beginPath(); ctx.arc(L.x, L.y, L.r * 0.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd23e'; ctx.fill();
  }
  // volcano cone
  const v = G.volcano;
  ctx.beginPath(); ctx.moveTo(v.x - 190, v.y + 150); ctx.lineTo(v.x, v.y - 90); ctx.lineTo(v.x + 190, v.y + 150); ctx.closePath();
  ctx.fillStyle = '#3a3230'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(v.x - 52, v.y - 30); ctx.lineTo(v.x, v.y - 90); ctx.lineTo(v.x + 52, v.y - 30); ctx.lineTo(v.x + 26, v.y + 6); ctx.lineTo(v.x - 26, v.y + 6); ctx.closePath();
  ctx.fillStyle = '#ff6a1e'; ctx.fill();
  // smoke column
  ctx.fillStyle = 'rgba(60,55,52,0.5)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(v.x + Math.sin(t * 0.8 + i * 1.7) * 22 + i * 8, v.y - 100 - i * 34, 26 + i * 8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // shore foam
  ctx.save(); islandPath(ctx); ctx.strokeStyle = 'rgba(220,245,240,0.5)'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore();
}

export function drawNodes(ctx, G) {
  for (const n of G.nodes) {
    ctx.save(); ctx.translate(n.x, n.y);
    const sw = Math.sin(G.time * 1.2 + n.sway) * 2;
    if (n.kind === 'tree') {
      ctx.fillStyle = '#5a3a22'; ctx.fillRect(-7, -6, 14, 34);
      ctx.fillStyle = '#2c5a26';
      ctx.beginPath(); ctx.moveTo(-30 + sw, 0); ctx.lineTo(0 + sw, -64); ctx.lineTo(30 + sw, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a7a2e';
      ctx.beginPath(); ctx.moveTo(-22 + sw, -22); ctx.lineTo(0 + sw, -78); ctx.lineTo(22 + sw, -22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff7a2a';
      for (const [ex, ey] of [[-12, -30], [10, -44], [0, -18]]) { ctx.beginPath(); ctx.arc(ex + sw, ey, 4, 0, Math.PI * 2); ctx.fill(); }
    } else if (n.kind === 'rock') {
      ctx.fillStyle = '#8a8f96'; ctx.beginPath(); ctx.moveTo(-24, 12); ctx.lineTo(-16, -18); ctx.lineTo(6, -26); ctx.lineTo(24, -4); ctx.lineTo(18, 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#c8ccd2'; ctx.beginPath(); ctx.moveTo(-16, -18); ctx.lineTo(6, -26); ctx.lineTo(12, -10); ctx.lineTo(-8, -6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(8, -12, 3, 0, Math.PI * 2); ctx.fill();
    } else if (n.kind === 'bush') {
      ctx.fillStyle = '#2e6b2a';
      for (const [bx, by, br] of [[-14, 0, 14], [10, -4, 15], [0, -12, 13]]) { ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = '#ff4d6d';
      for (const [bx, by] of [[-10, -6], [12, -10], [2, 2]]) { ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fill(); }
    } else { // fish pool
      ctx.fillStyle = '#2f7f9e'; ctx.beginPath(); ctx.ellipse(0, 0, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#7fd4e8'; ctx.beginPath(); ctx.ellipse(0, -2, 26, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath(); ctx.ellipse(Math.sin(G.time * 2 + n.x) * 10, 0, 9, 4.5, 0.3, 0, Math.PI * 2); ctx.fill();
    }
    // hp pips when damaged
    if (n.hp < n.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(-18, -92, 36, 6);
      ctx.fillStyle = '#ffd23e'; ctx.fillRect(-18, -92, 36 * n.hp / n.maxHp, 6);
    }
    ctx.restore();
  }
}
