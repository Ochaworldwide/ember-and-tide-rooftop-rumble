// render.js — all drawing: the sunset rooftop dojo, the two fighters with
// their attack swooshes, projectiles and hit sparks, the HUD (health bars
// with damage-flash ghosts, meter, timer, round pips, combo counter), and
// the title / banner / pause / match-end screens. Plain Canvas 2D only.

import {
  VIEW_W, VIEW_H, FLOOR_Y, PALETTE, FIGHTERS, CONTROLS, ROUNDS_TO_WIN,
} from './config.js';

export const TITLE_BUTTONS = [
  { id: 'mode1', label: '1 PLAYER  ·  vs AI', x: 390, y: 452, w: 500, h: 58 },
  { id: 'mode2', label: '2 PLAYERS  ·  ONE KEYBOARD', x: 390, y: 524, w: 500, h: 58 },
];

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'center', weight = 700, font = 'Arial') {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px ${font}, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function shadowText(ctx, str, x, y, size, colour, align = 'center', weight = 800) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  text(ctx, str, x, y, size, colour, align, weight);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Arena
// ---------------------------------------------------------------------------
export function drawArena(ctx, t, camX) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Sun, low over the harbour, drifting very slightly with the camera.
  const sunX = 880 - camX * 0.08;
  const sunY = 300 + Math.sin(t * 0.3) * 3;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255, 215, 120, 0.75)');
  glow.addColorStop(1, 'rgba(255, 215, 120, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 62, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath(); ctx.arc(sunX, sunY, 46, 0, Math.PI * 2); ctx.fill();

  // Clouds.
  ctx.fillStyle = PALETTE.cloud;
  for (let i = 0; i < 5; i++) {
    const cx = ((i * 317 + 90 - camX * 0.12 - t * (2 + i)) % (VIEW_W + 240)) - 120;
    const cy = 70 + (i % 3) * 52;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 74, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 44, cy + 5, 50, 11, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  drawSkyline(ctx, camX);
  drawDojoBackdrop(ctx, t, camX);
  drawFloor(ctx, camX);
}

function drawSkyline(ctx, camX) {
  // Far rooftops and water towers (slowest parallax layer).
  ctx.fillStyle = PALETTE.farRoof;
  const far = [
    [0, 470, 190, 178], [210, 500, 150, 148], [380, 452, 210, 196],
    [620, 492, 160, 156], [800, 462, 200, 186], [1030, 496, 150, 152], [1190, 470, 130, 178],
  ];
  for (const [x, y, w, h] of far) ctx.fillRect(x - camX * 0.15, y, w, h);
  // Water towers.
  for (const tx of [120, 700, 1120]) {
    const x = tx - camX * 0.15;
    ctx.fillStyle = PALETTE.tower;
    ctx.fillRect(x - 5, 380, 10, 78);
    ctx.fillRect(x + 35, 380, 10, 78);
    ctx.beginPath();
    ctx.moveTo(x - 14, 380); ctx.lineTo(x + 54, 380); ctx.lineTo(x + 42, 322);
    ctx.lineTo(x - 2, 322); ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 18, 322); ctx.lineTo(x + 58, 322); ctx.lineTo(x + 20, 296); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.farRoof;
  }
  // Near rooftops with lit windows.
  ctx.fillStyle = PALETTE.midRoof;
  const near = [[-20, 540, 260, 108], [300, 560, 220, 88], [760, 548, 250, 100], [1080, 536, 230, 112]];
  for (const [x, y, w, h] of near) ctx.fillRect(x - camX * 0.3, y, w, h);
  ctx.fillStyle = 'rgba(255, 196, 92, 0.8)';
  for (let i = 0; i < 26; i++) {
    const wx = ((i * 173) % 1240) + 14 - camX * 0.3;
    const wy = 566 + ((i * 37) % 62);
    if (i % 3 !== 0) ctx.fillRect(wx, wy, 9, 12);
  }
}

