// HUD: bars, clock, score, roster, recipes, inventory, event log, banners.
import { RECIPES, canCraft, costText } from './crafting.js';
import { labelOf } from './gathering.js';

const SLOTS = ['wood', 'stone', 'fibre', 'berry', 'fish', 'cooked'];
const PANEL = 'rgba(12,18,26,0.78)';
const EDGE = '#ff9a2a';

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x + 2, y + 2, Math.max(4, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4, 4); ctx.fill();
  ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff';
  ctx.fillText(label, x + 6, y + h / 2 + 4);
  ctx.textAlign = 'right'; ctx.fillText(text, x + w - 6, y + h / 2 + 4);
}

export function drawHud(ctx, G) {
  const P = G.player;
  ctx.save();
  // top-left: vitals
  ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(12, 10, 300, 128, 10); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.5; ctx.stroke();
  bar(ctx, 22, 20, 280, 20, P.hp / P.maxHp, P.hp < 30 ? '#ff3b30' : '#e5484d', 'HEALTH', Math.ceil(P.hp) + '');
  bar(ctx, 22, 46, 280, 20, P.hunger / P.maxHunger, '#f5a623', 'HUNGER', Math.ceil(P.hunger) + '');
  bar(ctx, 22, 72, 280, 20, P.embers / P.maxEmbers, '#ff7a1a', 'EMBERS', Math.ceil(P.embers) + '  (fire fuel)');
  ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23e';
  ctx.fillText('WIN: survive 3 nights — see dawn of Day 4', 22, 108);
  ctx.fillStyle = '#ff8a8a'; ctx.fillText('LOSE: health reaches 0', 22, 124);
  // top-centre: day + clock + boss bar
  ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(470, 10, 340, 64, 10); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText((G.night ? 'NIGHT ' : 'DAY ') + G.day + (G.night ? '  ·  ' + ['ASH-WOLVES HUNT', 'THE PACK GROWS', 'ASH ALPHA RISES'][G.day - 1] : '  ·  gather & craft'), 640, 36);
  ctx.font = '12px sans-serif'; ctx.fillStyle = '#ffd23e';
  const mins = Math.floor(G.clock * 24 * 60);
  ctx.fillText((G.night ? 'Night' : 'Day') + ' clock ' + String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0') + '  ·  Weather: ' + G.weather.toUpperCase(), 640, 56);
  if (G.boss) {
    ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(440, 82, 400, 34, 8); ctx.fill();
    ctx.strokeStyle = '#ff2a00'; ctx.stroke();
    bar(ctx, 450, 90, 380, 18, G.boss.hp / G.boss.maxHp, '#ff2a00', 'ASH ALPHA', Math.ceil(G.boss.hp) + ' / ' + G.boss.maxHp + '  ·  PHASE ' + G.boss.phase + '/3');
  }
  // top-right: score + streak
  ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(968, 10, 300, 108, 10); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.stroke();
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 30px sans-serif';
  ctx.fillText('SCORE ' + G.score.toLocaleString('en-US'), 1258, 44);
  ctx.fillStyle = '#ff9a2a'; ctx.font = 'bold 20px sans-serif';
  ctx.fillText('STREAK x' + G.chain + '  (' + G.streak + ' kills in a row)', 1258, 72);
  ctx.fillStyle = '#cfe8d8'; ctx.font = '12px sans-serif';
  ctx.fillText('Kills ' + G.kills + '  ·  Gathered ' + G.gathered + '  ·  Crafted ' + G.crafted, 1258, 94);
  ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText(G.craftOpen ? 'CRAFT MENU OPEN — click a recipe' : 'Press C to craft  ·  E gather  ·  Click attack', 1258, 110);
  // right: INCOMING roster
  ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(1000, 132, 268, 168, 10); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 14px sans-serif';
  ctx.fillText('INCOMING — WHAT BEATS THEM', 1014, 154);
  ctx.font = '13px sans-serif'; ctx.fillStyle = '#fff';
  const rows = [
    ['Ash-wolf', 'Spear + torchlight'],
    ['Ember-bat', 'Swing fast, stay lit'],
    ['Cold (night)', 'Campfire ring / torch'],
    ['Hunger', 'Berries, cooked fish'],
    ['ASH ALPHA', 'Spear, fire, phase 3: dodge'],
  ];
  rows.forEach((r, i) => {
    ctx.fillStyle = i === 4 ? '#ff8a6a' : '#ffd23e'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText(r[0], 1014, 178 + i * 24);
    ctx.fillStyle = '#dfe8ee'; ctx.font = '12px sans-serif';
    ctx.fillText(r[1], 1114, 178 + i * 24);
  });
  // inventory grid (bottom centre)
  const iw = 62, gap = 6, ix0 = 640 - (SLOTS.length * (iw + gap) - gap) / 2, iy = 648;
  ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(ix0 - 10, iy - 26, SLOTS.length * (iw + gap) - gap + 20, 96, 10); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 12px sans-serif';
  ctx.fillText('INVENTORY — keys 1-6 select, Q use', 640, iy - 10);
  SLOTS.forEach((k, i) => {
    const x = ix0 + i * (iw + gap);
    ctx.fillStyle = G.sel === i ? 'rgba(255,154,42,0.4)' : 'rgba(255,255,255,0.08)';
    ctx.beginPath(); ctx.roundRect(x, iy, iw, 56, 8); ctx.fill();
    ctx.strokeStyle = G.sel === i ? '#ffd23e' : 'rgba(255,255,255,0.25)'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText(G.inv[k] + '', x + iw / 2, iy + 26);
    ctx.fillStyle = '#cfe8d8'; ctx.font = '11px sans-serif';
    ctx.fillText(labelOf(k), x + iw / 2, iy + 44);
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 10px sans-serif';
    ctx.fillText('[' + (i + 1) + ']', x + iw / 2, iy + 12);
  });
  // event log (bottom left)
  ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(12, 490, 330, 152, 10); ctx.fill();
  ctx.strokeStyle = EDGE; ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 13px sans-serif';
  ctx.fillText('EVENT LOG', 24, 512);
  ctx.font = '12.5px sans-serif';
  G.log.slice(0, 6).forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#fff' : 'rgba(223,232,238,0.75)';
    ctx.fillText('• ' + line, 24, 534 + i * 20, 306);
  });
  // craft panel
  if (G.craftOpen) {
    ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(30, 148, 330, 338, 10); ctx.fill();
    ctx.strokeStyle = EDGE; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('CRAFT — spend resources, buy safety', 44, 172);
    RECIPES.forEach((r, i) => {
      const y = 180 + i * 50, ok = canCraft(G, r);
      ctx.fillStyle = ok ? 'rgba(255,154,42,0.18)' : 'rgba(255,255,255,0.05)';
      ctx.beginPath(); ctx.roundRect(40, y, 310, 44, 8); ctx.fill();
      ctx.strokeStyle = ok ? '#ffd23e' : 'rgba(255,255,255,0.2)'; ctx.stroke();
      ctx.fillStyle = ok ? '#fff' : '#9aa8b0'; ctx.font = 'bold 14px sans-serif';
      ctx.fillText(r.name + '  —  ' + costText(r), 50, y + 18);
      ctx.fillStyle = '#cfe8d8'; ctx.font = '12px sans-serif';
      ctx.fillText(r.desc, 50, y + 34, 290);
      ctx.fillStyle = ok ? '#7ee787' : '#ff8a8a'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText(ok ? 'READY' : 'NEED MORE', 340, y + 18); ctx.textAlign = 'left';
    });
  }
  // floating texts
  ctx.textAlign = 'center';
  for (const f of G.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t);
    ctx.font = 'bold 15px sans-serif'; ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x - G.cam.x, f.y - G.cam.y - f.t * 30);
  }
  ctx.globalAlpha = 1;
  // message toast
  if (G.msgT > 0) {
    ctx.globalAlpha = Math.min(1, G.msgT);
    ctx.fillStyle = PANEL; ctx.beginPath(); ctx.roundRect(440, 640, 400, 34, 8); ctx.fill();
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(G.msg, 640, 662);
    ctx.globalAlpha = 1;
  }
  // win / lose overlays
  if (G.over) {
    ctx.fillStyle = G.won ? 'rgba(20,60,30,0.72)' : 'rgba(40,8,8,0.78)';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center';
    ctx.fillStyle = G.won ? '#ffd23e' : '#ff6a6a'; ctx.font = 'bold 64px sans-serif';
    ctx.fillText(G.won ? 'YOU SURVIVED!' : 'THE ISLE CLAIMS YOU', 640, 300);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px sans-serif';
    ctx.fillText(G.won ? 'Dawn of Day 4 — all 3 nights survived. The ember-isle is yours.' : 'Health reached 0. The ash-wolves feast tonight.', 640, 350);
    ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 28px sans-serif';
    ctx.fillText('FINAL SCORE ' + G.score.toLocaleString('en-US') + '   ·   Kills ' + G.kills + '   ·   Gathered ' + G.gathered + '   ·   Crafted ' + G.crafted, 640, 400);
    ctx.fillStyle = '#cfe8d8'; ctx.font = '16px sans-serif';
    ctx.fillText('Press R to play again', 640, 440);
  }
  // pause
  if (G.paused && !G.over) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 1280, 720);
    ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e'; ctx.font = 'bold 48px sans-serif';
    ctx.fillText('PAUSED', 640, 340);
    ctx.fillStyle = '#fff'; ctx.font = '18px sans-serif';
    ctx.fillText('WASD move · Mouse aim + click attack · E gather · 1-6 inventory · Q use · C craft · P resume · M mute', 640, 380);
  }
  ctx.restore();
}
