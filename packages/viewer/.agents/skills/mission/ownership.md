# Assign inspector changes

Use the same Render code for drawing and measuring scenes in the inspector and in captures.

| Owner | Responsibility |
| --- | --- |
| `@automovie/compiler` | Coordinate scene evaluation and expose playback plans through the SDK. |
| `@automovie/film` | Determine film time, loop wraps and frame steps, and place audio cues and loops. |
| `@automovie/render` | Prepare views and passes, draw film incrementally, measure scenes, resolve selections and group diagnostics into episodes. |

Limit model edits to numerical face and body parameters. Exclude general 3D editing and controls or corrections specific to one scene.

## Playback faults

For shared pictures, compare the inspector and capture at the same sample with the same inputs and [explicit collision coverage](../../../../render/docs/instrument.md#one-request-one-picture). Trace the first difference through the declaration, playback plan, clock, placement and drawing.

For sound, trace the playback plan through the transport clock and [Web Audio scheduling](../playback/audio.md). During authorized playback checks, listen in the inspector. Never judge sound from silent captures.

Report the cause at its owner. When repairs are in scope, correct it for all affected scenes.

## Dependencies

Access Compiler and Film only through `@automovie/compiler`. Never share a module-level compiler instance across mounts.

Request missing playback calculations from their domain owner through the SDK. Never implement them in Viewer.

Keep `three`, `react` and `react-dom` as peer dependencies so a production loads one copy of each.

Exclude `node:` imports from shipped code.