function drawDojoBackdrop(ctx, t, camX) {
  const cx = VIEW_W / 2 - camX * 0.45;
  // Two posts and the dojo banner strung between them behind the fighters.
  ctx.fillStyle = '#4a2c17';
  ctx.fillRect(cx - 330, 330, 16, 318);
  ctx.fillRect(cx + 314, 330, 16, 318);
  ctx.fillStyle = PALETTE.banner;
  roundRect(ctx, cx - 300, 344, 600, 92, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.bannerTrim;
  ctx.lineWidth = 4;
  roundRect(ctx, cx - 292, 352, 584, 76, 6);
  ctx.stroke();
  shadowText(ctx, 'ROOFTOP  DOJO', cx, 380, 40, '#ffe9b0');
  text(ctx, '· ember & tide ·', cx, 414, 17, '#ffd9a0', 'center', 600);
  // Lanterns on strings, swaying gently.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const lx = cx + side * (368 + i * 52) - camX * 0.2;
      const sway = Math.sin(t * 1.4 + i * 1.3 + side) * 5;
      const ly = 372 + i * 66;
      ctx.strokeStyle = 'rgba(30,16,8,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + side * 330, 356 + i * 58); ctx.lineTo(lx + sway, ly - 16); ctx.stroke();
      const g = ctx.createRadialGradient(lx + sway, ly, 2, lx + sway, ly, 34);
      g.addColorStop(0, PALETTE.lanternGlow);
      g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g;
      ctx.fillRect(lx + sway - 36, ly - 36, 72, 72);
      ctx.fillStyle = PALETTE.lantern;
      ctx.beginPath(); ctx.ellipse(lx + sway, ly, 13, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#a34d00';
      ctx.fillRect(lx + sway - 6, ly - 20, 12, 5);
      ctx.fillRect(lx + sway - 6, ly + 15, 12, 5);
    }
  }
}

function drawFloor(ctx, camX) {
  // Wooden rooftop deck with perspective plank lines.
  const grad = ctx.createLinearGradient(0, FLOOR_Y - 26, 0, VIEW_H);
  grad.addColorStop(0, '#9c683a');
  grad.addColorStop(0.25, PALETTE.wood);
  grad.addColorStop(1, PALETTE.woodDark);
  ctx.fillStyle = grad;
  ctx.fillRect(0, FLOOR_Y - 26, VIEW_W, VIEW_H - FLOOR_Y + 26);
  ctx.strokeStyle = PALETTE.woodLine;
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const y = FLOOR_Y - 20 + i * i * 1.65;
    if (y > VIEW_H) break;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  // Perspective seams converging a little toward the middle.
  ctx.lineWidth = 2;
  for (let i = -6; i <= 6; i++) {
    const topX = VIEW_W / 2 + i * 92 - camX * 0.6;
    const botX = VIEW_W / 2 + i * 150 - camX * 0.6;
    ctx.beginPath(); ctx.moveTo(topX, FLOOR_Y - 22); ctx.lineTo(botX, VIEW_H); ctx.stroke();
  }
  // The worn centre mat where the fighters meet.
  ctx.fillStyle = 'rgba(60, 30, 60, 0.25)';
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, FLOOR_Y + 52, 330, 44, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.35)';
  ctx.beginPath();
  ctx.ellipse(VIEW_W / 2, FLOOR_Y + 52, 330, 44, 0, 0, Math.PI * 2);
  ctx.stroke();
}

// ---------------------------------------------------------------------------
// Fighters
// ---------------------------------------------------------------------------
function limb(ctx, x1, y1, x2, y2, w, colour) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
}

