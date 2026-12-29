# Assign inspector changes

Use the same Render code for drawing and measuring scenes in the inspector and in captures.

| Owner | Responsibility |
| --- | --- |
| `@automovie/compiler` and `@automovie/film` | Evaluate scenes, determine film time, loop wraps and frame steps, and place audio cues and loops. |
| `@automovie/render` | Prepare views and passes, draw film incrementally, measure scenes, resolve selections and group diagnostics into episodes. |

Limit model edits to numerical face and body parameters. Exclude general 3D editing and controls or corrections specific to one scene.

## Playback faults

If a scene plays incorrectly in both the inspector and capture, fix the declaration, Compiler or Render. If only the inspector fails, correct its clock or placement for all scenes.

## Dependencies

Access Compiler and Film only through `@automovie/compiler`. Never share a module-level compiler instance across mounts.

Add missing playback calculations to Compiler for all callers or report them to its owner. Never implement them in Viewer.

Keep `three`, `react` and `react-dom` as peer dependencies so a production loads one copy of each.

Exclude `node:` imports from shipped code.
