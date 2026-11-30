// Enemies: ash-wolves, ember-bats, and the three-phase Ash Alpha boss.
import { log, addFloat, addScore } from './state.js';
import { sfx } from './audio.js';

function hurtPlayer(G, e, dmg) {
  const P = G.player;
  if (P.hurtCd > 0 || G.over) return;
  P.hurtCd = 0.9; P.hp -= dmg; G.streak = 0; G.chain = 1; G.shake = 8;
  addFloat(G, P.x, P.y - 40, '-' + dmg + ' HP', '#ff5a5a');
  sfx.hurt();
  log(G, (e.kind === 'boss' ? 'Ash Alpha' : e.kind === 'bat' ? 'Ember-bat' : 'Ash-wolf') + ' hits you for ' + dmg + ' — streak lost!');
  if (P.hp <= 0) { P.hp = 0; G.over = true; G.won = false; sfx.lose(); log(G, 'You fell on the ember-isle...'); }
}

function killEnemy(G, e) {
  G.kills++; G.streak++;
  G.chain = Math.min(5, 1 + Math.floor(G.streak / 3));
  addScore(G, 50, (e.kind === 'bat' ? 'Ember-bat' : 'Ash-wolf') + ' slain');
  G.player.embers = Math.min(100, G.player.embers + 6);
  addFloat(G, e.x, e.y - 34, '+6 embers', '#ff9a2a');
  log(G, (e.kind === 'bat' ? 'Ember-bat' : 'Ash-wolf') + ' slain! Streak ' + G.streak + ' — chain x' + G.chain);
  sfx.pickup();
}

export function updateEnemies(G, dt) {
  const P = G.player;
  // bats drift in at night
  if (G.night && G.rng() < dt * 0.12 && G.enemies.filter(e => e.kind === 'bat').length < 3) {
    const a = G.rng() * Math.PI * 2;
    G.enemies.push({ kind: 'bat', x: P.x + Math.cos(a) * 480, y: P.y + Math.sin(a) * 360, hp: 18, maxHp: 18, r: 13, speed: 170, atkCd: 0, flash: 0 });
  }
  for (const e of G.enemies) {
    e.flash -= dt; e.atkCd -= dt;
    const d = Math.hypot(P.x - e.x, P.y - e.y);
    const nearFire = G.fires.some(f => Math.hypot(f.x - e.x, f.y - e.y) < f.r) || P.torchOn;
    const dir = Math.atan2(P.y - e.y, P.x - e.x);
    // wolves fear fire: they circle instead of charging when a torch/fire is near
    const fear = nearFire && d < 200 ? 0.45 : 1;
    const sp = e.speed * fear * (e.kind === 'bat' ? 1 + Math.sin(G.time * 3 + e.x) * 0.3 : 1);
    e.x += Math.cos(dir) * sp * dt; e.y += Math.sin(dir) * sp * dt;
    if (d < e.r + P.r + 4 && e.atkCd <= 0) { e.atkCd = 1.1; hurtPlayer(G, e, e.kind === 'bat' ? 8 : 12); }
  }
  const dead = G.enemies.filter(e => e.hp <= 0);
  for (const e of dead) killEnemy(G, e);
  G.enemies = G.enemies.filter(e => e.hp > 0);
  updateBoss(G, dt);
}

function updateBoss(G, dt) {
  const b = G.boss; if (!b) return;
  const P = G.player;
  b.flash -= dt; b.atkCd -= dt; b.howl -= dt;
  const frac = b.hp / b.maxHp;
  const phase = frac > 0.66 ? 1 : frac > 0.33 ? 2 : 3;
  if (phase !== b.phase) {
    b.phase = phase;
    if (phase === 2) { b.speed = 150; log(G, 'ASH ALPHA — PHASE 2: it howls and calls the pack!'); for (let i = 0; i < 2; i++) G.enemies.push({ kind: 'wolf', x: b.x + (i ? 80 : -80), y: b.y + 60, hp: 40, maxHp: 40, r: 20, speed: 135, atkCd: 0, flash: 0 }); sfx.boss(); }
    if (phase === 3) { b.speed = 185; log(G, 'ASH ALPHA — FINAL PHASE: enraged, burning, unstoppable!'); sfx.boss(); }
  }
  const d = Math.hypot(P.x - b.x, P.y - b.y);
  const dir = Math.atan2(P.y - b.y, P.x - b.x);
  // phase 3 lunges
  const sp = b.phase === 3 && b.howl <= 0 ? b.speed * 1.6 : b.speed;
  b.x += Math.cos(dir) * sp * dt; b.y += Math.sin(dir) * sp * dt;
  if (b.phase === 3 && Math.random() < dt * 0.1) b.howl = 0.8;
  if (d < b.r + P.r + 6 && b.atkCd <= 0) { b.atkCd = 1.4; hurtPlayer(G, { kind: 'boss' }, b.phase === 3 ? 22 : 16); }
  if (b.hp <= 0) {
    addScore(G, 500, 'ASH ALPHA SLAIN');
    log(G, 'ASH ALPHA SLAIN! +500 pts — the night breaks');
    G.boss = null; G.enemies = G.enemies.filter(e => e.kind !== 'wolf');
    G.player.embers = 100;
    sfx.win();
  }
}

