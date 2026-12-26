# `@automovie/render`

Render draws compiled scenes with Three.js. It defines the subjects, views, guide passes and capture requests shared by the [interactive viewer](../viewer/README.md) and the [production host](../host/README.md). [Film](../film/README.md) supplies camera placement and timing. The host runs the browser and encoder and publishes files.

## Register a film

A subject is a named item that the inspector can display and the host can capture. This example exposes an empty 15-second film under the name `starter`.

```ts
import { AutoMovieRenderFilm } from "@automovie/render";

const starter = AutoMovieRenderFilm.empty({ durationSeconds: 15, fps: 30 });
export const subjects = AutoMovieRenderFilm.subjects({ starter });
```

The [production scaffold](../cli/scaffold/production/src/subjects.ts) registers its film list this way. Each mount creates its own scene. To capture the first frame of a new production, run the following command in its folder.

```powershell
pnpm run capture --subject starter --at 0
```

## Choose a pass

Use `beauty` for the film picture. The [capture request reference](docs/capture-requests.md#passes) lists settings, units and defaults for each pass.

| Question | Passes |
| --- | --- |
| Where are the objects and their surfaces? | `depth`, `position`, `normal`, `outline` |
| Which object or joint is this? | `mask`, `pose` |
| What does a surface contribute before lighting or compositing? | `albedo`, `graphics` |
| How do the lights reveal shape, and which way do triangles face? | `clay`, `faces` |

Relative depth maps each frame's nearest and farthest surfaces to the ends of the grey scale. Choose fixed linear or inverse bounds to keep a distance at the same grey across frames. For pose hints, choose a landmark set that the rig supplies. The capture lists moving bodies missing the requested set.

The [inspection guide](docs/instrument.md) describes views, selections and marks. A draw scene can add passes through `passes`.

## Export a performance

`AutoMovieRenderExport.writePerformance` writes a [staged performance](../exchange/docs/export.md#write-a-staged-performance) with its subjects. Use `prepareStaged` to bind one body, `prepareOptics` for camera and light tracks or `prepareProduction` for a timeline. Keep the playback revision fixed while [exchange](../exchange/README.md) converts the prepared clips to glTF or GLB.

The [package root](src/index.ts) also exports drawing sessions, capture records, audio, captions, timing and delivery operations.
