// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh world for a fixed number of steps, steered by a simple autopilot (seek the
// nearest ember, swerve when a shard is on a collision course), so the frame is what a short
// game really looks like and the same seed always gives the same frame.
import { FIELD, PLAYER, STEP } from './config.js';
import { EVENT_OVER, KIND_EMBER, KIND_SHARD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 26;
const FRENZY_SECONDS = 42;
const END_LIMIT_SECONDS = 600;
/**
 * How far ahead, in seconds, the autopilot checks for a shard collision: the play scene's
 * pilot looks well ahead and keeps all its lives; the end scene's looks only a moment ahead,
 * so it is caught out once the shards speed up, as a hurried player is.
 */
const HORIZON_PLAY = 0.8;
const HORIZON_END = 0.22;
const SAMPLE = 1 / 30;
/** Extra room the pilot keeps between the firefly and a shard. */
const MARGIN = 14;

const DIRECTIONS = [
  [0, 0], [1, 0], [-1, 0], [0, 1], [0, -1],
  [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071],
];

/** Seconds until moving in `dir` runs the player into a shard; Infinity when it never does. */
function timeToHit(state, dir, horizon) {
  const p = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - p.radius, Math.max(p.radius, p.x + dir[0] * PLAYER.speed * t));
    const y = Math.min(FIELD.height - p.radius, Math.max(p.radius, p.y + dir[1] * PLAYER.speed * t));
    for (const item of state.items) {
      if (!item.active || item.kind !== KIND_SHARD) continue;
      const iy = item.y + item.vy * t;
      const ix = item.baseX + Math.sin(item.phase + t * 2.2) * item.sway;
      const dx = x - ix;
      const dy = y - iy;
      const r = p.radius + item.radius + MARGIN;
      if (dx * dx + dy * dy < r * r) return t;
    }
  }
  return Infinity;
}

/** Steer toward the nearest ember, unless a shard is on that course. */
function autopilot(state, horizon) {
  const p = state.player;
  let ember = null;
  let emberDist = Infinity;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_EMBER) continue;
    const d = Math.hypot(item.x - p.x, item.y - p.y);
    if (d < emberDist) {
      emberDist = d;
      ember = item;
    }
  }
  let wanted = [0, 0];
  if (ember !== null) {
    const dx = ember.x - p.x;
    const dy = ember.y - p.y;
    const len = Math.hypot(dx, dy) || 1;
    wanted = [dx / len, dy / len];
  }
  // Snap the wanted direction to the closest of the 8 tested directions.
  let best = wanted;
  let bestScore = -Infinity;
  for (const dir of DIRECTIONS) {
    const t = timeToHit(state, dir, horizon);
    const align = dir[0] * wanted[0] + dir[1] * wanted[1];
    const score = (t === Infinity ? 100 : t * 40) + align * 10 - (dir[0] === 0 && dir[1] === 0 ? 2 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = dir;
    }
  }
  return { x: best[0], y: best[1], mouseX: null, mouseY: null, mouseDown: false };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end' && name !== 'frenzy') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) world.step(STEP, { x: 0, y: 0, mouseX: null, mouseY: null, mouseDown: false }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  // 'frenzy' is a longer play scene, deep into wave 3, where a power-up is usually live.
  const limit = name === 'end' ? END_LIMIT_SECONDS : name === 'frenzy' ? FRENZY_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let index = 0; index < limit / STEP; index += 1) {
    if (world.step(STEP, autopilot(world.state, horizon), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