export function drawEnemies(ctx, G) {
  for (const e of G.enemies) {
    ctx.save(); ctx.translate(e.x, e.y);
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(3, e.r * 0.7, e.r, e.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    if (e.kind === 'wolf') {
      ctx.fillStyle = e.flash > 0 ? '#fff' : '#5a5a66';
      ctx.beginPath(); ctx.ellipse(0, 0, 24, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(16, -8); ctx.lineTo(26, -14); ctx.lineTo(28, -2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a3a44'; ctx.beginPath(); ctx.moveTo(14, -10); ctx.lineTo(20, -20); ctx.lineTo(24, -10); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff5a1e'; ctx.beginPath(); ctx.arc(22, -6, 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff9a2a'; ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(-34, -14); ctx.lineTo(-30, 2); ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = e.flash > 0 ? '#fff' : '#7a3aa0';
      const flap = Math.sin(G.time * 14 + e.x) * 10;
      ctx.beginPath(); ctx.moveTo(-8, 0); ctx.quadraticCurveTo(-26, -14 - flap, -34, 2); ctx.quadraticCurveTo(-18, 6, -8, 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(8, 0); ctx.quadraticCurveTo(26, -14 - flap, 34, 2); ctx.quadraticCurveTo(18, 6, 8, 4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(-3, -2, 2, 0, Math.PI * 2); ctx.arc(3, -2, 2, 0, Math.PI * 2); ctx.fill();
    }
    if (e.hp < e.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-20, -e.r - 14, 40, 5);
      ctx.fillStyle = '#ff5a5a'; ctx.fillRect(-20, -e.r - 14, 40 * e.hp / e.maxHp, 5);
    }
    ctx.restore();
  }
  const b = G.boss;
  if (b) {
    ctx.save(); ctx.translate(b.x, b.y);
    const glow = b.phase === 3 ? 'rgba(255,60,20,0.5)' : 'rgba(255,140,40,0.3)';
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, b.r + 26 + Math.sin(G.time * 6) * 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(4, b.r * 0.75, b.r, b.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.flash > 0 ? '#fff' : (b.phase === 3 ? '#3a1a12' : '#4a2a20');
    ctx.beginPath(); ctx.ellipse(0, 0, 52, 30, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(38, -6, 26, 18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.phase === 3 ? '#ff2a00' : '#ff9a2a';
    ctx.beginPath(); ctx.moveTo(52, -20); ctx.lineTo(62, -34); ctx.lineTo(64, -16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(40, -22); ctx.lineTo(46, -38); ctx.lineTo(54, -20); ctx.closePath(); ctx.fill();
    // burning mane
    ctx.fillStyle = b.phase === 3 ? '#ff2a00' : '#ff6a1e';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 16 - 6, -26 - Math.abs(i) * -4 + Math.sin(G.time * 8 + i) * 3, 9, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.arc(48, -10, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(58, 2); ctx.lineTo(72, 6); ctx.lineTo(58, 10); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2a2a30'; ctx.lineWidth = 5;
    for (const lx of [-30, -8, 14, 34]) { ctx.beginPath(); ctx.moveTo(lx, 20); ctx.lineTo(lx + 4, 40); ctx.stroke(); }
    ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd23e';
    ctx.fillText('ASH ALPHA  ·  PHASE ' + b.phase + ' / 3', 0, -b.r - 26);
    ctx.restore();
  }
}
