# @automovie/render

Draws AutoMovie films with three.js and plans their stills and video exports. It reaches pages, files and processes only through hosts, which `@automovie/viewer` and the `automovie` CLI provide.

## Register films

A film is an `IAutoMovieRenderFilm`: its duration, frame rate, raster and a `create` that returns a three.js scene, a camera and `seek(seconds)`. Register films by name with `AutoMovieRenderFilm.subjects`, so the inspector, captures and exports draw the same subjects.

```ts
import {
  AutoMovieRenderFilm,
  type IAutoMovieRenderFilm,
} from "@automovie/render";

const starter: IAutoMovieRenderFilm = AutoMovieRenderFilm.empty({
  durationSeconds: 15,
  fps: 30,
});

export const subjects = AutoMovieRenderFilm.subjects({ starter });
```

The `automovie capture` and `automovie render` commands import `subjects` from the file `--module` names, such as `src/subjects.ts`. Build scenes with the `three` version `@automovie/render` depends on.

## Entry points

| Entry | Use |
| --- | --- |
| `AutoMovieRenderFilm.subjects` | Register films by name for every host |
| `AutoMovieRenderFilm.empty` | Start a film with no scene objects |
| `AutoMovieRenderSceneLayout.buildModel` | Build a model's three.js object |
| `AutoMovieRenderHumanPolygon.build` | Draw a skeleton as the polygon man |
| `AutoMovieRenderDraw.installAutoMovieDraw` | Install the draw-only page |
| `AutoMovieRenderCapture.plan`, `run` | Plan, draw and record stills |
| `AutoMovieRenderVideo.renderDrawnVideo` | Draw and encode a video |
| `AutoMovieRenderInspectionRequest.parseRequest` | Read an inspection request |

The inspector address and the CLI share the [capture request keys](https://github.com/samchon/automovie/blob/master/packages/render/docs/capture-requests.md).
