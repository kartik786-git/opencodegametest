# Graph Report - .  (2026-06-01)

## Corpus Check
- Corpus is ~8,138 words - fits in a single context window. You may not need a graph.

## Summary
- 154 nodes · 267 edges · 14 communities (6 shown, 8 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.78)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Game Loop Core|Game Loop Core]]
- [[_COMMUNITY_Visual Effects|Visual Effects]]
- [[_COMMUNITY_Audio System|Audio System]]
- [[_COMMUNITY_Weapon System|Weapon System]]
- [[_COMMUNITY_Module Dependencies|Module Dependencies]]
- [[_COMMUNITY_Enemy System|Enemy System]]
- [[_COMMUNITY_Environment Level|Environment Level]]
- [[_COMMUNITY_Architecture Overview|Architecture Overview]]
- [[_COMMUNITY_OpenCode Integration|OpenCode Integration]]
- [[_COMMUNITY_Config Schema|Config Schema]]
- [[_COMMUNITY_Package Dependencies|Package Dependencies]]
- [[_COMMUNITY_HTML Entry Point|HTML Entry Point]]
- [[_COMMUNITY_Utility Helpers|Utility Helpers]]

## God Nodes (most connected - your core abstractions)
1. `Game` - 26 edges
2. `rand()` - 22 edges
3. `AudioSystem` - 20 edges
4. `EffectsSystem` - 20 edges
5. `WeaponSystem` - 20 edges
6. `Environment` - 15 edges
7. `EnemyManager` - 11 edges
8. `distance()` - 7 edges
9. `Enemy` - 5 edges
10. `clamp()` - 5 edges

## Surprising Connections (you probably didn't know these)
- `Graphify OpenCode Plugin` --conceptually_related_to--> `Graphify Usage Guide`  [INFERRED]
  .opencode/plugins/graphify.js → AGENTS.md
- `Audio System` --semantically_similar_to--> `Effects System`  [INFERRED] [semantically similar]
  wartrain/js/audio.js → wartrain/js/effects.js
- `OpenCode Configuration` --conceptually_related_to--> `OpenCode Plugin Dependencies`  [INFERRED]
  .opencode/opencode.json → .opencode/package.json
- `OpenCode Plugin Dependencies` --conceptually_related_to--> `Graphify OpenCode Plugin`  [INFERRED]
  .opencode/package.json → .opencode/plugins/graphify.js
- `Game Orchestrator` --calls--> `Environment / Level`  [EXTRACTED]
  wartrain/js/main.js → wartrain/js/environment.js

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Combat Hit Detection and Feedback Flow** — Game, WeaponSystem, Environment, Enemy, EffectsSystem, AudioSystem [EXTRACTED 1.00]
- **Enemy Lifecycle Cross-System Feedback** — EnemyManager, Enemy, EffectsSystem, AudioSystem [EXTRACTED 1.00]
- **Game System Initialization Dependency Chain** — Game, AudioSystem, EffectsSystem, Environment, WeaponSystem, EnemyManager [EXTRACTED 1.00]

## Communities (14 total, 8 thin omitted)

### Community 1 - "Visual Effects"
Cohesion: 0.13
Nodes (3): EffectsSystem, lerp(), rand()

### Community 4 - "Module Dependencies"
Cohesion: 0.20
Nodes (7): clamp(), lerp(), makeBlock(), makeEnemyBody(), makePlayerBody(), randInt(), vec3lerp()

### Community 5 - "Enemy System"
Cohesion: 0.20
Nodes (3): Enemy, EnemyManager, distance()

### Community 7 - "Architecture Overview"
Cohesion: 0.67
Nodes (7): Audio System, Effects System, Enemy Entity, Enemy Manager, Environment / Level, Game Orchestrator, Weapon System

### Community 8 - "OpenCode Integration"
Cohesion: 0.67
Nodes (4): Graphify OpenCode Plugin, Graphify Usage Guide, OpenCode Configuration, OpenCode Plugin Dependencies

## Knowledge Gaps
- **7 isolated node(s):** `$schema`, `plugin`, `@opencode-ai/plugin`, `Graphify Usage Guide`, `War Train HTML Entry` (+2 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **8 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `Game` connect `Game Loop Core` to `Module Dependencies`?**
  _High betweenness centrality (0.238) - this node is a cross-community bridge._
- **Why does `AudioSystem` connect `Audio System` to `Module Dependencies`?**
  _High betweenness centrality (0.185) - this node is a cross-community bridge._
- **Why does `WeaponSystem` connect `Weapon System` to `Module Dependencies`?**
  _High betweenness centrality (0.178) - this node is a cross-community bridge._
- **What connects `$schema`, `plugin`, `@opencode-ai/plugin` to the rest of the system?**
  _7 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Game Loop Core` be split into smaller, more focused modules?**
  _Cohesion score 0.13105413105413105 - nodes in this community are weakly interconnected._
- **Should `Visual Effects` be split into smaller, more focused modules?**
  _Cohesion score 0.1341991341991342 - nodes in this community are weakly interconnected._
- **Should `Weapon System` be split into smaller, more focused modules?**
  _Cohesion score 0.14619883040935672 - nodes in this community are weakly interconnected._