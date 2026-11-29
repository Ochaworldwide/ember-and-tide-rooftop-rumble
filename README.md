# Ember & Tide: Rooftop Rumble

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Ochaworldwide/ember-and-tide-rooftop-rumble/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Ochaworldwide/ember-and-tide-rooftop-rumble/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An entry to make.fun's [Make the best two-player fighting game](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) bounty.

An original two-player fighting game for a desktop browser. At sunset on a
rooftop dojo above the harbour, **EMBER** — fast, light, all spark — faces
**TIDE** — slow, heavy, immovable as the sea wall. Fight one-on-one against
the AI, or share one keyboard with a friend. Best of three rounds, sixty
seconds a round, specials that cost meter, and a dojo banner over it all.

Everything is drawn with plain Canvas 2D and every sound is synthesized with
WebAudio. No libraries, no images, no audio files, no network requests: it
plays fully offline from its own static files.

## How to play

```
node serve.ts            # serves game/ on http://localhost:8080
```

then open <http://localhost:8080> in a desktop browser such as Chrome.
(Opening `game/index.html` through any static file server works too.)

On the title screen, click a mode or press **1** for one player against the
AI, or **2** for two players on one keyboard. Win a round by knocking your
opponent's health bar to zero, or by having more health left when the 60
second timer runs out. First fighter to win **2 rounds** wins the match.

## Controls

| Action | Player 1 · EMBER | Player 2 · TIDE |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch / block | S | ↓ |
| Light attack | F | K |
| Heavy attack | G | L |
| Special (costs 50 meter) | H | ; |

| Key | Effect |
| --- | --- |
| P or Esc | Pause / resume |
| M | Mute the synthesized sound |
| Enter or R | Rematch on the match-end screen |
| T | Back to the title screen after a match |

Light attacks are quick and short; heavy attacks reach further, hit harder
and take longer to recover. Attacks work in the air and while crouching (a
low sweep). Blocking (holding crouch/block) reduces a hit to chip damage.
Landing hits builds meter and a combo counter; at 50 meter a special is
ready — Ember's **Inferno Dart** flame-dashes into a fireball, Tide's
**Tidal Upper** rises into an uppercut with a wide water wave.

## Features

- Two genuinely different fighters: Ember is faster and lighter with a
  travelling fireball; Tide is slower, heavier, harder-hitting, with a
  rising uppercut special. Different walk speeds, jump heights, power and
  knockback weight.
- Full fighting-game combat: distinct move ranges shown as swoosh arcs,
  hit sparks, hit-stun, knockback, blocking with chip damage, crouch and
  air attacks, a metered special each, combo counters, hit-stop and a
  touch of screen shake on heavy blows.
- Best-of-three match structure with round intros ("ROUND 1 — FIGHT!"),
  round winner banners, a match-end screen and a rematch prompt.
- An AI opponent for one-player mode that approaches, strikes in range,
  blocks incoming attacks, jumps in and spends its meter — and gets
  sharper every round.
- An original sunset rooftop dojo: gradient sky and low sun, parallax
  rooftops and water towers, a dojo banner, swaying lanterns and a wooden
  deck with perspective planks.
- Synthesized WebAudio sound: whooshes, punches, blocks, splashes, fire,
  the round bell and a victory fanfare. No audio files.
- Deterministic screenshot scenes for the entry pictures:
  `game/index.html?shot=title|fight|clash|winner&seed=1` stages a frozen
  scene and sets `window.__shotReady` when it is rendered (see
  `shots.json`).

## How it is built

Plain ES modules under `game/src/`, no build step and no dependencies:

- `config.js` — fighter stats, move data (range / damage / timing), arena
  geometry and the palette
- `input.js` — keyboard and mouse state, per-player pad snapshots
- `audio.js` — the WebAudio synthesizer for every sound effect
- `fighters.js` — fighter physics, the combat state machine, projectiles
  and hit resolution
- `ai.js` — the single-player opponent
- `render.js` — the arena, fighters, effects, HUD and screens
- `main.js` — the game loop, rounds and match flow, screenshot scenes

`node main.ts` is the hand-in program (Node 22, standard library only): it
copies `game/` and `screenshots/` to the output directory and writes the
`dossier.json` summary there.

## Layout

- `main.ts` — the hand-in program
- `serve.ts` — a tiny local static server for `game/`
- `game/index.html` — the page; `game/src/` — the game as ES modules
- `screenshots/` — four real renders of the game running
- `vendor/makefun-game.ts` — the vendored make.fun dossier library, unchanged
