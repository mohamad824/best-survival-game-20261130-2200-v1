// Gathering: hold E near a node to harvest its resource.
import { log, addFloat, addScore } from './state.js';
import { sfx } from './audio.js';

const LABELS = { wood: 'Wood', stone: 'Stone', fibre: 'Fibre', berry: 'Berries', fish: 'Fish', cooked: 'Cooked Fish' };
export function labelOf(k) { return LABELS[k] || k; }

export function nearestNode(G, range) {
  const P = G.player;
  let best = null, bd = range;
  for (const n of G.nodes) {
    const d = Math.hypot(n.x - P.x, n.y - P.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

export function updateGather(G, dt, eHeld) {
  const P = G.player;
  if (G.over) return;
  const n = nearestNode(G, 64);
  if (eHeld && n) {
    P.gatherTarget = n;
    P.gatherT += dt * 1.4;
    if (Math.random() < dt * 6) sfx.chop();
    if (P.gatherT >= 1) {
      P.gatherT = 0; P.gatherTarget = null;
      n.hp -= 1;
      G.inv[n.yield] += n.n;
      G.gathered += n.n;
      addScore(G, 10, LABELS[n.yield] + ' gathered +' + n.n);
      addFloat(G, n.x, n.y - 50, '+' + n.n + ' ' + LABELS[n.yield], '#a8e063');
      sfx.pickup();
      if (n.hp <= 0) {
        G.nodes = G.nodes.filter(x => x !== n);
        log(G, 'Node exhausted — the isle gives, the isle takes');
      }
    }
  } else { P.gatherT = 0; P.gatherTarget = null; }
}

export function drawGatherPrompt(ctx, G) {
  const n = nearestNode(G, 64);
  if (!n || G.over) return;
  const P = G.player;
  ctx.save();
  ctx.font = 'bold 14px sans-serif'; ctx.textAlign = 'center';
  const txt = 'Hold E — gather ' + labelOf(n.yield);
  const w = ctx.measureText(txt).width + 18;
  ctx.fillStyle = 'rgba(10,16,24,0.8)';
  ctx.beginPath(); ctx.roundRect(P.x - w / 2, P.y - 78, w, 26, 8); ctx.fill();
  ctx.fillStyle = '#ffd23e'; ctx.fillText(txt, P.x, P.y - 60);
  ctx.restore();
}
