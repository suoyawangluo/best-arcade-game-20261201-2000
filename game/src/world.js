// The game's rules and state, with no drawing and no browser in it: the firefly guardian,
// the pools of falling embers, shards and power-ups, spawning, collisions, score, combo,
// lives and waves. step() advances one fixed step and returns what happened as bit flags,
// so the caller can react without the world knowing about screens or sound. Nothing here
// allocates after createWorld returns.
import { COMBO, EMBER, FIELD, LIVES, PLAYER, POOL_SIZE, POWERUP, SHARD, WAVE } from './config.js';

export const KIND_EMBER = 0;
export const KIND_SHARD = 1;
export const KIND_SHIELD = 2;
export const KIND_MAGNET = 3;
export const KIND_SLOW = 4;

export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_MISS = 8;
export const EVENT_POWER = 16;
export const EVENT_WAVE = 32;

function circleHit(ax, ay, ar, bx, by, br) {
  const dx = ax - bx;
  const dy = ay - by;
  const r = ar + br;
  return dx * dx + dy * dy < r * r;
}

export function createWorld(random) {
  const player = {
    x: FIELD.width / 2, y: FIELD.height * 0.62, vx: 0, vy: 0,
    radius: PLAYER.radius, invulnerable: 0, shield: false, magnet: 0, slow: 0,
  };
  const items = [];
  for (let index = 0; index < POOL_SIZE; index += 1) {
    items.push({ active: false, kind: KIND_EMBER, x: 0, y: 0, vx: 0, vy: 0, radius: 0, phase: 0, sway: 0, baseX: 0 });
  }
  const particles = [];
  for (let index = 0; index < 160; index += 1) {
    particles.push({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, maxLife: 1, size: 2, color: '#ffffff' });
  }
  // Ambient fireflies drift behind the play; seeded, so a screenshot scene is repeatable.
  const motes = [];
  for (let index = 0; index < 26; index += 1) {
    motes.push({
      x: random() * FIELD.width, y: random() * FIELD.height,
      phase: random() * Math.PI * 2, speed: 0.4 + random() * 0.9, size: 1.5 + random() * 2.5,
    });
  }
  const state = {
    player, items, particles, motes,
    score: 0, lives: LIVES, wave: 1, combo: 0, comboCount: 0,
    elapsed: 0, emberTimer: EMBER.interval, shardTimer: SHARD.interval, powerTimer: POWERUP.interval,
    shake: 0, flash: 0, timeScale: 1,
  };

  function reset() {
    player.x = FIELD.width / 2;
    player.y = FIELD.height * 0.62;
    player.vx = 0;
    player.vy = 0;
    player.invulnerable = 0;
    player.shield = false;
    player.magnet = 0;
    player.slow = 0;
    for (const item of items) item.active = false;
    for (const particle of particles) particle.active = false;
    state.score = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.combo = 0;
    state.comboCount = 0;
    state.elapsed = 0;
    state.emberTimer = 0.4;
    state.shardTimer = 2.2;
    state.powerTimer = POWERUP.interval;
    state.shake = 0;
    state.flash = 0;
    state.timeScale = 1;
  }

  function freeItem() {
    for (let index = 0; index < items.length; index += 1) if (!items[index].active) return items[index];
    return null;
  }

  function burst(x, y, color, count, speed) {
    let made = 0;
    for (let index = 0; index < particles.length && made < count; index += 1) {
      const p = particles[index];
      if (p.active) continue;
      p.active = true;
      p.x = x;
      p.y = y;
      const angle = random() * Math.PI * 2;
      const v = speed * (0.35 + random() * 0.65);
      p.vx = Math.cos(angle) * v;
      p.vy = Math.sin(angle) * v - 40;
      p.maxLife = 0.45 + random() * 0.4;
      p.life = p.maxLife;
      p.size = 2 + random() * 3.5;
      p.color = color;
      made += 1;
    }
  }

  function spawnEmber() {
    const item = freeItem();
    if (item === null) return;
    const waveScale = Math.min(state.wave - 1, WAVE.max - 1);
    item.active = true;
    item.kind = KIND_EMBER;
    item.radius = EMBER.radius;
    item.baseX = 40 + random() * (FIELD.width - 80);
    item.x = item.baseX;
    item.y = -item.radius * 2;
    item.vy = EMBER.speed + EMBER.speedPerWave * waveScale + random() * EMBER.speedJitter;
    item.vx = 0;
    item.phase = random() * Math.PI * 2;
    item.sway = EMBER.sway * (0.6 + random() * 0.8);
  }

  function spawnShard() {
    const item = freeItem();
    if (item === null) return;
    const waveScale = Math.min(state.wave - 1, WAVE.max - 1);
    item.active = true;
    item.kind = KIND_SHARD;
    item.radius = SHARD.radius;
    item.baseX = 40 + random() * (FIELD.width - 80);
    item.x = item.baseX;
    item.y = -item.radius * 2;
    item.vy = SHARD.speed + SHARD.speedPerWave * waveScale + random() * SHARD.speedJitter;
    item.vx = (random() - 0.5) * 60;
    item.phase = random() * Math.PI * 2;
    item.sway = 24;
  }

  function spawnPowerup() {
    const item = freeItem();
    if (item === null) return;
    const roll = random();
    item.active = true;
    item.kind = roll < 0.4 ? KIND_SHIELD : roll < 0.7 ? KIND_MAGNET : KIND_SLOW;
    item.radius = POWERUP.radius;
    item.baseX = 60 + random() * (FIELD.width - 120);
    item.x = item.baseX;
    item.y = -item.radius * 2;
    item.vy = POWERUP.speed;
    item.vx = 0;
    item.phase = random() * Math.PI * 2;
    item.sway = 30;
  }

  function multiplier() {
    return 1 + Math.min(Math.floor(state.comboCount / COMBO.step), COMBO.max - 1);
  }

  function step(dt, input, attract) {
    let events = 0;
    const scale = player.slow > 0 ? 0.55 : 1;
    state.timeScale = scale;
    const sdt = dt * scale;
    state.elapsed += sdt;
    const wave = Math.min(Math.floor(state.elapsed / WAVE.seconds) + 1, WAVE.max);
    if (wave !== state.wave) {
      state.wave = wave;
      events |= EVENT_WAVE;
    }
    if (player.invulnerable > 0) player.invulnerable -= dt;
    if (player.magnet > 0) player.magnet -= dt;
    if (player.slow > 0) player.slow -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 2.2);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt * 3);

    // Steering: keys push with acceleration; while the mouse is held the firefly is pulled
    // toward the pointer. Velocity damps so it glides instead of stopping dead.
    player.vx += input.x * PLAYER.accel * sdt;
    player.vy += input.y * PLAYER.accel * sdt;
    if (input.mouseDown && input.mouseX !== null && input.mouseY !== null) {
      // mouseX/mouseY arrive already converted to logical field coordinates (main.js).
      const dx = input.mouseX - player.x;
      const dy = input.mouseY - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        player.vx += (dx / dist) * PLAYER.accel * 1.15 * sdt;
        player.vy += (dy / dist) * PLAYER.accel * 1.15 * sdt;
      }
    }
    const damp = Math.exp(-PLAYER.friction * sdt);
    player.vx *= damp;
    player.vy *= damp;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.speed) {
      player.vx = (player.vx / speed) * PLAYER.speed;
      player.vy = (player.vy / speed) * PLAYER.speed;
    }
    player.x = Math.min(FIELD.width - player.radius, Math.max(player.radius, player.x + player.vx * sdt));
    player.y = Math.min(FIELD.height - player.radius, Math.max(player.radius, player.y + player.vy * sdt));

    // Spawning, faster and denser as waves climb.
    const waveScale = Math.min(state.wave - 1, WAVE.max - 1);
    state.emberTimer -= sdt;
    if (state.emberTimer <= 0) {
      spawnEmber();
      state.emberTimer = Math.max(EMBER.interval * Math.pow(EMBER.intervalScale, waveScale), EMBER.minInterval) * (0.75 + random() * 0.5);
    }
    state.shardTimer -= sdt;
    if (state.shardTimer <= 0) {
      spawnShard();
      state.shardTimer = Math.max(SHARD.interval * Math.pow(SHARD.intervalScale, waveScale), SHARD.minInterval) * (0.8 + random() * 0.4);
    }
    state.powerTimer -= sdt;
    if (state.powerTimer <= 0) {
      spawnPowerup();
      state.powerTimer = POWERUP.interval + random() * POWERUP.intervalJitter;
    }

    for (const item of items) {
      if (!item.active) continue;
      item.phase += sdt * 2.2;
      item.y += item.vy * sdt;
      item.x = item.baseX + Math.sin(item.phase) * item.sway + item.vx * sdt * 0.2;
      if (item.kind === KIND_EMBER && player.magnet > 0) {
        const dx = player.x - item.x;
        const dy = player.y - item.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 260 && dist > 1) {
          item.x += (dx / dist) * 320 * sdt;
          item.y += (dy / dist) * 320 * sdt;
          item.baseX = item.x;
        }
      }
      if (item.y - item.radius > FIELD.groundY) {
        item.active = false;
        if (item.kind === KIND_EMBER) {
          state.combo = 0;
          state.comboCount = 0;
          events |= EVENT_MISS;
        }
        continue;
      }
      if (circleHit(player.x, player.y, player.radius, item.x, item.y, item.radius)) {
        if (item.kind === KIND_EMBER) {
          item.active = false;
          state.comboCount += 1;
          state.combo = multiplier();
          state.score += EMBER.points * state.combo;
          burst(item.x, item.y, '#ffc93c', 12, 190);
          events |= EVENT_CATCH;
        } else if (item.kind === KIND_SHARD) {
          if (player.invulnerable > 0) continue;
          item.active = false;
          if (player.shield) {
            player.shield = false;
            player.invulnerable = PLAYER.invulnerable;
            burst(player.x, player.y, '#7dd8ff', 18, 240);
            state.shake = 0.5;
            events |= EVENT_HIT;
          } else {
            state.lives -= 1;
            state.combo = 0;
            state.comboCount = 0;
            player.invulnerable = PLAYER.invulnerable;
            burst(player.x, player.y, '#ff5d73', 22, 280);
            state.shake = 1;
            state.flash = 0.7;
            events |= EVENT_HIT;
            if (state.lives <= 0) events |= EVENT_OVER;
          }
        } else {
          item.active = false;
          if (item.kind === KIND_SHIELD) {
            player.shield = true;
            burst(item.x, item.y, '#7dd8ff', 16, 220);
          } else if (item.kind === KIND_MAGNET) {
            player.magnet = POWERUP.magnetSeconds;
            burst(item.x, item.y, '#ff9de2', 16, 220);
          } else {
            player.slow = POWERUP.slowSeconds;
            burst(item.x, item.y, '#a8b8ff', 16, 220);
          }
          events |= EVENT_POWER;
        }
      }
    }

    for (const p of particles) {
      if (!p.active) continue;
      p.life -= sdt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      p.x += p.vx * sdt;
      p.y += p.vy * sdt;
      p.vy += 160 * sdt;
    }

    for (const mote of motes) {
      mote.phase += sdt * mote.speed;
      mote.y -= mote.speed * 6 * sdt;
      if (mote.y < -8) {
        mote.y = FIELD.height + 8;
        mote.x = random() * FIELD.width;
      }
    }

    // Title-screen drift: the world idles behind the title so the menu is alive.
    if (attract) {
      player.x = FIELD.width / 2 + Math.sin(state.elapsed * 0.5) * 180;
      player.y = FIELD.height * 0.55 + Math.sin(state.elapsed * 0.9) * 40;
    }
    return events;
  }

  return { state, reset, step, multiplier, burst };
}
