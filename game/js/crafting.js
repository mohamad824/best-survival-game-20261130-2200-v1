// Crafting: recipes that spend gathered resources to answer a danger.
import { log, addScore } from './state.js';
import { sfx } from './audio.js';

export const RECIPES = [
  { id: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, desc: 'Warmth + cooking. Burns embers to hold the cold.' },
  { id: 'torch', name: 'Torch', cost: { wood: 2, fibre: 1 }, desc: 'Portable light. Keeps wolves back, drains embers.' },
  { id: 'spear', name: 'Spear', cost: { wood: 3, stone: 2 }, desc: 'Long reach, heavy hits. Wolves fear it.' },
  { id: 'cooked', name: 'Cooked Fish', cost: { fish: 1 }, embers: 5, desc: 'Cook 1 fish near a fire. +45 hunger, +12 health.' },
  { id: 'shelter', name: 'Shelter', cost: { wood: 8, fibre: 4 }, desc: 'Rest spot: slowly heals near it at night.' },
  { id: 'bandage', name: 'Ember Bandage', cost: { fibre: 2, berry: 1 }, desc: 'Heal +25 health on the spot.' },
];

export function canCraft(G, r) {
  for (const [k, v] of Object.entries(r.cost)) if ((G.inv[k] || 0) < v) return false;
  if (r.embers && G.player.embers < r.embers) return false;
  return true;
}
export function costText(r) {
  const parts = Object.entries(r.cost).map(([k, v]) => v + ' ' + k);
  if (r.embers) parts.push(r.embers + ' embers');
  return parts.join(' + ');
}

export function craft(G, id) {
  const r = RECIPES.find(x => x.id === id);
  if (!r || !canCraft(G, r)) { log(G, 'Cannot craft ' + (r ? r.name : id) + ' — not enough resources'); return false; }
  for (const [k, v] of Object.entries(r.cost)) G.inv[k] -= v;
  if (r.embers) G.player.embers -= r.embers;
  const P = G.player;
  if (id === 'campfire') { G.fires.push({ x: P.x + 60, y: P.y + 40, fuel: 100, r: 90 }); log(G, 'Campfire built — warmth and cooking unlocked'); }
  else if (id === 'torch') { P.torchOn = true; log(G, 'Torch crafted and lit — light that bites the dark'); }
  else if (id === 'spear') { P.spear = true; log(G, 'Spear crafted — ash-wolves beware'); }
  else if (id === 'cooked') { G.inv.cooked += 1; log(G, 'Fish cooked over the embers — +1 cooked fish'); }
  else if (id === 'shelter') { G.shelter = { x: P.x + 90, y: P.y - 20 }; log(G, 'Shelter raised — rest heals you at night'); }
  else if (id === 'bandage') { P.hp = Math.min(100, P.hp + 25); log(G, 'Ember bandage applied — health +25'); }
  G.crafted++;
  addScore(G, 40, r.name + ' crafted');
  sfx.craft();
  return true;
}

// Click handling for the craft panel; panel rects are computed in hud.js and mirrored here.
export function craftClick(G, mx, my) {
  if (!G.craftOpen) return false;
  const x0 = 30, y0 = 180, w = 330, rowH = 50;
  for (let i = 0; i < RECIPES.length; i++) {
    const y = y0 + i * rowH;
    if (mx >= x0 && mx <= x0 + w && my >= y && my <= y + 44) { craft(G, RECIPES[i].id); return true; }
  }
  return false;
}
