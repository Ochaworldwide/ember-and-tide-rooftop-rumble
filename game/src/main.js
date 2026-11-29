// main.js — the game loop and match structure for Ember & Tide:
// Rooftop Rumble. Owns the state machine (title → round intro → fight →
// round end → match end), the round timer, best-of-three scoring, hit-stop
// and screen shake, the particle/spark effects, and the deterministic
// ?shot= screenshot scenes used for the entry pictures.

import {
  VIEW_W, VIEW_H, FLOOR_Y, FIGHTERS, ROUND_SECONDS, ROUNDS_TO_WIN, SHOT_NAMES,
} from './config.js';
import { attachInput, endFrame, wasPressed, takeClicks, mousePosition, padP1, padP2, emptyPad } from './input.js';
import { unlockAudio, toggleMute, sfx } from './audio.js';
import { Fighter, updateProjectiles, resolveMelee } from './fighters.js';
import { AiController } from './ai.js';
import {
  drawArena, drawFighter, drawProjectiles, drawParticles, drawSparks,
  drawHUD, drawBanner, drawTitle, drawPause, drawMatchEnd, TITLE_BUTTONS,
} from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

attachInput(canvas);

// ---------------------------------------------------------------------------
// Effects bundle shared with the combat code: fighters push projectiles and
// particles through it, and onHit() is the single place hit sparks, hit-stop
// and screen shake are spawned.
// ---------------------------------------------------------------------------
const fx = {
  projectiles: [],
  particles: [],
  sparks: [],
  freezeT: 0,
  shakeT: 0,
  shakeMag: 0,
  onHit(attacker, defender, moveKey, x, y, result) {
    const heavy = moveKey === 'heavy' || moveKey === 'special' || moveKey === 'airHeavy';
    const colour = result === 'block' ? '#9adfff' : attacker.def.colours.glow;
    this.sparks.push({
      x, y, life: 0.22, maxLife: 0.22, radius: heavy ? 46 : 30,
      colour, spin: Math.random() * 3,
    });
    const n = heavy ? 12 : 7;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const sp = 60 + Math.random() * (heavy ? 260 : 160);
      this.particles.push({
        x, y,
        vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 60,
        life: 0.3 + Math.random() * 0.2, maxLife: 0.45,
        size: 3 + Math.random() * 4,
        colour: result === 'block' ? '#bfe9ff' : attacker.def.colours.glow,
      });
    }
    if (result !== 'block') {
      this.freezeT = Math.max(this.freezeT, heavy ? 0.07 : 0.035);
      if (heavy) { this.shakeT = 0.16; this.shakeMag = 6; }
    }
  },
};

// ---------------------------------------------------------------------------
// Match state
// ---------------------------------------------------------------------------
const ember = new Fighter(FIGHTERS.ember, 430, 1);
const tide = new Fighter(FIGHTERS.tide, 850, -1);
const ai = new AiController();

const game = {
  state: 'title',        // title | intro | fight | roundEnd | matchEnd
  mode: '2P',            // '1P' (vs AI) or '2P'
  round: 1,
  timer: ROUND_SECONDS,
  stateT: 0,
  paused: false,
  muted: false,
  winner: null,          // fighter who won the round / match
  roundMessage: '',
  time: 0,
};

window.__game = { game, p1: ember, p2: tide, fx };

function setStatus(msg) {
  if (statusEl) statusEl.textContent = msg;
}

function resetMatch(mode) {
  game.mode = mode;
  game.round = 1;
  ember.roundsWon = 0;
  tide.roundsWon = 0;
  startRound();
}

function startRound() {
  ember.resetForRound(430, 1);
  tide.resetForRound(850, -1);
  // resetForRound preserves roundsWon via its own bookkeeping; re-apply the
  // match score explicitly so a rematch always starts clean.
  ember.roundsWon = gameScore.ember;
  tide.roundsWon = gameScore.tide;
  fx.projectiles.length = 0;
  fx.particles.length = 0;
  fx.sparks.length = 0;
  game.timer = ROUND_SECONDS;
  game.state = 'intro';
  game.stateT = 0;
  game.winner = null;
  ai.reset(game.round);
  setStatus(`Round ${game.round}. ${ember.def.name} versus ${tide.def.name}.`);
}

