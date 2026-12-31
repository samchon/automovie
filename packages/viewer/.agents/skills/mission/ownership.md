# Assign inspector changes

Use the same Render code for drawing and measuring scenes in the inspector and in captures.

| Owner | Responsibility |
| --- | --- |
| `@automovie/compiler` | Scene evaluation and SDK playback plans |
| `@automovie/film` | Film time, loop wraps, frame steps and audio cue and loop placement |
| `@automovie/render` | Views, passes, incremental film drawing, scene measurement, selections and diagnostic episode grouping |

Limit model edits to numerical face and body parameters. Exclude general 3D editing and controls or corrections specific to one scene.

## Playback faults

For shared pictures, compare the inspector and capture at the same sample with the same inputs and [explicit collision coverage](../../../../render/.agents/skills/mission/inspection.md#one-request-one-picture). Trace the first difference through the declaration, playback plan, clock, placement and drawing.

For sound, trace the playback plan through the transport clock and [Web Audio scheduling](../playback/audio.md). Listen in the inspector during authorized playback checks; never judge sound from silent captures.

Report the cause at its owner. When repairs are in scope, correct it for all affected scenes.

## Dependencies

Access Compiler and Film only through `@automovie/compiler`. Never share a module-level compiler instance across mounts.

Request missing playback calculations from their domain owner through the SDK. Never implement them in Viewer.

Keep `three`, `react` and `react-dom` as peer dependencies. Follow the [Node built-in restriction](../../../../../.agents/skills/development/implementation.md#determinism) in shipped code.
