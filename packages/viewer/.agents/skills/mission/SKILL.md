---
name: mission
description: Defines viewer ownership, exclusions, peer constraints, compiler delegation and inspection boundaries.
---

# Viewer mission

`@automovie/viewer` owns the interactive inspector: its controls, the canvas mount, the transport and Web Audio scheduling over compiler playback plans.

## Ownership and exclusions

| Owner | What belongs to it instead |
| --- | --- |
| `@automovie/render` | Views, passes, incremental film drawing, diagnostic episode reduction, scene measurements and selections |
| `@automovie/compiler`, `@automovie/film` | Film time, loop wraps, frame stepping, audio cue and loop placement and scene evaluation |

Keeping drawing and measurements in `@automovie/render` guarantees that the viewer and capture draw and report the same scene.

## Boundaries and targets

- Import the compiler SDK only from `@automovie/compiler`. When the compiler lacks a calculation, such as a cue time or loop wrap, add it there in general form or report it to its owner. Never compute it here, and keep no module-level compiler instance across mounts.
- Never add a control or correction for one scene. When a scene plays wrongly in both the viewer and a capture, fix its declaration, compiler or render. When only the viewer plays it wrongly, correct its clock or placement for every scene.
- Edit numerical face and body parameters only. General 3D editing is out of scope.
- Keep `three`, React and React DOM as peers so a production holds one copy of each. Import no `node:` module in shipped source.
- Distinguish unit-tested clock, transport and cleanup logic from interactive browser behavior: no test or CI job covers a React panel, WebGL drawing or audible sound. Inspect any changed panel or drawing under [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md) in an inspector page served by a production or a package's `inspect` script, or report it as unverified.

Apply clock, audio scheduling, pending-work coalescing and release rules under [Playback](../playback/SKILL.md).
