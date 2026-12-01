// All drawing, no rules: the renderer paints the world state onto a canvas scaled from the
// fixed 1280x720 field to the window. Glow comes from layered radial gradients and additive
// blending, never from image files, so the game stays a handful of static files.
import { FIELD, FONT, PALETTE } from './config.js';
import { KIND_EMBER, KIND_MAGNET, KIND_SHARD, KIND_SHIELD, KIND_SLOW } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glowOrb(ctx, x, y, radius, core, mid, edge) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.6);
  g.addColorStop(0, core);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  const coreG = ctx.createRadialGradient(x - radius * 0.25, y - radius * 0.25, 0, x, y, radius);
  coreG.addColorStop(0, core);
  coreG.addColorStop(0.6, mid);
  coreG.addColorStop(1, edge);
  ctx.fillStyle = coreG;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function ridge(ctx, baseY, amp, color, phase) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.height);
  for (let x = 0; x <= FIELD.width; x += 32) {
    const y = baseY + Math.sin(x * 0.006 + phase) * amp + Math.sin(x * 0.013 + phase * 2) * amp * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function drawBackground(state) {
    const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);

    // A fixed starfield: positions from the motes' seed, drawn as tiny crosses.
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 90; i += 1) {
      const x = ((i * 173.31) % FIELD.width);
      const y = ((i * 97.77) % 480);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.elapsed * 1.3 + i));
      ctx.globalAlpha = 0.25 + 0.5 * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;

    // The moon, high and calm.
    glowOrb(ctx, 1090, 110, 34, '#fffbe8', '#f5e9c0', '#e8d488');
    ctx.fillStyle = 'rgba(190,180,140,0.35)';
    ctx.beginPath(); ctx.arc(1076, 98, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1104, 124, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1096, 92, 3, 0, Math.PI * 2); ctx.fill();

    ridge(ctx, 560, 26, PALETTE.hillFar, 1.7);
    ridge(ctx, 620, 30, PALETTE.hillNear, 4.2);

    // Ground: a dark meadow line where missed embers fizzle.
    const ground = ctx.createLinearGradient(0, FIELD.groundY, 0, FIELD.height);
    ground.addColorStop(0, PALETTE.ground);
    ground.addColorStop(1, '#05070f');
    ctx.fillStyle = ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.strokeStyle = 'rgba(125,255,158,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY);
    ctx.lineTo(FIELD.width, FIELD.groundY);
    ctx.stroke();

    // Ambient fireflies drifting behind the play.
    for (const mote of state.motes) {
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(mote.phase));
      ctx.globalAlpha = 0.25 + 0.45 * tw;
      ctx.fillStyle = PALETTE.playerGlow;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawEmber(item) {
    const flicker = 1 + 0.12 * Math.sin(item.phase * 3);
    glowOrb(ctx, item.x, item.y, item.radius * flicker, PALETTE.emberCore, PALETTE.emberMid, PALETTE.emberEdge);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(item.x - item.radius * 0.3, item.y - item.radius * 0.3, item.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawShard(item) {
    const rot = Math.sin(item.phase * 0.8) * 0.5;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(rot);
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, item.radius * 2.4);
    g.addColorStop(0, 'rgba(139,61,255,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = PALETTE.shardEdge;
    ctx.strokeStyle = PALETTE.shardCore;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 === 0 ? item.radius * 1.25 : item.radius * 0.55;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath();
    ctx.arc(0, 0, item.radius * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPowerup(item) {
    const pulse = 1 + 0.1 * Math.sin(item.phase * 4);
    const r = item.radius * pulse;
    if (item.kind === KIND_SHIELD) {
      glowOrb(ctx, item.x, item.y, r, '#eaf7ff', PALETTE.shield, '#2f7fb8');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(item.x, item.y, r * 0.55, Math.PI * 0.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(item.x, item.y - r * 0.55);
      ctx.lineTo(item.x, item.y + r * 0.55);
      ctx.stroke();
    } else if (item.kind === KIND_MAGNET) {
      glowOrb(ctx, item.x, item.y, r, '#ffe3f6', PALETTE.magnet, '#b83a8e');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(item.x, item.y, r * 0.5, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(item.x - r * 0.5, item.y);
      ctx.lineTo(item.x - r * 0.5, item.y + r * 0.45);
      ctx.moveTo(item.x + r * 0.5, item.y);
      ctx.lineTo(item.x + r * 0.5, item.y + r * 0.45);
      ctx.stroke();
    } else if (item.kind === KIND_SLOW) {
      glowOrb(ctx, item.x, item.y, r, '#eef1ff', PALETTE.slow, '#4a5fb8');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(item.x, item.y, r * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(item.x, item.y);
      ctx.lineTo(item.x, item.y - r * 0.35);
      ctx.moveTo(item.x, item.y);
      ctx.lineTo(item.x + r * 0.3, item.y + r * 0.15);
      ctx.stroke();
    }
  }

  function drawPlayer(state) {
    const p = state.player;
    const blink = p.invulnerable > 0 && Math.floor(state.elapsed * 12) % 2 === 0;
    if (blink) return;
    const flap = Math.sin(state.elapsed * 22) * 0.5;
    const moving = Math.hypot(p.vx, p.vy) > 40;
    const tilt = Math.max(-0.4, Math.min(0.4, p.vx / 1200));

    // Motion trail.
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 1; i <= 4; i += 1) {
      ctx.globalAlpha = 0.22 - i * 0.045;
      ctx.fillStyle = PALETTE.playerGlow;
      ctx.beginPath();
      ctx.arc(p.x - p.vx * 0.012 * i, p.y - p.vy * 0.012 * i, p.radius * (1 - i * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(tilt);
    // Wings.
    ctx.fillStyle = 'rgba(184,255,206,0.85)';
    ctx.beginPath();
    ctx.ellipse(-p.radius * 0.55, -p.radius * 0.75 + flap * 6, p.radius * 0.62, p.radius * 0.34, -0.7 + flap * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(p.radius * 0.55, -p.radius * 0.75 + flap * 6, p.radius * 0.62, p.radius * 0.34, 0.7 - flap * 0.3, 0, Math.PI * 2);
    ctx.fill();
    // Body glow + body.
    glowOrb(ctx, 0, 0, p.radius, PALETTE.playerCore, PALETTE.playerGlow, '#2f9e57');
    // Face: two eyes looking along the motion.
    const lookX = moving ? Math.max(-3, Math.min(3, p.vx / 160)) : 0;
    const lookY = moving ? Math.max(-3, Math.min(3, p.vy / 160)) : 0;
    ctx.fillStyle = '#12351f';
    ctx.beginPath(); ctx.arc(-5 + lookX, -2 + lookY, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(5 + lookX, -2 + lookY, 2.6, 0, Math.PI * 2); ctx.fill();
    // Antennae with glowing tips.
    ctx.strokeStyle = '#12351f';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -p.radius * 0.8);
    ctx.quadraticCurveTo(-8, -p.radius * 1.25, -11, -p.radius * 1.35);
    ctx.moveTo(4, -p.radius * 0.8);
    ctx.quadraticCurveTo(8, -p.radius * 1.25, 11, -p.radius * 1.35);
    ctx.stroke();
    ctx.fillStyle = PALETTE.emberMid;
    ctx.beginPath(); ctx.arc(-11, -p.radius * 1.35, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(11, -p.radius * 1.35, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    if (p.shield) {
      ctx.strokeStyle = 'rgba(125,216,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 10 + Math.sin(state.elapsed * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (p.magnet > 0) {
      ctx.strokeStyle = 'rgba(255,157,226,0.4)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 120 + Math.sin(state.elapsed * 4) * 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function drawParticles(state) {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of state.particles) {
      if (!p.active) continue;
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawLantern(ctx, x, y, scale, lit) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = lit ? PALETTE.gold : 'rgba(154,163,192,0.4)';
    ctx.beginPath();
    ctx.moveTo(-7, -8);
    ctx.lineTo(7, -8);
    ctx.lineTo(5, 8);
    ctx.lineTo(-5, 8);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = lit ? '#8a6a1f' : 'rgba(154,163,192,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-5, -8);
    ctx.quadraticCurveTo(0, -14, 5, -8);
    ctx.stroke();
    if (lit) {
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(state, best) {
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `700 44px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.shadowColor = 'rgba(255,201,60,0.55)';
    ctx.shadowBlur = 18;
    ctx.fillText(String(state.score), FIELD.width / 2, 14);
    ctx.shadowBlur = 0;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('SCORE', FIELD.width / 2, 62);
    if (best > 0) {
      ctx.font = `600 14px ${FONT}`;
      ctx.fillText(`BEST ${best}`, FIELD.width / 2, 84);
    }

    // Combo, under the score.
    if (state.combo > 1) {
      const mult = state.combo;
      ctx.font = `800 22px ${FONT}`;
      ctx.fillStyle = mult >= 4 ? '#ff9de2' : PALETTE.gold;
      ctx.shadowColor = 'rgba(255,157,226,0.5)';
      ctx.shadowBlur = 12;
      ctx.fillText(`COMBO x${mult}`, FIELD.width / 2, 106);
      ctx.shadowBlur = 0;
      const frac = (state.comboCount % 6) / 6;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      roundRect(ctx, FIELD.width / 2 - 50, 134, 100, 6, 3);
      ctx.fill();
      ctx.fillStyle = PALETTE.gold;
      roundRect(ctx, FIELD.width / 2 - 50, 134, 100 * frac, 6, 3);
      ctx.fill();
    }

    // Lives: lanterns, top left.
    ctx.textAlign = 'left';
    ctx.font = `600 15px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('LIVES', 24, 18);
    for (let i = 0; i < 3; i += 1) drawLantern(ctx, 40 + i * 30, 52, 1.15, i < state.lives);

    // Wave, top right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 15px ${FONT}`;
    ctx.fillText('WAVE', FIELD.width - 24, 18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(String(state.wave), FIELD.width - 24, 36);

    // Active power-ups, bottom left.
    ctx.textAlign = 'left';
    ctx.font = `700 15px ${FONT}`;
    let py = FIELD.height - 30;
    if (state.player.shield) {
      ctx.fillStyle = PALETTE.shield;
      ctx.fillText('◈ SHIELD', 24, py);
      py -= 22;
    }
    if (state.player.magnet > 0) {
      ctx.fillStyle = PALETTE.magnet;
      ctx.fillText(`◎ MAGNET ${Math.ceil(state.player.magnet)}s`, 24, py);
      py -= 22;
    }
    if (state.player.slow > 0) {
      ctx.fillStyle = PALETTE.slow;
      ctx.fillText(`◔ SLOW ${Math.ceil(state.player.slow)}s`, 24, py);
    }
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(7,10,24,0.72)';
    roundRect(ctx, x, y, w, h, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,106,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(7,10,24,0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 360, 128, 720, 380);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `800 76px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = 'rgba(255,201,60,0.6)';
    ctx.shadowBlur = 26;
    ctx.fillText('EMBERLIGHT', FIELD.width / 2, 158);
    ctx.shadowBlur = 0;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Catch the falling star-embers. Dodge the void shards.', FIELD.width / 2, 252);
    ctx.font = `400 18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Arrows / WASD or mouse to fly  •  Chain catches for COMBO x5', FIELD.width / 2, 296);
    ctx.fillText('Shield, Magnet and Slow lanterns help you survive the night', FIELD.width / 2, 326);
    ctx.fillText('A missed ember breaks your combo  •  A shard costs a lantern', FIELD.width / 2, 356);
    ctx.font = `700 24px ${FONT}`;
    ctx.fillStyle = '#eaffea';
    const pulse = 0.65 + 0.35 * Math.sin(state.elapsed * 3);
    ctx.globalAlpha = pulse;
    ctx.fillText('Press SPACE or click to play', FIELD.width / 2, 412);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.font = `600 18px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`BEST  ${best}`, FIELD.width / 2, 462);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(7,10,24,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 220, 260, 440, 140);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `800 44px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('PAUSED', FIELD.width / 2, 288);
    ctx.font = `400 18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or Space to keep flying', FIELD.width / 2, 348);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(7,10,24,0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(FIELD.width / 2 - 330, 150, 660, 360);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = `800 60px ${FONT}`;
    ctx.fillStyle = PALETTE.danger;
    ctx.shadowColor = 'rgba(255,93,115,0.5)';
    ctx.shadowBlur = 22;
    ctx.fillText('GAME OVER', FIELD.width / 2, 178);
    ctx.shadowBlur = 0;
    ctx.font = `600 18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('The night keeps your embers now.', FIELD.width / 2, 258);
    ctx.font = `700 22px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 306);
    ctx.font = `800 64px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.shadowColor = 'rgba(255,201,60,0.55)';
    ctx.shadowBlur = 18;
    ctx.fillText(String(state.score), FIELD.width / 2, 336);
    ctx.shadowBlur = 0;
    ctx.font = `600 20px ${FONT}`;
    ctx.fillStyle = best > 0 && state.score >= best ? PALETTE.gold : PALETTE.muted;
    ctx.fillText(best > 0 && state.score >= best ? '★ NEW BEST ★' : `BEST  ${best}`, FIELD.width / 2, 414);
    ctx.font = `400 18px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(`Waves cleared: ${state.wave - 1}   •   Press SPACE or click to fly again`, FIELD.width / 2, 452);
  }

  function draw(state, screen, best) {
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#05070f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    // Screen shake: deterministic, from the clock, so a staged screenshot is repeatable.
    const shx = state.shake > 0 ? Math.sin(state.elapsed * 91.7) * 9 * state.shake : 0;
    const shy = state.shake > 0 ? Math.cos(state.elapsed * 83.3) * 9 * state.shake : 0;
    ctx.setTransform(scale, 0, 0, scale, offsetX + shx * scale, offsetY + shy * scale);

    drawBackground(state);
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND_EMBER) drawEmber(item);
      else if (item.kind === KIND_SHARD) drawShard(item);
      else drawPowerup(item);
    }
    drawParticles(state);
    if (screen !== SCREEN_OVER) drawPlayer(state);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);

    // Red flash on a hit.
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,60,80,${0.22 * state.flash})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  return { draw };
}
