// fighters.js — fighter state, physics and combat resolution.
// A Fighter is a small state machine: idle / walk / crouch / air / attack /
// hitstun / blockstun / down / win. Attacks read their timing, range and
// damage from the MOVES table in config.js. Projectiles (Ember's fireball,
// Tide's water wave) live in a shared list the match passes around.

import {
  FLOOR_Y, STAGE_LEFT, STAGE_RIGHT, GRAVITY, METER_MAX, SPECIAL_COST, MOVES,
} from './config.js';
import { sfx } from './audio.js';

let nextProjectileId = 1;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.homeX = x;
    this.facing = facing; // +1 faces right, -1 faces left
    this.resetForRound(x, facing);
  }

  resetForRound(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = 100;
    this.ghostHp = 100;      // the slow "damage flash" bar that trails hp
    this.meter = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;        // current move key into MOVES
    this.moveHitDone = false;
    this.crouching = false;
    this.blocking = false;
    this.combo = 0;          // hits this fighter has landed in a row
    this.comboT = 0;
    this.flashT = 0;         // white flash right after being hit
    this.roundsWon = 0;      // set by main.js between rounds, kept across reset
    const won = this.roundsWon;
    this.resetPositionOnly(x, facing);
    this.roundsWon = won;
  }

  resetPositionOnly(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.state = 'idle';
    this.stateT = 0;
    this.move = null;
  }

  get height() {
    return this.crouching ? this.def.crouchHeight : this.def.height;
  }

  get onGround() {
    return this.y >= FLOOR_Y - 0.5;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hitstun'
      || this.state === 'blockstun' || this.state === 'down';
  }

  // The rectangle an opponent's attack must reach: chest-height body box.
  bodyBox() {
    const h = this.height;
    return {
      left: this.x - this.def.width / 2,
      right: this.x + this.def.width / 2,
      top: this.y - h,
      bottom: this.y,
    };
  }

  // The striking box of the current attack, or null outside active frames.
  attackBox() {
    if (this.state !== 'attack' || !this.move) return null;
    const mv = MOVES[this.move];
    const elapsed = this.stateT;
    if (elapsed < mv.startup || elapsed > mv.startup + mv.active) return null;
    const reach = mv.range;
    const front = this.x + this.facing * (this.def.width / 2);
    const top = this.move === 'crouchLight'
      ? this.y - 46
      : this.y - this.height + 26;
    return {
      left: Math.min(front, front + this.facing * reach),
      right: Math.max(front, front + this.facing * reach),
      top,
      bottom: top + mv.height,
      move: this.move,
    };
  }

  startAttack(kind, projectiles) {
    const airborne = !this.onGround;
    let moveKey = kind;
    if (kind === 'light') moveKey = airborne ? 'airLight' : (this.crouching ? 'crouchLight' : 'light');
    if (kind === 'heavy') moveKey = airborne ? 'airHeavy' : 'heavy';
    if (kind === 'special') {
      if (this.meter < SPECIAL_COST) return false;
      this.meter -= SPECIAL_COST;
      moveKey = 'special';
      sfx.specialCharge();
      if (this.def.specialKind === 'fireball') {
        // Ember steps in with a short flame dash, then looses the dart.
        this.vx = this.facing * 520;
        projectiles.push(makeProjectile(this, 'fireball'));
        sfx.fireball();
      } else {
        // Tide rises into the uppercut and throws a wide water wave.
        if (this.onGround) this.vy = -760;
        projectiles.push(makeProjectile(this, 'wave'));
        sfx.splash();
      }
    } else if (kind === 'heavy') {
      sfx.heavyWhoosh();
    } else {
      sfx.whoosh();
    }
    this.state = 'attack';
    this.stateT = 0;
    this.move = moveKey;
    this.moveHitDone = false;
    return true;
  }

  // Apply one landed hit. Returns 'hit' | 'block' | 'ko'.
  takeHit(moveKey, attacker) {
    const mv = MOVES[moveKey];
    const raw = Math.round(mv.damage * attacker.def.power);
    const wasBlocking = this.blocking && this.onGround;
    const damage = wasBlocking ? mv.chip : raw;
    this.hp = Math.max(0, this.hp - damage);
    this.flashT = 0.12;
    const knock = (mv.knock / this.def.weight) * (this.x < attacker.x ? -1 : 1);
    if (wasBlocking) {
      this.state = 'blockstun';
      this.stateT = 0;
      this.move = null;
      this.vx = knock * 0.45;
      sfx.block();
      return 'block';
    }
    this.vx = knock;
    if (moveKey === 'heavy' || moveKey === 'special' || moveKey === 'airHeavy') {
      this.vy = Math.min(this.vy, -260); // heavy blows pop the victim up a touch
    }
    attacker.combo += 1;
    attacker.comboT = 0.95;
    attacker.meter = Math.min(METER_MAX, attacker.meter + mv.meter);
    this.meter = Math.min(METER_MAX, this.meter + 4); // victims gain a little too
    if (this.hp <= 0) {
      this.state = 'down';
      this.stateT = 0;
      this.move = null;
      sfx.ko();
      return 'ko';
    }
    this.state = 'hitstun';
    this.stateT = 0;
    this.move = null;
    if (moveKey === 'light' || moveKey === 'crouchLight' || moveKey === 'airLight') sfx.punch();
    else sfx.heavyHit();
    return 'hit';
  }

  update(dt, pad, opponent, fx) {
    this.stateT += dt;
    this.flashT = Math.max(0, this.flashT - dt);
    if (this.ghostHp > this.hp) this.ghostHp = Math.max(this.hp, this.ghostHp - dt * 26);
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
    }
    // Face the opponent whenever we are free to act on the ground.
    if (!this.busy && this.onGround && this.state !== 'down') {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }
    this.crouching = false;
    this.blocking = false;

    switch (this.state) {
      case 'hitstun': {
        const mv = this.lastHitMove ? MOVES[this.lastHitMove] : null;
        const stun = mv ? mv.stun : 0.24;
        if (this.stateT >= stun && this.onGround) { this.state = 'idle'; this.stateT = 0; }
        break;
      }
      case 'blockstun':
        if (this.stateT >= 0.16) { this.state = 'idle'; this.stateT = 0; }
        break;
      case 'down':
        this.vx *= 0.86;
        break;
      case 'win':
        break;
      case 'attack': {
        const mv = MOVES[this.move];
        const total = mv.startup + mv.active + mv.recovery;
        // Flame dash friction: Ember's special lunge settles quickly.
        if (this.move === 'special' && this.def.specialKind === 'fireball') this.vx *= 0.9;
        if (this.stateT >= total) {
          this.state = this.onGround ? 'idle' : 'air';
          this.stateT = 0;
          this.move = null;
        }
        break;
      }
      default: {
        // Free to act: read the pad.
        if (pad.crouch && this.onGround) {
          this.crouching = true;
          this.blocking = true; // crouch key doubles as block, per the brief
          this.state = 'crouch';
          this.vx *= 0.6;
        } else if (!this.onGround) {
          this.state = 'air';
          // Air drift.
          this.vx += pad.move * 26;
          const cap = this.def.walk * 1.05;
          this.vx = Math.max(-cap, Math.min(cap, this.vx));
        } else {
          this.state = pad.move !== 0 ? 'walk' : 'idle';
          const speed = pad.forward ? this.def.walk : this.def.backWalk;
          this.vx = pad.move * speed;
        }
        if (pad.jump && this.onGround && !pad.crouch) {
          this.vy = -this.def.jumpV;
          this.y -= 2;
          this.state = 'air';
          sfx.jump();
        }
        if (pad.light) this.startAttack('light', fx.projectiles);
        else if (pad.heavy) this.startAttack('heavy', fx.projectiles);
        else if (pad.special) this.startAttack('special', fx.projectiles);
        break;
      }
    }

    // Physics.
    if (!this.onGround || this.vy < 0) {
      this.vy += GRAVITY * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y >= FLOOR_Y) {
      if (this.state === 'air' && this.vy > 320) sfx.land();
      this.y = FLOOR_Y;
      this.vy = 0;
      if (this.state === 'air') this.state = 'idle';
    }
    // Ground friction when no input drives the fighter.
    if (this.onGround && this.state !== 'walk' && this.state !== 'attack') {
      this.vx *= Math.pow(0.0001, dt); // fast settle
      if (Math.abs(this.vx) < 4) this.vx = 0;
    }
    this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.x));

    // Push the fighters apart so their body boxes never overlap.
    const minGap = (this.def.width + opponent.def.width) / 2 + 4;
    const dx = opponent.x - this.x;
    if (Math.abs(dx) < minGap && Math.abs(opponent.y - this.y) < 120) {
      const push = (minGap - Math.abs(dx)) / 2 * Math.sign(dx || 1);
      this.x -= push;
      opponent.x += push;
      opponent.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, opponent.x));
      this.x = Math.max(STAGE_LEFT, Math.min(STAGE_RIGHT, this.x));
    }
  }
}

