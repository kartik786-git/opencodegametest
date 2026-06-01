# War Train — Roblox Hero Defender

A browser-based third-person wave shooter built with **Three.js** (WebGL). Everything is procedurally generated — no external assets, no build tools, no game engine.

---

## Quick Start

```
Open wartrain/index.html in a browser that supports ES Modules + WebGL.
No server or build step required.
```

**Controls:** WASD (move), Mouse (look), LMB (shoot AK-47), E (sword combo), Q (throwing knives), R (reload), Shift+Space (dodge roll).

---

## Project Structure

```
wartrain/
├── index.html          # Entry point: HTML shell, HUD, import map for Three.js CDN
├── style.css           # All CSS: HUD, overlays, game-over, damage flash
└── js/
    ├── main.js         # Game orchestrator: input, player, camera, game loop, pickups
    ├── weapons.js      # WeaponSystem: AK-47, Tenjiro Flux sword combo, throwing knives
    ├── enemies.js      # EnemyManager + Enemy: wave spawning, AI states, death/ragdoll
    ├── environment.js  # Environment: ground, train set piece, cover system, decor, skybox
    ├── effects.js      # EffectsSystem: particles, trails, screen shake, hit-stop, fire, grass
    ├── audio.js        # AudioSystem: Web Audio API procedural sound synthesis
    └── utils.js        # Math helpers, mesh builders, collision utilities
```

**Architecture:** Flat modular — a central `Game` class (main.js) owns all subsystems. Each subsystem receives `scene`, `player`, and effect/audio references at construction.

---

## Features Checklist

### Player & Movement
- [ ] Third-person camera with mouse-look (pointer lock, orbital, lerp smoothing)
- [ ] WASD movement relative to camera direction (8 units/sec)
- [ ] Ground snapping (player locked to y=0.3)
- [ ] Dodge roll (Shift+Space, 0.5s duration, 2s cooldown, directional, invulnerability frames)
- [ ] Procedural humanoid player model (head, torso, arms with shoulders/elbows/hands, legs with knees/shoes, eyes, pupils, hair)
- [ ] Walk animation (sine-based arm/leg swing) + idle breathing
- [ ] In-air spinning barrel-roll visual during dodge

### Combat — AK-47
- [ ] Full-auto fire (0.12s interval) + semi-auto on click
- [ ] 30-round magazine, 120 reserve ammo
- [ ] 2-second reload (press R, "..." on HUD)
- [ ] Auto-aim assist (cone-based, 1 radian, 30 units range)
- [ ] Damage: 15 per hit
- [ ] Muzzle flash (yellow plane + glow)
- [ ] Tracers (yellow line from muzzle to hit point)
- [ ] Bullet impact effects (dust + sparks on environment, blood on enemies)
- [ ] Hit detection: angle cone vs enemies + AABB raycast vs cover
- [ ] Empty magazine auto-reloads

### Combat — Tenjiro Flux (Sword Combo)
- [ ] 6-phase combo sequence (press E to activate, E to advance each phase)
- [ ] Phase 1-4: Horizontal slash arcs, 20-40 damage, 3-4 range
- [ ] Phase 5: Helicopter spin (jumping 360° spin, 15 dmg every 0.12s for 1s, 3.5m jump)
- [ ] Phase 6: Finisher slam (60 damage, 5 range, huge shake + hit stop + "FINISHER HIT" text)
- [ ] Combo timing window: 0.4s between phases
- [ ] Procedural sword trails (Catmull-Rom curve ribbons, additive blending)
- [ ] Hit rings (expanding ring effects) + slash arc meshes
- [ ] Pushback on finisher (knocks enemies back with force scaling)
- [ ] Hit stop (brief 0.15s time-freeze on finisher)

### Combat — Throwing Knives
- [ ] 5 knives stock, press Q to throw
- [ ] Homing: auto-targets nearest enemy, dynamic in-flight re-acquisition
- [ ] 40 damage per hit
- [ ] 0.8s cooldown between throws
- [ ] Spinning flight animation
- [ ] Procedural knife mesh (metal blade + wood handle)

### Enemy System
- [ ] Wave-based spawning (first wave after 1s initial delay)
- [ ] Wave scaling: enemies/wave = `min(4 + wave * 3, 25)`
- [ ] Spawn interval: `max(0.25, 0.8 - wave * 0.04)` seconds
- [ ] Stats scale: HP = `50 + wave * 10`, Speed = `4 + wave * 0.2`
- [ ] Spawn positions: random angles at 18-25 unit radius
- [ ] 3-state AI: Chase (<20u), Attack (<2u, 1.5s interval), Wander (>20u)
- [ ] Enemy damage: `10 + wave * 2` per attack
- [ ] Hit reaction: white flash + orange emissive, 80ms stagger
- [ ] Death: splits into two ragdoll halves with physics + fade (3s lifetime)
- [ ] Death effects: explosion, dust, blood particles, screen shake
- [ ] Procedural enemy model: blocky humanoid (torso, head+helmet, arms, legs)

### Wave System
- [ ] Wave announcements ("WAVE N" with enemy count subtext, scale-in animation)
- [ ] Train horn sound on wave start
- [ ] 3s delay between waves
- [ ] Enemy count shown on HUD
- [ ] Automatic progression when all enemies dead

### Health System
- [ ] Player: 100 max HP
- [ ] Health bar (gradient red→green, 180px) + numeric readout
- [ ] Damage flash overlay (radial red vignette on hit)
- [ ] Damage numbers (floating "-X" sprites above enemies)
- [ ] Health pickups (+25 HP, green box with white cross, 15s respawn)

