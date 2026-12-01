[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/suoyawangluo/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/suoyawangluo/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Emberlight — catch the falling star-embers

A firefly guardian flies a moonlit garden, catching falling star-embers before
they fizzle on the meadow, dodging the void shards that drift down with them.
Chain catches into a COMBO multiplier, grab Shield, Magnet and Slow lanterns,
and survive as the waves get faster and denser. One shard costs a lantern;
three lost lanterns and the night keeps your embers.

Plain canvas + vanilla JS, no libraries, no network, no build step.

## Play

```sh
node serve.ts   # http://localhost:8080
```

- **Arrows / WASD or mouse** — fly (hold the mouse to steer toward it)
- **Space / Enter / click** — start, restart after game over
- **P or Esc** — pause · **M** — mute

Score sits at the top, lanterns (lives) top-left, wave top-right, combo under
the score, and game over shows the final score and the best.

## How it is built

- `game/index.html` — the page; `game/src/main.js` — boot + the one loop
- `game/src/world.js` — rules: embers, shards, power-ups, combo, waves, lives
- `game/src/render.js` — all drawing: night garden, glow, HUD, screens
- `game/src/input.js` — keyboard + mouse · `game/src/audio.js` — synthesized WebAudio effects, no files
- `game/src/shots.js` — deterministic screenshot staging (`?shot=start|play|frenzy|end&seed=N`)
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`

## Entry

make.fun bounty: [best-arcade-game-20261201-2000](https://make.fun/bounty/best-arcade-game-20261201-2000) · $100 · free entry · 4 blind rounds (first 2026-12-02 10:00 Beijing) · entries close 2026-12-03 04:00 Beijing · results ~2026-12-17.

Leaderboard: https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard
