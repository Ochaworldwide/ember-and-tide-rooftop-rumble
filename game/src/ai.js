// ai.js — the single-player opponent. It produces the same pad shape the
// keyboard code produces, so the fighter cannot tell the difference.
// Behaviour: close the distance, strike when in range (light often, heavy
// sometimes), back off or block when the player attacks, jump in now and
// then, and fire the special whenever the meter is full. `level` (the round
// number) shortens reaction time and raises aggression.

import { emptyPad } from './input.js';
import { MOVES, SPECIAL_COST } from './config.js';

export class AiController {
  constructor() {
    this.thinkT = 0;
    this.plan = 'approach';
    this.planT = 0;
    this.blockT = 0;
    this.level = 1;
  }

  reset(level) {
    this.level = level;
    this.thinkT = 0;
    this.plan = 'approach';
    this.planT = 0;
    this.blockT = 0;
  }

  update(dt, me, foe) {
    const pad = emptyPad();
    const dist = Math.abs(foe.x - me.x);
    const toward = foe.x >= me.x ? 1 : -1;
    const reaction = Math.max(0.06, 0.22 - this.level * 0.05);
    const aggression = 0.55 + this.level * 0.16;

    this.thinkT -= dt;
    this.planT -= dt;
    if (this.blockT > 0) this.blockT -= dt;

    // React to an incoming attack: block if it is about to become active.
    if (foe.state === 'attack' && foe.move && dist < MOVES[foe.move].range + 90) {
      if (Math.random() < 0.35 + this.level * 0.14) this.blockT = 0.3;
    }
    if (this.blockT > 0) {
      pad.crouch = true;
      pad.block = true;
      return pad;
    }

    if (this.thinkT <= 0) {
      this.thinkT = reaction + Math.random() * 0.12;
      if (me.meter >= SPECIAL_COST && dist < 300) this.plan = 'special';
      else if (dist > 340) this.plan = Math.random() < 0.18 ? 'jumpIn' : 'approach';
      else if (dist > MOVES.heavy.range + 46) this.plan = Math.random() < 0.75 ? 'approach' : 'jumpIn';
      else if (dist > MOVES.light.range + 30) this.plan = Math.random() < aggression ? 'strike' : 'approach';
      else this.plan = Math.random() < aggression ? 'strike' : (Math.random() < 0.4 ? 'retreat' : 'strike');
      this.planT = 0.4 + Math.random() * 0.4;
    }

    switch (this.plan) {
      case 'approach':
        pad.move = toward;
        pad.forward = true;
        break;
      case 'retreat':
        pad.move = -toward;
        if (this.planT <= 0) this.plan = 'approach';
        break;
      case 'jumpIn':
        pad.move = toward;
        pad.forward = true;
        if (me.onGround && this.planT > 0.3) pad.jump = true;
        if (!me.onGround && dist < 130) pad.heavy = true;
        if (this.planT <= 0) this.plan = 'strike';
        break;
      case 'special':
        pad.special = true;
        this.plan = 'approach';
        break;
      case 'strike': {
        pad.move = 0;
        if (dist <= MOVES.light.range + 26) {
          const roll = Math.random();
          if (roll < 0.52) pad.light = true;
          else if (roll < 0.82) pad.heavy = true;
          else { pad.crouch = true; pad.light = true; }
        } else if (dist <= MOVES.heavy.range + 44) {
          pad.heavy = Math.random() < 0.7;
          if (!pad.heavy) pad.move = toward;
        } else {
          pad.move = toward;
          pad.forward = true;
        }
        this.plan = 'approach';
        this.thinkT = Math.min(this.thinkT, 0.14);
        break;
      }
      default:
        pad.move = toward;
        break;
    }
    return pad;
  }
}