### Pickup System
- [ ] Health pickups (green, +25 HP)
- [ ] Ammo pickups (orange crate with band, +3 knives + 15 AK ammo)
- [ ] 2 simultaneous pickups on map, 15s respawn
- [ ] Emissive glow materials for visibility
- [ ] Auto-collection on 2-unit radius overlap

### Environment & Arena
- [ ] 80x80 ground plane with procedural height displacement
- [ ] 6 bomb craters with rim geometry
- [ ] Train set piece: steam locomotive + 3 cargo cars + tracks + ties
- [ ] Train animation: subtle rocking + smoke particles + pulsing headlight
- [ ] Cover system: 12 destructible objects (sandbags 50HP, crates 30HP, barriers 80HP, walls 100HP, oil barrels 40HP)
- [ ] Cover destruction: AABB raycast collision, spawns 6 physics debris pieces
- [ ] 15 debris piles, 8 barbed-wire fence posts with wire strands, 30 small debris pieces
- [ ] 4 burning oil barrels with fire cones, glow spheres, point lights
- [ ] 200 swaying grass blades, 40 ambient dust particles
- [ ] Night sky: dark skybox, 400 stars, moon + moon glow + clouds
- [ ] Three-point lighting (ambient blue, directional warm, cool fill, orange rim)
- [ ] Exponential fog (30-70 units), PCF Soft shadow maps (2048×2048)

### Visual Effects
- [ ] Screen shake (configurable intensity/duration on camera)
- [ ] Hit stop (pauses all updates for a duration)
- [ ] Blood particles (red spheres, random velocity, fade)
- [ ] Explosion effects (multi-colored burst + expanding flash sphere)
- [ ] Dust puffs + smoke puffs (tan/gray particles)
- [ ] Muzzle flash (billboard plane + glow sphere, 60ms)
- [ ] Tracers (line + impact glow)
- [ ] Damage numbers (canvas sprites, upward float + opacity fade)
- [ ] Impact sparks (bright yellow), bullet impacts (gray + dust)
- [ ] Enemy death particles (brown/orange burst)
- [ ] Fire flicker (flame scale + light intensity oscillation)
- [ ] Grass sway (wind-like oscillation)
- [ ] Ragdoll split physics (velocity, gravity, ground bounce, fade)
- [ ] Expanding hit rings + slash arc meshes

### Audio (Procedural — Web Audio API, no files)
- [ ] Gunfire (bandpass-filtered noise burst)
- [ ] Sword swish (sweeping bandpass noise)
- [ ] Sword hit (lowpass noise + square-wave thud)
- [ ] Knife throw (rising bandpass)
- [ ] Explosion (lowpass sweep noise)
- [ ] Hit marker (two ascending sine tones)
- [ ] Pickup (ascending arpeggio C5→E5→G5)
- [ ] Damage (lowpass noise burst)
- [ ] Dodge roll (sweeping bandpass)
- [ ] Enemy death (descending lowpass noise)
- [ ] Wave horn (three sawtooth notes in chord)
- [ ] Ambiance (random low-frequency noise loops)
- [ ] Master volume 0.3, AudioContext auto-resume, graceful fallback

### UI / HUD
- [ ] Crosshair ("+" centered on screen)
- [ ] Wave info (WAVE N, top-center)
- [ ] Score display (SCORE: N, green, top-center)
- [ ] Enemy count (ENEMIES: N, red, top-center)
- [ ] Health bar (gradient fill) + numeric HP readout
- [ ] Weapon display (name + magazine/reserve ammo)
- [ ] Knife icon + count
- [ ] Controls hint (WASD/Mouse/LMB/E/Q/Shift+Space)
- [ ] Wave announcement (large centered text, scale-in animation)
- [ ] Finisher text ("FINISHER HIT" floating)
- [ ] Game Over overlay (dark backdrop, waves survived, final score, PLAY AGAIN button)
- [ ] Semi-transparent dark HUD bars with backdrop blur, zero pointer events

### Game Flow
- [ ] Initialization: all systems set up, player at origin
- [ ] After 1s delay, Wave 1 begins
- [ ] Enemies spawn in waves with increasing difficulty
- [ ] Death → Game Over overlay with stats → PLAY AGAIN (full state reset)
- [ ] Full restart cleans up all meshes, geometries, materials, intervals

### Scoring
- [ ] +50 per kill (+10 per wave level)
- [ ] +wave × 100 per wave completion
- [ ] Displayed on HUD and game-over screen

---

## Dependencies

| Dependency | Version | Source |
|---|---|---|
| Three.js | 0.163.0 | `https://cdn.jsdelivr.net/npm/three@0.163.0/build/three.module.js` |

Imported via ES Module Import Map in `index.html`. No package.json, no build tools, no bundlers, no Node.js.

---

## Rebuilding This Game Elsewhere

To port to another engine (Unity, Godot, Unreal, custom engine):

1. **Player Controller** — Third-person camera orbit, WASD-relative movement, ground clamping, dodge roll with i-frames
2. **Weapons** — AK-47 (auto-fire, magazine/reload, auto-aim cone), sword combo (phase state machine, timing windows), throwing knives (homing projectiles)
3. **Enemy AI** — 3-state FSM (chase/attack/wander), wave-based spawning with scaling stats
4. **Pickups** — Health/ammo crates, random spawn, radius collection, timed respawn
5. **Destructible Cover** — HP per object, AABB collision, physics debris on destruction
6. **Health/Damage** — Player HP, damage flash, floating numbers, enemy hit reactions
7. **Wave System** — Timed progression, announcements, scaling difficulty curve
8. **Visual Effects** — Particle system (blood, dust, sparks, explosions), screen shake, hit stop, trails
9. **Audio** — Procedural generation or replacement sound effects for each event
10. **Environment** — Ground plane, train set piece, skybox, lighting, fog, shadows, decorative elements