const gameScore = { ember: 0, tide: 0 };

function endRound(winner, why) {
  game.state = 'roundEnd';
  game.stateT = 0;
  game.winner = winner;
  game.roundMessage = why;
  if (winner) {
    if (winner === ember) gameScore.ember += 1; else gameScore.tide += 1;
    ember.roundsWon = gameScore.ember;
    tide.roundsWon = gameScore.tide;
    winner.state = winner.hp > 0 ? 'win' : 'idle';
    winner.move = null;
  }
  sfx.bell(2);
  setStatus(winner ? `${winner.def.name} wins round ${game.round}.` : 'Round drawn.');
}

function update(dt) {
  game.time += dt;
  game.stateT += dt;

  // Particles and sparks always drift, even between rounds.
  for (const p of fx.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 500 * dt;
  }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const s of fx.sparks) s.life -= dt;
  fx.sparks = fx.sparks.filter((s) => s.life > 0);
  if (fx.shakeT > 0) fx.shakeT -= dt;

  if (game.paused) return;

  switch (game.state) {
    case 'title': {
      handleTitleInput();
      break;
    }
    case 'intro': {
      // Fighters may shuffle in place; at FIGHT! control opens up.
      if (game.stateT >= 1.5) {
        game.state = 'fight';
        game.stateT = 0;
        sfx.bell(1);
        setStatus('Fight!');
      }
      break;
    }
    case 'fight': {
      game.timer -= dt;
      const p1Pad = padP1(ember.facing);
      const p2Pad = game.mode === '1P' ? ai.update(dt, tide, ember) : padP2(tide.facing);
      ember.update(dt, p1Pad, tide, fx);
      tide.update(dt, p2Pad, ember, fx);
      resolveMelee(ember, tide, fx);
      resolveMelee(tide, ember, fx);
      updateProjectiles(dt, fx.projectiles, [ember, tide], fx);
      if (ember.hp <= 0 || tide.hp <= 0) {
        const winner = ember.hp > 0 ? ember : (tide.hp > 0 ? tide : null);
        endRound(winner, 'KO');
      } else if (game.timer <= 0) {
        game.timer = 0;
        if (ember.hp === tide.hp) endRound(null, 'DRAW');
        else endRound(ember.hp > tide.hp ? ember : tide, 'TIME');
      }
      break;
    }
    case 'roundEnd': {
      // Let the loser lie / the winner celebrate while physics settles.
      ember.update(dt, emptyPad(), tide, fx);
      tide.update(dt, emptyPad(), ember, fx);
      if (game.winner) {
        game.winner.state = 'win';
        game.winner.stateT += dt;
      }
      if (game.stateT >= 2.4) {
        if (gameScore.ember >= ROUNDS_TO_WIN || gameScore.tide >= ROUNDS_TO_WIN) {
          game.state = 'matchEnd';
          game.stateT = 0;
          sfx.fanfare();
          setStatus(`${game.winner ? game.winner.def.name : ''} wins the match.`);
        } else {
          game.round += 1;
          startRound();
        }
      }
      break;
    }
    case 'matchEnd': {
      ember.update(dt, emptyPad(), tide, fx);
      tide.update(dt, emptyPad(), ember, fx);
      if (game.winner) game.winner.state = 'win';
      if (wasPressed('Enter') || wasPressed('KeyR')) {
        gameScore.ember = 0; gameScore.tide = 0;
        resetMatch(game.mode);
        sfx.select();
      } else if (wasPressed('KeyT')) {
        game.state = 'title';
        gameScore.ember = 0; gameScore.tide = 0;
      }
      for (const click of takeClicks()) {
        void click;
        gameScore.ember = 0; gameScore.tide = 0;
        resetMatch(game.mode);
        sfx.select();
      }
      break;
    }
    default:
      break;
  }
}