function makeProjectile(owner, kind) {
  const isFire = kind === 'fireball';
  return {
    id: nextProjectileId++,
    kind,
    owner,
    x: owner.x + owner.facing * (owner.def.width / 2 + 18),
    y: isFire ? owner.y - 104 : owner.y - 88,
    vx: owner.facing * (isFire ? 640 : 430),
    radius: isFire ? 17 : 26,
    life: isFire ? 1.15 : 0.95,
    hitDone: false,
  };
}

// Advance projectiles; on contact, resolve them as special-move hits.
export function updateProjectiles(dt, projectiles, fighters, fx) {
  for (const p of projectiles) {
    p.life -= dt;
    p.x += p.vx * dt;
    if (p.kind === 'wave') p.y -= dt * 26; // the wave climbs a little
    spawnTrail(p, fx);
    const target = fighters.find((f) => f !== p.owner);
    if (target && !p.hitDone) {
      const b = target.bodyBox();
      if (p.x + p.radius > b.left && p.x - p.radius < b.right
        && p.y + p.radius > b.top && p.y - p.radius < b.bottom) {
        p.hitDone = true;
        p.life = 0;
        target.lastHitMove = 'special';
        const result = target.takeHit('special', p.owner);
        fx.onHit(p.owner, target, 'special', p.x, p.y, result);
      }
    }
  }
  for (let i = projectiles.length - 1; i >= 0; i--) {
    if (projectiles[i].life <= 0 || projectiles[i].x < 20 || projectiles[i].x > 1260) {
      projectiles.splice(i, 1);
    }
  }
}

