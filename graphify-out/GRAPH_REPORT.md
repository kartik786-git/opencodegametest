# Graph Report - .  (2026-06-01)

## Corpus Check
- 12 files · ~8,138 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 242 nodes · 394 edges · 17 communities (5 shown, 12 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 5 edges (avg confidence: 0.78)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Enemy AI Combat|Enemy AI Combat]]
- [[_COMMUNITY_Player Combat Actions|Player Combat Actions]]
- [[_COMMUNITY_Player Movement|Player Movement]]
- [[_COMMUNITY_Visual Effects|Visual Effects]]
- [[_COMMUNITY_Particle Systems|Particle Systems]]
- [[_COMMUNITY_Sword & Knife Combat|Sword & Knife Combat]]
- [[_COMMUNITY_Audio System|Audio System]]
- [[_COMMUNITY_Enemy Management|Enemy Management]]
- [[_COMMUNITY_Weapon Management|Weapon Management]]
- [[_COMMUNITY_Environment Building|Environment Building]]
- [[_COMMUNITY_Game Systems Overview|Game Systems Overview]]
- [[_COMMUNITY_OpenCode Config|OpenCode Config]]
- [[_COMMUNITY_Schema References|Schema References]]
- [[_COMMUNITY_Package Dependencies|Package Dependencies]]
- [[_COMMUNITY_Utility Helpers|Utility Helpers]]
- [[_COMMUNITY_HTML Entry Point|HTML Entry Point]]

## God Nodes (most connected - your core abstractions)
1. `Game` - 27 edges
2. `Game` - 26 edges
3. `rand()` - 22 edges
4. `EffectsSystem` - 22 edges
5. `WeaponSystem` - 21 edges
6. `AudioSystem` - 20 edges
7. `EffectsSystem` - 20 edges
8. `WeaponSystem` - 20 edges
9. `Environment` - 15 edges
10. `EnemyManager` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Graphify OpenCode Plugin` --conceptually_related_to--> `Graphify Usage Guide`  [INFERRED]
  .opencode/plugins/graphify.js → AGENTS.md
- `Audio System` --semantically_similar_to--> `Effects System`  [INFERRED] [semantically similar]
  wartrain/js/audio.js → wartrain/js/effects.js
- `OpenCode Configuration` --conceptually_related_to--> `OpenCode Plugin Dependencies`  [INFERRED]
  .opencode/opencode.json → .opencode/package.json
- `OpenCode Plugin Dependencies` --conceptually_related_to--> `Graphify OpenCode Plugin`  [INFERRED]
  .opencode/package.json → .opencode/plugins/graphify.js
- `Environment / Level` --calls--> `Game Orchestrator`  [EXTRACTED]
  wartrain/js/environment.js → wartrain/js/main.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Enemy Lifecycle Cross-System Feedback** — EnemyManager, Enemy, EffectsSystem, AudioSystem [EXTRACTED 1.00]
- **Combat Hit Detection and Feedback Flow** — Game, WeaponSystem, Environment, Enemy, EffectsSystem, AudioSystem [EXTRACTED 1.00]
- **Game System Initialization Dependency Chain** — Game, AudioSystem, EffectsSystem, Environment, WeaponSystem, EnemyManager [EXTRACTED 1.00]

## Communities (17 total, 12 thin omitted)

### Community 0 - "Enemy AI Combat"
Cohesion: 0.10
Nodes (10): Enemy, EnemyManager, clamp(), distance(), lerp(), makeBlock(), makeEnemyBody(), makePlayerBody() (+2 more)

### Community 4 - "Particle Systems"
Cohesion: 0.13
Nodes (3): EffectsSystem, lerp(), rand()

### Community 10 - "Game Systems Overview"
Cohesion: 0.67
Nodes (7): Audio System, Effects System, Enemy Entity, Enemy Manager, Environment / Level, Game Orchestrator, Weapon System

### Community 11 - "OpenCode Config"
Cohesion: 0.67
Nodes (4): Graphify OpenCode Plugin, Graphify Usage Guide, OpenCode Configuration, OpenCode Plugin Dependencies

## Knowledge Gaps
- **7 isolated node(s):** `$schema`, `plugin`, `@opencode-ai/plugin`, `Environment / Level`, `Utility Helpers` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **12 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Game` connect `Player Movement` to `Enemy AI Combat`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **Why does `AudioSystem` connect `Audio System` to `Enemy AI Combat`?**
  _High betweenness centrality (0.074) - this node is a cross-community bridge._
- **Why does `WeaponSystem` connect `Weapon Management` to `Enemy AI Combat`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **What connects `$schema`, `plugin`, `@opencode-ai/plugin` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Enemy AI Combat` be split into smaller, more focused modules?**
  _Cohesion score 0.10160427807486631 - nodes in this community are weakly interconnected._
- **Should `Player Combat Actions` be split into smaller, more focused modules?**
  _Cohesion score 0.12962962962962962 - nodes in this community are weakly interconnected._
- **Should `Player Movement` be split into smaller, more focused modules?**
  _Cohesion score 0.13105413105413105 - nodes in this community are weakly interconnected._