function handleTitleInput() {
  if (wasPressed('Digit1') || wasPressed('Numpad1')) {
    unlockAudio();
    gameScore.ember = 0; gameScore.tide = 0;
    resetMatch('1P');
    sfx.select();
    return;
  }
  if (wasPressed('Digit2') || wasPressed('Numpad2')) {
    unlockAudio();
    gameScore.ember = 0; gameScore.tide = 0;
    resetMatch('2P');
    sfx.select();
    return;
  }
  for (const click of takeClicks()) {
    unlockAudio();
    for (const b of TITLE_BUTTONS) {
      if (click.x >= b.x && click.x <= b.x + b.w && click.y >= b.y && click.y <= b.y + b.h) {
        gameScore.ember = 0; gameScore.tide = 0;
        resetMatch(b.id === 'mode1' ? '1P' : '2P');
        sfx.select();
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function render(t) {
  ctx.save();
  if (fx.shakeT > 0) {
    const m = fx.shakeMag * (fx.shakeT / 0.16);
    ctx.translate((Math.random() - 0.5) * 2 * m, (Math.random() - 0.5) * 2 * m);
  }
  const midX = (ember.x + tide.x) / 2;
  const camX = (midX - VIEW_W / 2) * 0.12;
  drawArena(ctx, t, camX);
  // Draw the farther-back fighter first so overlaps read naturally.
  const order = ember.y < tide.y ? [ember, tide] : [tide, ember];
  for (const f of order) drawFighter(ctx, f, t);
  drawProjectiles(ctx, fx.projectiles, t);
  drawParticles(ctx, fx.particles);
  drawSparks(ctx, fx.sparks);
  ctx.restore();

  if (game.state !== 'title') {
    drawHUD(ctx, ember, tide, game.timer, game.round);
  }
  if (game.state === 'title') {
    const mp = mousePosition();
    let hover = null;
    for (const b of TITLE_BUTTONS) {
      if (mp.x >= b.x && mp.x <= b.x + b.w && mp.y >= b.y && mp.y <= b.y + b.h) hover = b.id;
    }
    drawTitle(ctx, t, hover);
  } else if (game.state === 'intro') {
    if (game.stateT < 0.95) drawBanner(ctx, `ROUND ${game.round}`, 'Best of three · first to 2 rounds');
    else drawBanner(ctx, 'FIGHT!', '');
  } else if (game.state === 'roundEnd' && game.winner) {
    drawBanner(ctx, `${game.winner.def.name} WINS THE ROUND`, game.roundMessage === 'KO' ? 'By knockout!' : game.roundMessage === 'TIME' ? 'On the judges’ cards — more health left.' : '');
  } else if (game.state === 'roundEnd') {
    drawBanner(ctx, 'DRAWN ROUND', 'No round awarded — fight it again');
  } else if (game.state === 'matchEnd' && game.winner) {
    const loser = game.winner === ember ? tide : ember;
    drawMatchEnd(ctx, game.winner, loser, game.mode === '1P' ? 'One player vs the AI' : 'Two players, one keyboard');
  }
  if (game.paused) drawPause(ctx);
  if (game.muted) {
    ctx.fillStyle = 'rgba(12,7,22,0.7)';
    ctx.fillRect(VIEW_W - 118, VIEW_H - 42, 104, 28);
    ctx.fillStyle = '#d8c6a8';
    ctx.font = '600 14px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MUTED (M)', VIEW_W - 66, VIEW_H - 23);
  }
}

// ---------------------------------------------------------------------------
// Deterministic screenshot scenes (?shot=title|fight|clash|winner&seed=N)
// ---------------------------------------------------------------------------
function setupShotScene(name) {
  gameScore.ember = 0; gameScore.tide = 0;
  const t = 2.0;
  if (name === 'title') {
    game.state = 'title';
    ember.resetPositionOnly(430, 1);
    tide.resetPositionOnly(850, -1);
    render(t);
    return;
  }
  game.mode = '2P';
  game.round = 1;
  if (name === 'fight') {
    game.state = 'fight';
    game.timer = 43;
    ember.resetPositionOnly(452, 1);
    tide.resetPositionOnly(806, -1);
    ember.hp = 72; ember.ghostHp = 78; ember.meter = 65;
    tide.hp = 58; tide.ghostHp = 66; tide.meter = 40;
    ember.state = 'walk';
    tide.state = 'idle';
    fx.projectiles.push({
      id: 9001, kind: 'fireball', owner: ember, x: 640, y: FLOOR_Y - 104,
      vx: 640, radius: 17, life: 1, hitDone: false,
    });
    render(t);
    return;
  }
  if (name === 'clash') {
    game.state = 'fight';
    game.timer = 37;
    ember.resetPositionOnly(520, 1);
    tide.resetPositionOnly(648, -1);
    ember.hp = 84; ember.ghostHp = 84; ember.meter = 72;
    tide.hp = 46; tide.ghostHp = 61; tide.meter = 30;
    ember.state = 'attack';
    ember.move = 'heavy';
    ember.stateT = 0.19; // just inside the active frames
    ember.combo = 3; ember.comboT = 0.9;
    tide.state = 'hitstun';
    tide.stateT = 0.05;
    tide.flashT = 0.12;
    tide.lastHitMove = 'heavy';
    fx.sparks.push({ x: 618, y: FLOOR_Y - 108, life: 0.22, maxLife: 0.22, radius: 46, colour: '#ffc23d', spin: 0.7 });
    for (let i = 0; i < 10; i++) {
      fx.particles.push({
        x: 618, y: FLOOR_Y - 108, vx: 0, vy: 0,
        life: 0.4, maxLife: 0.45, size: 4 + (i % 4),
        colour: i % 2 ? '#ffc23d' : '#fff3c4',
      });
      const p = fx.particles[fx.particles.length - 1];
      p.x += (i - 5) * 9;
      p.y += ((i * 7) % 5 - 2) * 8;
    }
    render(t);
    return;
  }
  // winner
  game.state = 'matchEnd';
  game.timer = 12;
  gameScore.ember = 2; gameScore.tide = 0;
  ember.roundsWon = 2; tide.roundsWon = 0;
  ember.resetPositionOnly(520, 1);
  tide.resetPositionOnly(760, -1);
  ember.hp = 38; ember.ghostHp = 38; ember.meter = 80;
  ember.state = 'win';
  tide.hp = 0; tide.ghostHp = 0;
  tide.state = 'down';
  game.winner = ember;
  render(t);
}

// ---------------------------------------------------------------------------
// Boot: either a frozen shot scene, or the live loop.
// ---------------------------------------------------------------------------
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot && SHOT_NAMES.includes(shot)) {
  setupShotScene(shot);
  // A second pass settles fonts/gradients; readiness is the harness signal.
  requestAnimationFrame(() => {
    setupShotScene(shot);
    window.__shotReady = true;
    setStatus(`Screenshot scene: ${shot}`);
  });
} else {
  setStatus('Ember and Tide: Rooftop Rumble. Choose one player or two players.');
  let last = performance.now();
  const frame = (now) => {
    let dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    // Global keys first: audio unlock, pause, mute.
    if (wasPressed('KeyM')) {
      unlockAudio();
      game.muted = toggleMute();
    }
    if ((wasPressed('KeyP') || wasPressed('Escape'))
      && (game.state === 'fight' || game.state === 'intro')) {
      game.paused = !game.paused;
      setStatus(game.paused ? 'Paused.' : 'Resumed.');
    }
    if (fx.freezeT > 0) {
      fx.freezeT -= dt;
      dt = 0; // hit-stop: freeze the world, keep drawing it
    }
    if (dt > 0) update(dt);
    render(game.time);
    endFrame();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
