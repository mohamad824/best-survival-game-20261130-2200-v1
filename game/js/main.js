// Main loop: input, update, render. Renders immediately, no click needed.
import { freshState, setupScene, log } from './state.js';
import { genWorld, drawWorld, drawNodes } from './world.js';
import { updateClock, drawWeather, drawLighting } from './daynight.js';
import { updatePlayer, attack, useSelected, drawPlayer, drawFires } from './player.js';
import { updateGather, drawGatherPrompt } from './gathering.js';
import { craftClick } from './crafting.js';
import { updateEnemies, drawEnemies } from './enemies.js';
import { drawHud } from './hud.js';
import { sfx, setMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const scene = params.get('scene') || 'day';
const G = freshState(scene);
genWorld(G);
setupScene(G);
if (scene === 'day' || scene === 'craft') log(G, 'WASD move · E gather · Click attack · C craft · P pause');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const keys = {};
let mouse = { x: 640, y: 360 };
let last = performance.now();

addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyC') { G.craftOpen = !G.craftOpen; sfx.craft(); }
  if (e.code === 'KeyP') G.paused = !G.paused;
  if (e.code === 'KeyM') { G.muted = !G.muted; setMuted(G.muted); }
  if (e.code === 'KeyQ') useSelected(G);
  if (e.code === 'KeyR' && G.over) location.reload();
  if (e.code === 'Digit1') G.sel = 0; if (e.code === 'Digit2') G.sel = 1;
  if (e.code === 'Digit3') G.sel = 2; if (e.code === 'Digit4') G.sel = 3;
  if (e.code === 'Digit5') G.sel = 4; if (e.code === 'Digit6') G.sel = 5;
  if (e.code === 'KeyT') { // toggle torch (costs nothing to switch, burns embers while on)
    if (G.player.embers > 0) { G.player.torchOn = !G.player.torchOn; sfx.fire(); log(G, G.player.torchOn ? 'Torch lit — embers burn to hold the dark back' : 'Torch doused — embers saved'); }
    else log(G, 'No embers left — gather wood and craft fire first');
  }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('mousemove', (e) => { const r = canvas.getBoundingClientRect(); mouse = { x: (e.clientX - r.left) * 1280 / r.width, y: (e.clientY - r.top) * 720 / r.height }; });
canvas.addEventListener('mousedown', (e) => {
  const r = canvas.getBoundingClientRect();
  const mx = (e.clientX - r.left) * 1280 / r.width, my = (e.clientY - r.top) * 720 / r.height;
  if (G.craftOpen && craftClick(G, mx, my)) return;
  // inventory click
  const iw = 62, gap = 6, ix0 = 640 - (6 * (iw + gap) - gap) / 2;
  if (my >= 648 && my <= 704 && mx >= ix0 - 10 && mx <= ix0 + 6 * (iw + gap)) {
    G.sel = Math.max(0, Math.min(5, Math.floor((mx - ix0) / (iw + gap))));
    return;
  }
  attack(G);
});

function update(dt) {
  if (G.paused || G.over && G.won) { /* frozen world, HUD still draws */ }
  if (!G.paused && !G.over) {
    G.time += dt;
    updateClock(G, dt);
    updatePlayer(G, dt, keys, mouse);
    updateGather(G, dt, !!keys['KeyE']);
    updateEnemies(G, dt);
    for (const f of G.floats) f.t += dt * 0.9;
    G.floats = G.floats.filter(f => f.t < 1);
    if (G.msgT > 0) G.msgT -= dt;
    if (G.shake > 0) G.shake -= dt * 20;
  } else if (G.over && !G.won) { G.time += dt * 0.2; }
  // camera follows player
  const P = G.player;
  const sx = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  const sy = G.shake > 0 ? (Math.random() - 0.5) * G.shake : 0;
  G.cam.x = Math.max(0, Math.min(2200 - 1280, P.x - 640)) + sx;
  G.cam.y = Math.max(0, Math.min(1500 - 720, P.y - 360)) + sy;
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, 1280, 720);
  ctx.save();
  ctx.translate(-G.cam.x, -G.cam.y);
  drawWorld(ctx, G);
  drawNodes(ctx, G);
  drawFires(ctx, G);
  if (G.shelter) {
    ctx.fillStyle = '#7a5a34';
    ctx.beginPath(); ctx.moveTo(G.shelter.x - 40, G.shelter.y + 20); ctx.lineTo(G.shelter.x, G.shelter.y - 34); ctx.lineTo(G.shelter.x + 40, G.shelter.y + 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#4a6b35'; ctx.fillRect(G.shelter.x - 40, G.shelter.y + 14, 80, 8);
  }
  drawEnemies(ctx, G);
  drawPlayer(ctx, G);
  drawGatherPrompt(ctx, G);
  drawWeather(ctx, G);
  drawLighting(ctx, G);
  ctx.restore();
  drawHud(ctx, G);
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}
render(); // first frame immediately, before any input
requestAnimationFrame(frame);
