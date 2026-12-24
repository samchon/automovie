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
| `depth` | Linear camera-space depth, `clamp(1 - viewZ / 20 m, 0, 1)`: white at the camera, black at 20 m or beyond. With `depth=linear:near,far` or `depth=inverse:near,far` it covers the named metres. With `depth=relative` it is per-frame normalized inverse depth, near bright, the quantity MiDaS and Depth Anything annotators produce |
| `normal` | Camera-space normals from three's `MeshNormalMaterial` |
| `position` | World x, y and z as red, green and blue in 8 bits, each rising from 0 to 1 and starting again every metre; `position=5` repeats every 5 m |
| `outline` | White lines 2 pixels wide on black: around every object, where an object steps back behind itself and along folds of 30 degrees and more. `outline=3:1,1,0` sets the width in pixels and switches the three kinds on or off in that order |
| `mask` | Semantic palette, whose digest and entries the record lists, or a colour from the name of each object when the scene carries no palette |
| `pose` | OpenPose COCO-18 joints with 21-keypoint hands, drawn as DWPose draws them on black: shoulders at the upper-arm heads, the neck at their midpoint, eyes at the eye bones, nose and ears at MakeHuman's facial proportions of the eye spacing, ellipse sticks 4 px wide in the BODY_18 palette. Skinned rigs, polygon figures and instanced polygon crowds all draw. `pose=coco-wholebody` adds the toe and face keypoints a draw call's landmark binding places on the posed skin. `pose=bone-segments` selects the older white bone-connection lines. A subject adds the keypoint set of a horse, a robot arm or any other body as data with `AutoMovieRenderPass.pose`, and names the bodies it holds for; `pose=<set>` draws it. A drawn body that the chosen set has no points for is listed by path beside the picture |
| `albedo` | Base colour without lighting |
| `graphics` | Straight-alpha overlay graphics |

A draw scene adds passes of its own through `passes`, such as each part's speed as a colour. Requests, stills and the inspector draw such a pass like a built-in one. A video's control channels may be any of them. The record of a pass above states the convention an adapter knows it by; the record of `position` and of a pass of your own repeats its description, settings and values. [Capture requests](docs/capture-requests.md#passes) lists every pass with its settings.

## Prepare a portable scene or film

Use `AutoMovieRenderExport` from `@automovie/render` to bind the same playback state you use for drawing. Add prepared clips to the corresponding source generation. Pass the source and request to `AutoMovieExport.admit` from `@automovie/exchange` for glTF or GLB delivery.

- `prepareMotion` binds one cycle of a generated model's motion to a detached playback instance. Give it the original joint axes, rest frames and joint limit settings. Reserve that instance exclusively until release. Use `times` to include contacts, handoffs and extrema between keys.
- `prepareOptics` takes a non-looping shot's camera motion and punctual light tracks with the resolved opening scene. Keep inherited settings on that scene. Use the resulting clip directly on the stage or include it in `prepareClip` through `additional`. For changes to punctual light properties such as intensity, the recipient needs both `KHR_lights_punctual` and `KHR_animation_pointer` to play the tracks.
- `prepareClip` converts resolved world transforms to local channels under fixed parents. Provide each node's exported parent, its final motion after constraints and handoffs, and all required times in output seconds. Its `clock` maps output seconds to source seconds for `read`. Any `additional` clips must already use the output clock and duration.
- `prepareProduction` binds an entire hard-cut timeline and its exact frame rate. Pin the revision in `acquire`. Advance inherited state from `opening` through preceding entries, including those outside the requested range. Use `stage` to bind each retained occurrence at its original opening. A `null` clip declares that the stage holds still.

Check each result's `success` before using its value. Preserve `timeline.json` with the individual shot files so the recipient can recover the selected cameras and cut times. The Exchange package includes `docs/export.md` with the request, fidelity limits and recipient checks.

## Learn more

[Rendering directly](https://automovie.dev/docs/video/rendering/) explains the render and its checks. The [API documents](https://automovie.dev/api/modules/_automovie_render.html) list every export.
