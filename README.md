# Ember Isle — Survive 3 Nights

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/mohamad824/best-survival-game-20261130-2200-v1/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/mohamad824/best-survival-game-20261130-2200-v1/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A castaway survival game on a living ember-isle. **Fire is the single resource that is at once warmth, cooking, light, and the only thing that keeps the night beasts back** — every torch you light burns the same ember-stock you need to cook and to survive the night. Spend fire to save health.

## How to play

Serve the `game/` folder with any static server, then open `index.html`:

```sh
cd game
python3 -m http.server 8000
# open http://localhost:8000/index.html
```

- **Day:** gather wood, stone, fibre, berries and fish. Craft a campfire, torch, spear, shelter and cooked food.
- **Night:** visibility drops, cold drains health unless you stand near fire, and ash-wolves hunt you.
- **Night 3:** the **Ash Alpha** rises — a named three-phase boss (pack-call, then enraged final phase).
- **Win:** survive 3 nights and see the dawn of Day 4. **Lose:** your health reaches 0.

## Controls

WASD / arrows — move · Mouse aim + click — attack · E — gather · 1–6 — inventory slots · Q — use item · T — torch · C — craft menu · P — pause · M — mute · R — restart after game over.

## Screenshots

The game accepts a `?scene=` parameter (`day`, `night`, `craft`, `dawn`) that sets up a deterministic mid-game state with a fixed seed, so every screenshot is a reproducible real render of the game itself.

## Tech

Plain Canvas 2D, no engine, no network requests, no audio files — all sounds are tiny synthesized WebAudio oscillators. The source is split into single-job modules under `game/js/`: state, world, day-night, player, gathering, crafting, enemies, HUD, audio.
