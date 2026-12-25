# `@automovie/render`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/render.svg)](https://www.npmjs.com/package/@automovie/render) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/render.svg)](https://www.npmjs.com/package/@automovie/render) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Draws AutoMovie films with three.js and plans their stills and video exports. A film is registered by name once, so the inspector, the stills and the video draw the same film.

A production made by `npx automovie create` already depends on this package. Its `src/subjects.ts` registers the production's films with this package.

## Example

Register an empty film under the name `starter`.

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

## Guide passes

Each pass a production hands to a control adapter is drawn with the convention below, which its control record also states. Compare it with the convention your adapter's own annotator uses on the hint frame before relying on the pass.

| Pass | Convention |
| --- | --- |
| `depth` | Inverse camera-space depth normalized over each frame, near bright, the quantity MiDaS and Depth Anything annotators produce. With `depth=linear:near,far` or `depth=inverse:near,far` it covers the named metres; an end left out is the clip plane of the camera |
| `normal` | Camera-space normals from three's `MeshNormalMaterial` |
| `position` | World x, y and z as red, green and blue in 8 bits, each rising from 0 to 1 and starting again every metre; `position=5` repeats every 5 m |
| `outline` | White lines 2 pixels wide on black: around every object, where an object steps back behind itself and along folds of 30 degrees and more. `outline=3:1,1,0` sets the width in pixels and switches the three kinds on or off in that order |
| `mask` | Semantic palette, whose digest and entries the record lists, or a colour from the name of each object when the scene carries no palette, which the record lists too |
| `pose` | The skeletons of the scene on black. `bone-segments`, the default, draws white lines from bone to bone of any rig. `pose=<set>` draws the keypoints of every body whose rig states a landmark set of that name, be it a person, a horse or a robot arm. That of a person states `coco18`, the OpenPose COCO-18 body with 21-keypoint hands as DWPose draws it, and `coco-wholebody`, which adds the toes. `AutoMovieRenderPass.pose` gives a set to a body without a rig. A moving body without the chosen set is listed by path beside the picture |
| `albedo` | Base colour without lighting |
| `graphics` | Straight-alpha overlay graphics |

A draw scene adds passes of its own through `passes`, such as each part's speed as a colour. Requests, stills and the inspector draw such a pass like a built-in one. A video's control channels may be any of them. The record of a pass above states the convention an adapter knows it by; the record of `position` and of a pass of your own repeats its description, settings and values. [Capture requests](docs/capture-requests.md#passes) lists every pass with its settings.

## Prepare a portable scene or film

Use `AutoMovieRenderExport` from `@automovie/render` to bind the same playback state you use for drawing. Add prepared clips to the corresponding source generation. Pass the source and request to `AutoMovieExport.admit` from `@automovie/exchange` for glTF or GLB delivery.

- `writePerformance` writes a compiled staging with all of its subjects into one file and names what the file cannot hold. `performance` states the same request and source without writing. See the [guide](../exchange/docs/export.md#write-a-staged-performance).
- `prepareStaged` binds one body of a compiled staging to a detached playback instance, whatever its rig is. Reserve that instance exclusively until release. Use `times` to include seconds between the knots of its curves. The result names what the clip cannot carry.
- `prepareOptics` takes a non-looping shot's camera motion and punctual light tracks with the resolved opening scene. Keep inherited settings on that scene. Use the resulting clip directly on the stage or include it in `prepareClip` through `additional`. For changes to punctual light properties such as intensity, the recipient needs both `KHR_lights_punctual` and `KHR_animation_pointer` to play the tracks.
- `prepareClip` converts resolved world transforms to local channels under fixed parents. Provide each node's exported parent, its final motion after constraints and handoffs, and all required times in output seconds. Its `clock` maps output seconds to source seconds for `read`. Any `additional` clips must already use the output clock and duration.
- `prepareProduction` binds an entire timeline and its exact frame rate. A dissolve keeps its overlap. Pin the revision in `acquire`. Advance inherited state from `opening` through preceding entries, including those outside the requested range. Use `stage` to bind each retained occurrence at its original opening. A `null` clip declares that the stage holds still.

Check each result's `success` before using its value. Preserve `timeline.json` with the individual shot files so the recipient can recover the selected cameras and cut times. The Exchange package includes `docs/export.md` with the request, fidelity limits and recipient checks.

## Learn more

[Rendering directly](https://automovie.dev/docs/video/rendering/) explains the render and its checks. The [API documents](https://automovie.dev/api/modules/_automovie_render.html) list every export.