export function drawFighter(ctx, f, t) {
  const c = f.def.colours;
  const dir = f.facing;
  const feetY = f.y;
  const crouch = f.crouching || f.state === 'crouch';
  const h = f.height;
  const hipY = feetY - h * 0.52;
  const shoulderY = feetY - h * 0.82;
  const headY = feetY - h * 0.94;
  const cx = f.x;
  const bob = (f.state === 'walk') ? Math.sin(t * 13 + f.x * 0.05) * 3 : Math.sin(t * 2.4 + (f.def.id === 'ember' ? 0 : 2)) * 2;
  const down = f.state === 'down';

  // Soft shadow on the deck.
  ctx.fillStyle = 'rgba(20, 8, 4, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, FLOOR_Y + 16, down ? 74 : 40, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  if (down) {
    // Knocked flat: body along the deck, head at the trailing side.
    ctx.translate(cx, feetY - 14);
    ctx.rotate(dir * 0.06);
    limb(ctx, -dir * 52, 0, -dir * 10, -4, 15, c.dark);          // legs
    limb(ctx, -dir * 52, 4, -dir * 84, 8, 13, c.dark);
    ctx.fillStyle = c.main;
    roundRect(ctx, -34, -22, 72, 26, 10); ctx.fill();            // torso
    ctx.fillStyle = c.skin;
    ctx.beginPath(); ctx.arc(dir * 52, -10, 15, 0, Math.PI * 2); ctx.fill(); // head
    ctx.fillStyle = c.hair;
    ctx.beginPath(); ctx.arc(dir * 52, -16, 15, Math.PI, Math.PI * 2); ctx.fill();
    limb(ctx, dir * 18, -6, dir * 52, 8, 11, c.main);            // arm sprawled
    ctx.restore();
    return;
  }

  const lean = f.state === 'attack' ? dir * 7 : (f.state === 'walk' ? dir * 4 : 0);
  const hitLean = (f.state === 'hitstun' || f.state === 'blockstun') ? -dir * 9 : 0;
  const topX = cx + lean + hitLean;

  // Legs: a fighting stance, knees bent; mid-air they tuck.
  const step = f.state === 'walk' ? Math.sin(t * 13 + f.x * 0.05) * 15 : 10;
  if (!f.onGround) {
    limb(ctx, cx, hipY, cx - dir * 20, hipY + 30, 14, c.dark);
    limb(ctx, cx - dir * 20, hipY + 30, cx - dir * 6, hipY + 52, 12, c.dark);
    limb(ctx, cx, hipY, cx + dir * 24, hipY + 24, 14, c.dark);
    limb(ctx, cx + dir * 24, hipY + 24, cx + dir * 40, hipY + 44, 12, c.dark);
  } else if (crouch) {
    limb(ctx, cx, hipY + 16, cx - dir * 26, hipY + 34, 14, c.dark);
    limb(ctx, cx - dir * 26, hipY + 34, cx - dir * 30, feetY, 12, c.dark);
    limb(ctx, cx, hipY + 16, cx + dir * 30, hipY + 32, 14, c.dark);
    limb(ctx, cx + dir * 30, hipY + 32, cx + dir * 36, feetY, 12, c.dark);
  } else {
    limb(ctx, cx, hipY, cx - dir * (16 + step * 0.4), hipY + 24, 14, c.dark);
    limb(ctx, cx - dir * (16 + step * 0.4), hipY + 24, cx - dir * 22, feetY, 12, c.dark);
    limb(ctx, cx, hipY, cx + dir * (18 - step * 0.4), hipY + 24, 14, c.dark);
    limb(ctx, cx + dir * (18 - step * 0.4), hipY + 24, cx + dir * 26, feetY, 12, c.dark);
  }

  // Torso.
  ctx.fillStyle = f.flashT > 0 ? '#ffffff' : c.main;
  roundRect(ctx, topX - 21, shoulderY + (crouch ? 18 : 0) + bob * 0.4, 42, (hipY - shoulderY) + 10, 13);
  ctx.fill();
  ctx.fillStyle = c.deep;
  ctx.fillRect(topX - 21, hipY - 8 + bob * 0.4, 42, 9); // belt
  ctx.fillStyle = c.trim;
  ctx.fillRect(topX - 3, shoulderY + (crouch ? 18 : 0) + bob * 0.4, 6, (hipY - shoulderY) + 2); // sash

  // Head.
  const hy = headY + (crouch ? 20 : 0) + bob * 0.4;
  ctx.fillStyle = f.flashT > 0 ? '#ffffff' : c.skin;
  ctx.beginPath(); ctx.arc(topX + dir * 3, hy, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.hair;
  ctx.beginPath(); ctx.arc(topX + dir * 3, hy - 4, 16, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  if (f.def.id === 'ember') {
    // Ember's topknot.
    ctx.beginPath(); ctx.arc(topX - dir * 6, hy - 17, 6, 0, Math.PI * 2); ctx.fill();
  } else {
    // Tide's headband tails.
    ctx.strokeStyle = c.glow; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(topX - dir * 12, hy - 8);
    ctx.quadraticCurveTo(topX - dir * 26, hy - 2 + Math.sin(t * 5) * 3, topX - dir * 30, hy + 10);
    ctx.stroke();
  }
  // Headband.
  ctx.fillStyle = c.glow;
  ctx.fillRect(topX + dir * 3 - 16, hy - 10, 32, 6);

  drawArms(ctx, f, t, topX, shoulderY + (crouch ? 18 : 0) + bob * 0.4, hy);
  ctx.restore();

  // The attack swoosh sits outside the body save/restore so its arc is crisp.
  drawSwoosh(ctx, f, t);
}

function drawArms(ctx, f, t, topX, shoulderY, headY) {
  const c = f.def.colours;
  const dir = f.facing;
  const guardY = shoulderY + 16;
  // Rear arm stays on guard (or raised in victory).
  if (f.state === 'win') {
    limb(ctx, topX, shoulderY + 6, topX - dir * 8, shoulderY - 34, 12, c.main);
    limb(ctx, topX - dir * 8, shoulderY - 34, topX - dir * 4, shoulderY - 58, 11, c.skin);
  } else if (f.blocking || f.state === 'blockstun') {
    limb(ctx, topX, shoulderY + 6, topX + dir * 20, guardY, 12, c.main);
    limb(ctx, topX + dir * 20, guardY, topX + dir * 22, guardY - 22, 11, c.skin);
    limb(ctx, topX, shoulderY + 8, topX + dir * 14, guardY + 14, 12, c.deep);
    limb(ctx, topX + dir * 14, guardY + 14, topX + dir * 26, guardY - 6, 11, c.skin);
  } else if (f.state === 'attack') {
    const ext = attackExtension(f);
    const isKick = f.move === 'crouchLight' || f.move === 'airHeavy';
    if (isKick) {
      // The strike comes from the front leg instead.
      const hipY = f.y - f.height * 0.52;
      limb(ctx, f.x, hipY, f.x + dir * (30 + ext * 52), hipY + 6, 15, c.dark);
      limb(ctx, f.x + dir * (30 + ext * 52), hipY + 6, f.x + dir * (44 + ext * 74), hipY + (f.move === 'crouchLight' ? 34 : -4), 13, c.skin);
      limb(ctx, topX, shoulderY + 6, topX + dir * 16, guardY, 12, c.main);
      limb(ctx, topX + dir * 16, guardY, topX + dir * 10, guardY - 16, 11, c.skin);
    } else {
      const fistX = topX + dir * (26 + ext * 58);
      const fistY = f.move === 'special' ? guardY - 12 : guardY - 4;
      limb(ctx, topX, shoulderY + 6, topX + dir * 18, guardY + 6, 12, c.main);
      limb(ctx, topX + dir * 18, guardY + 6, fistX, fistY, 11, c.skin);
      ctx.fillStyle = c.glow;
      ctx.beginPath(); ctx.arc(fistX, fistY, 8 + ext * 3, 0, Math.PI * 2); ctx.fill();
    }
    // Trailing arm.
    limb(ctx, topX, shoulderY + 8, topX - dir * 16, guardY + 12, 12, c.deep);
    limb(ctx, topX - dir * 16, guardY + 12, topX - dir * 8, guardY - 4, 11, c.skin);
  } else {
    const sway = Math.sin(t * 2.4 + f.x) * 3;
    limb(ctx, topX, shoulderY + 6, topX + dir * 18, guardY + sway, 12, c.main);
    limb(ctx, topX + dir * 18, guardY + sway, topX + dir * 24, guardY - 14 + sway, 11, c.skin);
    limb(ctx, topX, shoulderY + 8, topX - dir * 14, guardY + 10 - sway, 12, c.deep);
    limb(ctx, topX - dir * 14, guardY + 10 - sway, topX - dir * 18, guardY - 8 - sway, 11, c.skin);
  }
}

// 0 at wind-up, 1 at full extension during the active frames.
export function attackExtension(f) {
  if (f.state !== 'attack' || !f.move) return 0;
  const phases = { light: [0.07, 0.1], heavy: [0.16, 0.13], special: [0.12, 0.3] };
  const key = f.move.includes('Light') || f.move === 'light' || f.move === 'crouchLight' ? 'light'
    : f.move === 'special' ? 'special' : 'heavy';
  const [startup, active] = phases[key] || phases.light;
  if (f.stateT < startup) return (f.stateT / startup) * -0.35; // wind back
  if (f.stateT <= startup + active) return 1;
  return Math.max(0, 1 - (f.stateT - startup - active) * 5);
}

function drawSwoosh(ctx, f, t) {
  if (f.state !== 'attack' || !f.move) return;
  const box = f.attackBox();
  const c = f.def.colours;
  const dir = f.facing;
  const front = f.x + dir * (f.def.width / 2);
  const midY = f.move === 'crouchLight' ? f.y - 30 : f.y - f.height * 0.62;
  ctx.save();
  ctx.globalAlpha = box ? 0.5 : 0.22;
  ctx.fillStyle = c.glow;
  ctx.beginPath();
  const reach = box ? (box.right - box.left) : 70;
  ctx.moveTo(front, midY - 34);
  ctx.quadraticCurveTo(front + dir * reach * 0.7, midY - 46, front + dir * reach, midY);
  ctx.quadraticCurveTo(front + dir * reach * 0.7, midY + 46, front, midY + 34);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = box ? 0.85 : 0.4;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(f.x, midY, Math.abs(reach) + f.def.width / 2, dir > 0 ? -0.5 : Math.PI - 0.5, dir > 0 ? 0.5 : Math.PI + 0.5);
  ctx.stroke();
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Projectiles, particles
// ---------------------------------------------------------------------------
export function drawProjectiles(ctx, projectiles, t) {
  for (const p of projectiles) {
    ctx.save();
    if (p.kind === 'fireball') {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 1.9);
      g.addColorStop(0, '#fff3c4');
      g.addColorStop(0.45, '#ffb03a');
      g.addColorStop(1, 'rgba(255, 90, 20, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff7a26';
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.radius, p.radius * 0.72 + Math.sin(t * 30) * 2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.radius * 1.8);
      g.addColorStop(0, '#e8fdff');
      g.addColorStop(0.5, '#57c8ff');
      g.addColorStop(1, 'rgba(30, 120, 200, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * 1.8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#d9fbff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius * 0.8, t * 9, t * 9 + 4.2);
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const a = Math.max(0, p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * a + 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// A starburst of hit sparks at the contact point.
export function drawSparks(ctx, sparks) {
  for (const s of sparks) {
    const a = Math.max(0, s.life / s.maxLife);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.strokeStyle = s.colour;
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + s.spin;
      const len = s.radius * (1 - a * 0.4);
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(ang) * 4, s.y + Math.sin(ang) * 4);
      ctx.lineTo(s.x + Math.cos(ang) * len, s.y + Math.sin(ang) * len);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(s.x, s.y, 4 * a + 1, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
function hpColour(hp) {
  if (hp > 50) return PALETTE.hpFull;
  if (hp > 25) return PALETTE.hpMid;
  return PALETTE.hpLow;
}

function healthBar(ctx, f, x, y, w, flip) {
  const c = f.def.colours;
  // Panel: name on top, health track, then meter + round pips, then title.
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x - 8, y - 30, w + 16, 104, 10); ctx.fill();
  ctx.strokeStyle = c.main; ctx.lineWidth = 2;
  roundRect(ctx, x - 8, y - 30, w + 16, 104, 10); ctx.stroke();
  text(ctx, f.def.name, flip ? x + w : x, y - 12, 19, c.glow, flip ? 'right' : 'left', 800);
  // Bar track, ghost (damage flash), then current hp.
  ctx.fillStyle = '#241426';
  roundRect(ctx, x, y + 2, w, 20, 6); ctx.fill();
  const gx = flip ? x + w * (1 - f.ghostHp / 100) : x;
  ctx.fillStyle = PALETTE.hpGhost;
  if (f.ghostHp > 0) { roundRect(ctx, gx, y + 2, w * (f.ghostHp / 100), 20, 6); ctx.fill(); }
  const hx = flip ? x + w * (1 - f.hp / 100) : x;
  ctx.fillStyle = hpColour(f.hp);
  if (f.hp > 0) { roundRect(ctx, hx, y + 2, w * (f.hp / 100), 20, 6); ctx.fill(); }
  ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1.5;
  roundRect(ctx, x, y + 2, w, 20, 6); ctx.stroke();
  // Meter bar, shortened to leave room for the round pips at the far end.
  const meterW = w - 64;
  const meterX = flip ? x + 64 : x;
  ctx.fillStyle = '#12222e';
  roundRect(ctx, meterX, y + 32, meterW, 10, 4); ctx.fill();
  ctx.fillStyle = f.meter >= 50 ? PALETTE.meterFull : PALETTE.meter;
  if (f.meter > 0) {
    const mw = meterW * (f.meter / 100);
    const mx = flip ? meterX + meterW - mw : meterX;
    roundRect(ctx, mx, y + 32, mw, 10, 4); ctx.fill();
  }
  // Round pips at the end opposite the fighter's name side.
  for (let i = 0; i < ROUNDS_TO_WIN; i++) {
    const px = flip ? x + 14 + i * 24 : x + w - 14 - i * 24;
    ctx.beginPath(); ctx.arc(px, y + 37, 7, 0, Math.PI * 2);
    ctx.fillStyle = i < f.roundsWon ? c.glow : 'rgba(255,255,255,0.18)';
    ctx.fill();
  }
  text(ctx, f.def.title, flip ? x + w : x, y + 60, 12, PALETTE.textDim, flip ? 'right' : 'left', 600);
}

export function drawHUD(ctx, a, b, secondsLeft, roundNo) {
  healthBar(ctx, a, 36, 40, 470, false);
  healthBar(ctx, b, VIEW_W - 36 - 470, 40, 470, true);
  // Timer medallion.
  ctx.fillStyle = PALETTE.hudPanel;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 52, 36, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.hudEdge; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(VIEW_W / 2, 52, 36, 0, Math.PI * 2); ctx.stroke();
  const secs = Math.max(0, Math.ceil(secondsLeft));
  shadowText(ctx, String(secs), VIEW_W / 2, 54, 34, secs <= 10 ? '#ff8a75' : PALETTE.text);
  text(ctx, `ROUND ${roundNo}`, VIEW_W / 2, 104, 15, PALETTE.textDim);
  // Combo counters, under the owner's bar on their side.
  for (const [f, side] of [[a, 'left'], [b, 'right']]) {
    if (f.combo >= 2) {
      const x = side === 'left' ? 120 : VIEW_W - 120;
      ctx.save();
      ctx.rotate(side === 'left' ? -0.05 : 0.05);
      shadowText(ctx, `${f.combo} HITS!`, x, 168, 30, f.def.colours.glow, 'center', 900);
      ctx.restore();
    }
  }
}

// ---------------------------------------------------------------------------
// Screens and banners
// ---------------------------------------------------------------------------
export function drawBanner(ctx, big, small, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(12, 6, 20, 0.55)';
  ctx.fillRect(0, 300, VIEW_W, 150);
  ctx.fillStyle = PALETTE.bannerTrim;
  ctx.fillRect(0, 300, VIEW_W, 4);
  ctx.fillRect(0, 446, VIEW_W, 4);
  shadowText(ctx, big, VIEW_W / 2, 362, 64, '#ffe9b0', 'center', 900);
  if (small) text(ctx, small, VIEW_W / 2, 420, 22, PALETTE.text);
  ctx.restore();
}

export function drawTitle(ctx, t, hoverId) {
  // Dim the arena a little so the panel reads.
  ctx.fillStyle = 'rgba(14, 8, 26, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  shadowText(ctx, 'EMBER & TIDE', VIEW_W / 2, 128, 84, '#ffb03a', 'center', 900);
  shadowText(ctx, 'ROOFTOP RUMBLE', VIEW_W / 2, 192, 44, '#7fe7ff', 'center', 900);
  text(ctx, 'An original two-player fighting game · first to win 2 rounds takes the match', VIEW_W / 2, 238, 19, PALETTE.text);

  // Fighter cards.
  for (const [def, x] of [[FIGHTERS.ember, 118], [FIGHTERS.tide, 812]]) {
    ctx.fillStyle = PALETTE.hudPanel;
    roundRect(ctx, x, 272, 350, 132, 12); ctx.fill();
    ctx.strokeStyle = def.colours.main; ctx.lineWidth = 2.5;
    roundRect(ctx, x, 272, 350, 132, 12); ctx.stroke();
    text(ctx, def.name, x + 22, 306, 30, def.colours.glow, 'left', 900);
    text(ctx, def.title, x + 22, 336, 15, PALETTE.textDim, 'left', 600);
    if (def.id === 'ember') {
      text(ctx, 'Fast feet, quick jabs, light on her feet.', x + 22, 368, 15, PALETTE.text, 'left', 500);
      text(ctx, 'Special: INFERNO DART — a flame dash', x + 22, 392, 15, PALETTE.text, 'left', 500);
    } else {
      text(ctx, 'Heavy hands, long reach, hard to move.', x + 22, 368, 15, PALETTE.text, 'left', 500);
      text(ctx, 'Special: TIDAL UPPER — a rising blow', x + 22, 392, 15, PALETTE.text, 'left', 500);
    }
  }
  text(ctx, 'VS', VIEW_W / 2, 338, 34, '#ffe9b0', 'center', 900);

  // Mode buttons.
  for (const b of TITLE_BUTTONS) {
    const hover = hoverId === b.id;
    ctx.fillStyle = hover ? 'rgba(255, 176, 58, 0.9)' : 'rgba(20, 12, 34, 0.85)';
    roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.fill();
    ctx.strokeStyle = '#ffb03a'; ctx.lineWidth = 2.5;
    roundRect(ctx, b.x, b.y, b.w, b.h, 12); ctx.stroke();
    text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, 24, hover ? '#2c1503' : '#ffe9b0', 'center', 800);
  }
  text(ctx, 'Click a mode, or press  1  for one player  ·  2  for two players', VIEW_W / 2, 612, 17, PALETTE.textDim);

  // Controls table.
  ctx.fillStyle = 'rgba(12, 7, 22, 0.78)';
  roundRect(ctx, 188, 636, 904, 132, 12); ctx.fill();
  const p1 = CONTROLS.p1.pretty;
  const p2 = CONTROLS.p2.pretty;
  text(ctx, 'PLAYER 1 · EMBER', 300, 662, 17, FIGHTERS.ember.colours.glow, 'center', 800);
  text(ctx, 'PLAYER 2 · TIDE', 980, 662, 17, FIGHTERS.tide.colours.glow, 'center', 800);
  text(ctx, `Move ${p1.move} · Jump ${p1.jump} · Block ${p1.block}`, 300, 692, 15.5, PALETTE.text);
  text(ctx, `Light ${p1.light} · Heavy ${p1.heavy} · Special ${p1.special} (needs meter)`, 300, 718, 15.5, PALETTE.text);
  text(ctx, `Move ${p2.move} · Jump ${p2.jump} · Block ${p2.block}`, 980, 692, 15.5, PALETTE.text);
  text(ctx, `Light ${p2.light} · Heavy ${p2.heavy} · Special ${p2.special} (needs meter)`, 980, 718, 15.5, PALETTE.text);
  text(ctx, 'P / Esc pause · M mute · Specials cost 50 meter · Blocking chips only a little damage', VIEW_W / 2, 748, 14.5, PALETTE.textDim);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(10, 6, 18, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  shadowText(ctx, 'PAUSED', VIEW_W / 2, 360, 58, '#ffe9b0', 'center', 900);
  text(ctx, 'Press P or Esc to resume · M to mute', VIEW_W / 2, 420, 20, PALETTE.text);
}

export function drawMatchEnd(ctx, winner, loser, modeLabel) {
  // The verdict sits in the open sky above the dojo banner, so both
  // fighters — the winner celebrating, the loser flat on the deck — stay
  // fully visible below it.
  ctx.fillStyle = 'rgba(10, 6, 18, 0.55)';
  ctx.fillRect(0, 128, VIEW_W, 148);
  ctx.fillStyle = PALETTE.bannerTrim;
  ctx.fillRect(0, 128, VIEW_W, 3);
  ctx.fillRect(0, 273, VIEW_W, 3);
  shadowText(ctx, `${winner.def.name} WINS THE MATCH`, VIEW_W / 2, 182, 52, winner.def.colours.glow, 'center', 900);
  text(ctx, `“${winner.def.taunt}”`, VIEW_W / 2, 228, 20, PALETTE.text);
  text(ctx, 'Press ENTER or R — or click — for a rematch · T for the title screen', VIEW_W / 2, 258, 17, PALETTE.textDim);
  text(ctx, modeLabel, VIEW_W / 2, VIEW_H - 16, 14, PALETTE.textDim);
}
