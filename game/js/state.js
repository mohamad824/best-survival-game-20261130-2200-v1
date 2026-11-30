// Central game state + deterministic scene presets for screenshots.
import { makeRng } from './rng.js';

export const WORLD_W = 2200, WORLD_H = 1500;
export const DAY_LEN = 90, NIGHT_LEN = 60; // seconds per phase

export function freshState(scene) {
  const G = {
    scene: scene || 'day',
    rng: makeRng(20261130),
    time: 0, day: 1, night: false, clock: 0.25, // clock 0..1 across day+night
    paused: false, over: false, won: false, muted: false,
    cam: { x: 0, y: 0 }, shake: 0,
    player: {
      x: 1100, y: 800, vx: 0, vy: 0, r: 18, hp: 100, maxHp: 100,
      hunger: 82, maxHunger: 100, embers: 64, maxEmbers: 100,
      face: 0, swing: 0, swingCd: 0, hurtCd: 0, torchOn: false,
      gatherT: 0, gatherTarget: null, speed: 205, spear: false,
    },
    inv: { wood: 0, stone: 0, fibre: 0, berry: 0, fish: 0, cooked: 0 },
    sel: 0, // selected inventory slot 0..5
    nodes: [], fires: [], enemies: [], boss: null, floats: [], parts: [],
    score: 0, streak: 0, chain: 1, kills: 0, gathered: 0, crafted: 0,
    log: [], weather: 'ash', wind: 0.4, rainT: 0,
    craftOpen: false, helpOpen: false, msg: '', msgT: 0,
    bossWarned: false, nightCount: 0,
  };
  return G;
}

export function log(G, text) {
  G.log.unshift(text);
  if (G.log.length > 7) G.log.pop();
}
export function addScore(G, n, why) {
  G.score += n * G.chain;
  if (why) log(G, why + ' +' + (n * G.chain) + ' pts');
}
export function addFloat(G, x, y, text, color) {
  G.floats.push({ x, y, text, color: color || '#ffd97a', t: 0 });
}

// Deterministic mid-game setups used by ?scene= for reproducible screenshots.
export function setupScene(G) {
  const s = G.scene;
  const P = G.player;
  if (s === 'night') { // COVER: night-3 climax, boss final phase, low HP
    G.day = 3; G.night = true; G.clock = 0.82; G.time = 0;
    P.x = 1100; P.y = 880; P.hp = 34; P.hunger = 41; P.embers = 22; P.torchOn = true;
    G.inv = { wood: 9, stone: 6, fibre: 5, berry: 2, fish: 3, cooked: 2 };
    G.score = 2840; G.streak = 9; G.chain = 4; G.kills = 17; G.gathered = 41; G.crafted = 6;
    G.fires = [
      { x: 1010, y: 830, fuel: 80, r: 90 }, { x: 1190, y: 830, fuel: 70, r: 90 },
      { x: 1100, y: 1010, fuel: 60, r: 90 },
    ];
    G.boss = { name: 'ASH ALPHA', x: 1100, y: 720, hp: 96, maxHp: 620, phase: 3, r: 46, speed: 150, atkCd: 1.2, flash: 0, howl: 0 };
    G.enemies = [
      { kind: 'wolf', x: 920, y: 700, hp: 40, maxHp: 40, r: 20, speed: 130, atkCd: 0, flash: 0 },
      { kind: 'wolf', x: 1300, y: 700, hp: 40, maxHp: 40, r: 20, speed: 130, atkCd: 0, flash: 0 },
      { kind: 'bat', x: 760, y: 660, hp: 18, maxHp: 18, r: 13, speed: 170, atkCd: 0, flash: 0 },
    ];
    G.weather = 'ash'; G.nightCount = 3;
    G.log = ['Night 3: the ASH ALPHA hunts in its final phase!', 'Torch lit — embers burn to hold the dark back', 'Ash-wolf slain! Streak x4', 'Campfire ring raised — warmth holds the cold', 'Cooked fish eaten — hunger restored'];
  } else if (s === 'craft') {
    G.day = 1; G.night = false; G.clock = 0.45;
    P.x = 1100; P.y = 830; P.hp = 88; P.hunger = 70; P.embers = 48; P.torchOn = true; P.spear = true;
    G.inv = { wood: 14, stone: 9, fibre: 8, berry: 4, fish: 5, cooked: 1 };
    G.score = 640; G.streak = 4; G.chain = 2; G.kills = 3; G.gathered = 22; G.crafted = 3;
    G.fires = [{ x: 1010, y: 760, fuel: 90, r: 90 }];
    G.craftOpen = true;
    G.log = ['Campfire built — warmth and cooking unlocked', 'Torch crafted — light that bites the dark', 'Spear crafted — ash-wolves beware', 'Berries gathered +3', 'Fish caught +1'];
  } else if (s === 'dawn') { // victory morning after night 3
    G.day = 4; G.night = false; G.clock = 0.06; G.won = true; G.over = true;
    P.x = 1100; P.y = 850; P.hp = 61; P.hunger = 55; P.embers = 30; P.torchOn = false;
    G.inv = { wood: 11, stone: 7, fibre: 6, berry: 3, fish: 2, cooked: 4 };
    G.score = 4120; G.streak = 12; G.chain = 5; G.kills = 24; G.gathered = 58; G.crafted = 9;
    G.fires = [{ x: 1010, y: 800, fuel: 40, r: 90 }, { x: 1190, y: 800, fuel: 35, r: 90 }];
    G.log = ['DAWN OF DAY 4 — YOU SURVIVED ALL 3 NIGHTS!', 'Ash Alpha slain — the ember-isle is yours', 'Final score 4,120 — streak x5', 'Campfire kept burning till sunrise', 'The isle exhales. You live.'];
  } else { // day: gathering
    G.day = 1; G.night = false; G.clock = 0.3;
    P.x = 1060; P.y = 820; P.hp = 96; P.hunger = 78; P.embers = 56; P.spear = true;
    G.inv = { wood: 6, stone: 4, fibre: 3, berry: 2, fish: 1, cooked: 0 };
    G.score = 320; G.streak = 2; G.chain = 1; G.kills = 1; G.gathered = 13; G.crafted = 1;
    G.fires = [{ x: 1240, y: 900, fuel: 60, r: 90 }];
    G.log = ['Wood chopped +2 — the axe sings', 'Stone mined +1', 'Berries gathered +2', 'Fish caught +1', 'Day 1: gather before dark — fire is life'];
  }
}