function spawnTrail(p, fx) {
  fx.particles.push({
    x: p.x - Math.sign(p.vx) * p.radius * 0.7,
    y: p.y + (Math.random() - 0.5) * 12,
    vx: -p.vx * 0.12,
    vy: (Math.random() - 0.5) * 40,
    life: 0.28, maxLife: 0.28, size: p.kind === 'fireball' ? 7 : 9,
    colour: p.kind === 'fireball' ? '#ffb03a' : '#7fe7ff',
  });
}

// Melee resolution: if an active attack box overlaps the opponent's body and
// this swing has not landed yet, apply it once.
export function resolveMelee(attacker, defender, fx) {
  if (attacker.moveHitDone) return;
  const box = attacker.attackBox();
  if (!box) return;
  const b = defender.bodyBox();
  const overlap = box.left < b.right && box.right > b.left
    && box.top < b.bottom && box.bottom > b.top;
  if (!overlap) return;
  attacker.moveHitDone = true;
  defender.lastHitMove = attacker.move;
  const hitX = (Math.max(box.left, b.left) + Math.min(box.right, b.right)) / 2;
  const hitY = (Math.max(box.top, b.top) + Math.min(box.bottom, b.bottom)) / 2;
  const result = defender.takeHit(attacker.move, attacker);
  fx.onHit(attacker, defender, attacker.move, hitX, hitY, result);
}
