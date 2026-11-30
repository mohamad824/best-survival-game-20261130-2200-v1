// Player: movement, attack, torch, eating, cold/hunger drain, drawing.
import { log, addFloat, addScore } from './state.js';
import { sfx } from './audio.js';

export function updatePlayer(G, dt, keys, mouse) {
  const P = G.player;
  if (G.over) return;
  let mx = (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) - (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0);
  let my = (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) - (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0);
  const len = Math.hypot(mx, my) || 1;
  P.x += (mx / len) * P.speed * dt * (mx || my ? 1 : 0);
  P.y += (my / len) * P.speed * dt * (mx || my ? 1 : 0);
  P.x = Math.max(160, Math.min(2040, P.x));
  P.y = Math.max(200, Math.min(1360, P.y));
  if (mx || my) P.face = Math.atan2(my, mx);
  P.swingCd -= dt; P.hurtCd -= dt;
  if (P.swing > 0) P.swing -= dt * 6;
  // aim at mouse
  if (mouse.x !== undefined) {
    const wx = G.cam.x + mouse.x, wy = G.cam.y + mouse.y;
    P.aim = Math.atan2(wy - P.y, wx - P.x);
  }
  // hunger drain
  P.hunger -= dt * 0.55;
  if (P.hunger <= 0) { P.hunger = 0; P.hp -= dt * 3; if (Math.random() < dt * 0.2) log(G, 'Starving! Eat berries or cooked fish'); }
  // cold at night unless near fire
  if (G.night) {
    const near = G.fires.some(f => Math.hypot(f.x - P.x, f.y - P.y) < f.r + 60) || P.torchOn;
    if (!near) { P.hp -= dt * 4.5; if (Math.random() < dt * 0.3) log(G, 'Freezing! Get to a campfire or light a torch'); }
    else if (P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + dt * 1.2);
  }
  // embers burn: torch + fires
  if (P.torchOn) { P.embers -= dt * 1.1; if (P.embers <= 0) { P.embers = 0; P.torchOn = false; log(G, 'Torch sputters out — out of embers!'); } }
  for (const f of G.fires) { f.fuel -= dt * (G.weather === 'rain' ? 1.6 : 0.8); }
  G.fires = G.fires.filter(f => f.fuel > 0);
  if (P.hp <= 0) { P.hp = 0; G.over = true; G.won = false; sfx.lose(); log(G, 'You fell on the ember-isle...'); }
}

export function attack(G) {
  const P = G.player;
  if (G.over || P.swingCd > 0) return;
  P.swingCd = 0.38; P.swing = 1;
  const a = P.aim ?? P.face;
  const range = P.spear ? 95 : 70, dmg = P.spear ? 34 : 18;
  let hitAny = false;
  const tryHit = (e) => {
    const d = Math.hypot(e.x - P.x, e.y - P.y);
    if (d < range + e.r) {
      const ang = Math.atan2(e.y - P.y, e.x - P.x);
      let diff = Math.abs(((ang - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (diff < 1.1) { e.hp -= dmg; e.flash = 0.15; hitAny = true; addFloat(G, e.x, e.y - 30, '-' + dmg, '#ffd23e'); }
    }
  };
  G.enemies.forEach(tryHit);
  if (G.boss) tryHit(G.boss);
  if (hitAny) { sfx.hit(); G.shake = 5; } else sfx.chop();
}

export function useSelected(G) {
  const P = G.player;
  const slots = ['wood', 'stone', 'fibre', 'berry', 'fish', 'cooked'];
  const key = slots[G.sel];
  if (key === 'berry' && G.inv.berry > 0) { G.inv.berry--; P.hunger = Math.min(100, P.hunger + 22); P.hp = Math.min(100, P.hp + 4); addFloat(G, P.x, P.y - 34, '+22 hunger', '#7ee787'); sfx.eat(); log(G, 'Ate berries — hunger +22'); }
  else if (key === 'cooked' && G.inv.cooked > 0) { G.inv.cooked--; P.hunger = Math.min(100, P.hunger + 45); P.hp = Math.min(100, P.hp + 12); addFloat(G, P.x, P.y - 34, '+45 hunger', '#7ee787'); sfx.eat(); log(G, 'Ate cooked fish — hunger +45, health +12'); }
  else if (key === 'fish' && G.inv.fish > 0) { P.hunger = Math.min(100, P.hunger + 8); G.inv.fish--; sfx.eat(); log(G, 'Ate raw fish — hunger +8 (cook it for more!)'); }
  else log(G, 'Nothing usable in that slot — gather first');
}

export function drawPlayer(ctx, G) {
  const P = G.player;
  ctx.save(); ctx.translate(P.x, P.y);
  if (P.hurtCd > 0 && Math.floor(G.time * 12) % 2 === 0) ctx.globalAlpha = 0.5;
  // shadow (light comes from top-left: shadow falls bottom-right)
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(6, 16, 20, 8, 0, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.fillStyle = '#4a3220';
  const wob = Math.sin(G.time * 10) * 4;
  ctx.fillRect(-9, 4 + wob, 7, 14); ctx.fillRect(3, 4 - wob, 7, 14);
  // body: ember-orange tunic
  ctx.fillStyle = '#e86a1e'; ctx.beginPath(); ctx.roundRect(-13, -14, 26, 24, 7); ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.fillRect(-13, -2, 26, 4);
  // head + hair
  ctx.fillStyle = '#f2c89a'; ctx.beginPath(); ctx.arc(0, -22, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2018'; ctx.beginPath(); ctx.arc(0, -25, 11, Math.PI, Math.PI * 2); ctx.fill();
  // spear / torch in hand
  const a = P.aim ?? P.face;
  ctx.save(); ctx.rotate(a);
  if (P.spear) {
    ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(44, 0); ctx.stroke();
    ctx.fillStyle = '#dfe6ee'; ctx.beginPath(); ctx.moveTo(44, -5); ctx.lineTo(58, 0); ctx.lineTo(44, 5); ctx.closePath(); ctx.fill();
  }
  if (P.torchOn) {
    ctx.strokeStyle = '#6a4a22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-4, 12); ctx.lineTo(-14, 26); ctx.stroke();
    ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.arc(-16, 28, 7 + Math.sin(G.time * 9) * 2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(-16, 28, 3.5, 0, Math.PI * 2); ctx.fill();
  }
  // swing arc
  if (P.swing > 0) {
    ctx.strokeStyle = 'rgba(255,210,62,' + (0.7 * P.swing) + ')'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 62, -0.9, 0.9); ctx.stroke();
  }
  ctx.restore();
  ctx.restore();
  // gather progress ring
  if (P.gatherTarget) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(P.x, P.y - 44, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(P.x, P.y - 44, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * P.gatherT); ctx.stroke();
  }
}

export function drawFires(ctx, G) {
  for (const f of G.fires) {
    ctx.save(); ctx.translate(f.x, f.y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(4, 10, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6a6f75';
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * 22, Math.sin(a) * 12, 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(14, -6); ctx.moveTo(14, 8); ctx.lineTo(-14, -6); ctx.stroke();
    const fl = 16 + Math.sin(G.time * 11 + f.x) * 4;
    ctx.fillStyle = '#ff6a1e'; ctx.beginPath(); ctx.moveTo(-11, 4); ctx.quadraticCurveTo(0, -fl - 14, 11, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.moveTo(-6, 4); ctx.quadraticCurveTo(0, -fl * 0.55, 6, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('FUEL ' + Math.ceil(f.fuel), 0, -26);
    ctx.restore();
  }
}
