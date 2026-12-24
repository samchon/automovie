# `@automovie/recovery`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/recovery.svg)](https://www.npmjs.com/package/@automovie/recovery) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/recovery.svg)](https://www.npmjs.com/package/@automovie/recovery) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Recover editable Human parameters from photos or fit section curves and rounded volumes to a registered triangle mesh. Save the parameters or coefficients to regenerate geometry without the source.

A production made by `npx automovie create` already depends on this package. Install it yourself to recover curves from meshes in your own program.

## Choose a way

Start from what you have. The names below without a prefix come from `@automovie/recovery/photo`. The others drop their prefix `AutoMovieRecovery`, so `Fitting.carveHull` is `AutoMovieRecoveryFitting.carveHull`. Every way works on any object unless its row names a person or a face.

| Way | Needs | Gives | Take another when |
| --- | --- | --- | --- |
| **Photos with marks** | | | |
| `recover` | Photos of one person from any level angle, a neutral head and marks you confirm | Human parameters, measures and the fitted face | You have confirmed marks already: `measureMarks`. The subject is no person: `measureSubject` |
| `observe`, then `fit` | The same as `recover` | The marks to edit, then the parameters again without reading a photo | Nobody edits the marks: `recover` |
| `measureMarks` | Confirmed marks of a person | Heights, breadths and depths in millimetres, or as ratios without a scale | The subject is no person: `measureSubject` |
| `measureSubject` | A declaration of landmarks and sections, and marks from any angle | The declared lengths | You have a model with parameters: `fitSubject`. A detector gives the points: `measurePart` |
| `measurePart` | The places of at least four points of a rigid part, and one photo with those points | The turn of the part and its declared lengths | Outlines must be read too: `measureSubject` |
| `fitSubject` | A model with parameters and points, and marks or outlines in one or more photos with a pinhole or a parallel camera | The parameters, how well each is known, and the cameras | You have no model: `Fitting.carveHull` for the shape, `measureSubject` for lengths |
| `fitPhotoFace` | The landmarks of one neutral human face from the front | Head parameters | Another part or subject: `measurePart` |
| `fitPhotoProfile`, `estimatePhotoControls` | The silhouette of a standing person in the views of the coefficient document | Slider values of a synthetic body | Measures of the person are wanted: `measureMarks` |
| **The camera of a photo** | | | |
| `PhotoCalibration.prepare` | Photos of a calibration board taken with one lens setting | The lens and a correction of pixels | No board exists: `fitSubject` can fit a camera along with the model |
| `PhotoCalibration.locate` | Three known points of the scene, or two and the orientation, in corrected pixels | The pose of the camera and, with one measured length, the scale | No point of the scene is known: `Observation.estimateCameraScene` |
| `Observation.estimateCameraPair` | Two or more calibrated photos of a fixed scene | The pose of one photo relative to another, up to scale | Every photo needs a pose: `Observation.estimateCameraScene` |
| `Observation.estimateCameraScene`, `estimateCameraMap` | Two or more calibrated photos of a fixed scene that overlap | The poses and a sparse set of points, up to scale. `estimateCameraMap` has no limit on the whole run | A surface is wanted: use the poses with `Observation.observeImages` |
| **Silhouettes from known cameras** | | | |
| `Observation.observeImages` | Calibrated photos of one object before a plain background | The outlines, with holes and separate parts | The background is not plain: pass outlines of your own to the ways below |
| `Fitting.carveHull` | Outlines from pinhole or parallel cameras in any pose | A closed mesh of any shape that contains the object | A smooth, editable shape is wanted: one of the lofts, if the object fits it |
| `Fitting.fitImageLoft`, then `Compilation.compileImageLoft` | Three or more directions around one upright object with elliptical sections | A smooth loft of ellipses | The sections are convex but no ellipses: `Fitting.fitSupportLoft`. They have hollows or parts: `Fitting.carveHull` |
| `Fitting.fitSupportLoft`, then `Compilation.compileSupportLoft` | Directions around one upright object with convex sections | A loft of convex sections | The object has hollows or parts: `Fitting.carveHull` |
| **A mesh** | | | |
| `Observation.observeMesh`, then `Reconstruction.reconstructModel` | A registered triangle mesh | Section curves to edit and the model that they span | You know where to cut: `Observation.observeSections`. The shape branches or closes in ways that sections miss: `Observation.observeAtlas` |
| `Observation.observeSections`, `observeSlabs` | A registered mesh and the planes to cut it at | The curves at these planes and how they continue between them | The planes should be found: `Observation.observeMesh` |
| `Observation.observeAtlas`, then `Reconstruction.compileAtlas` | A registered mesh and the levels that divide it | Bicubic patches that cover the surface and share their edges | A few curves are enough: `Observation.observeMesh` |
| `Observation.observeMetaballs`, then `Reconstruction.reconstructMetaballs` | One closed shell for each part | Rounded volumes with few numbers to edit | The object has sharp edges or flat faces: `Observation.observeMesh` |
| `ChartMap.parameterize`, `ChartSurface.fit`, `ChartFit.fit` | One surface piece that opens into a disk, or its samples with their places on the chart | One bicubic patch | The whole surface is wanted: `Observation.observeAtlas` |
| **Saved curves** | | | |
| `Reconstruction.reconstructModel` | A saved bundle of section curves | A model by the operator that the bundle declares | Sections split, join or stay open: `Reconstruction.reconstructRecovery` |
| `Reconstruction.reconstructRecovery` | A saved bundle and how its sections continue | Patches and remaining surfaces with a report for each domain | The sections are plain closed rings: `Reconstruction.reconstructModel` |
| `OpenContinuation.observe`, then `OpenRun.reconstructOpen` | Saved open sections, and the mesh they came from | How the open curves continue, then open surfaces such as cloth | The sections are closed: `Reconstruction.reconstructModel` |
| **One line** | | | |
| `Observation.observePolyline`, `BezierFit.fit` | An ordered line of points in space | Cubic spans within a tolerance. `BezierFit.fit` gives the bare spans | The points should become a flat outline of few pieces: `CompactApproximation.approximate` |
| `ProfileFitting.fitScalarProfiles`, `fitImageProfiles` | Values, or radii and centres of ellipses, at increasing heights | One cubic spline through all heights | The points form a line in space: `BezierFit.fit` |
| `CompactApproximation.approximate` | A planar curve | The fewest polynomial or conic pieces that it finds, each with a bound of its distance | Only conics are wanted: `ConicApproximation` |
| `ConicApproximation.approximateAhn`, `approximateGhosh` | A smooth planar curve | Conic arcs. The first measures the distance along radii, the second balances it along normals and tests further samples | A bound over the whole curve is wanted: `CompactApproximation.approximate` |
| `CurveConversion.convertCurve`, `convertBundle` | Saved cubics | The same curves by end points and handles, or by end points and derivatives | |

`compareSubject`, `compareMarks`, `HumanPhoto.project`, `HumanPhoto.compareSurface` and `Reconstruction.compareMetaballs` measure a result against the photos or the mesh it came from. The other names, in `CameraGeometry`, `CameraMap`, `TrackLineage`, `Geometry`, `Shape`, `MeshSections`, `SlabGraph`, `OpenSlabGraph`, `OrderedLineage`, `EventCurve` and `ScalarIndex`, are the single steps of these ways, for a program that replaces one of them.

## Recover Human parameters from photos

Use `AutoMovieRecoveryPhoto.recover` from `@automovie/recovery`, or import `recover` directly from `@automovie/recovery/photo`. Both accept image blobs and return editable Human parameters, measured fields, per-view readings and the facial estimates used. Supply a neutral head for dimensions the photos cannot establish.

### Set up browser detection

Install the package and run its asset installer once in the consuming project. Replace `public` with the directory served at the origin root.

```powershell
npm install @automovie/recovery
node node_modules/@automovie/recovery/lib/photo-assets/install.cjs public
```

The installer puts model files and browser modules in `public/models/photo/`. Serve that directory intact, including the source and license notices. Set `models` to a same-origin directory such as `"/demo/models/photo"` for a different mount.

Allow same-origin module workers in your content security policy (`worker-src 'self'`). Body and face detection run in `PhotoWorker.js` on demand. Closing a session terminates its worker. Each `PhotoDetector.hair` or `PhotoDetector.segment` call owns a `PhotoSegmentWorker.js` worker until completion or cancellation. Deploy a fresh output directory to omit files of earlier releases. The MediaPipe reference kernel and TensorFlow.js CPU pick the first maximum in row order. LiteRT with XNNPACK can break ties in column order. Check the overlay before accepting a color.

#### Run other detectors

A detection lists every person, face or other subject in `instances`, each with named points, a score and an optional foreground. `person` and `face` repeat the best one of each. Pass several regions to `AutoMovieRecoveryPhotoSession.read` to read several faces.

The detectors are a document. `PHOTO_MODEL_SET` is the packaged one: BlazePose Full as `person` and Face Mesh as `face`. Copy it to change a model, or describe one for an animal:

```json
{
  "detectors": [{
    "id": "horse",
    "engine": "engines/horse.js",
    "reads": "photo",
    "graphs": { "pose": {
      "folder": "horse/1",
      "source": "https://example.org/horse/{name}",
      "files": [{ "name": "horse.onnx", "bytes": 1234, "sha256": "<64 hexadecimal digits>" }]
    } },
    "points": { "withers": 4, "croup": 7 }
  }],
  "notice": "Source and licence of the model."
}
```

`engine` names `blazepose`, `face-mesh` or a module you place below the model directory. Its default export is an `IPhotoEngine`, which receives the verified files by role and answers with points and masks. Install the files with `install.cjs public --models set.json`, and add `--idle 120` when a server pauses longer than 30 seconds. Pass the document as the fourth argument of the session:

```ts
import { AutoMovieRecoveryPhotoSession, readPhotoModelSet } from "@automovie/recovery/photo";

const set = readPhotoModelSet(await (await fetch("/models/photo/set.json")).json());
const session = new AutoMovieRecoveryPhotoSession("/models/photo", { pixels: 4_000_000 }, ["webgl", "cpu"], set);
```

The second argument states what your device can hold. Without it a file of any length is read, and each detector gets the pixels its document states. The third lists backends in order of preference. When one fails, the session stays with the next.

#### Segment a photo with another model

`PhotoDetector.segment` gives each pixel of a photo a class. The packaged set has the segmenter `hair`, which `PhotoDetector.hair` uses. Add your own under `segmenters`:

```json
{
  "detectors": [],
  "segmenters": [{
    "id": "coat",
    "engine": "tflite-segmenter",
    "classes": ["background", "coat", "mane"],
    "graphs": { "model": {
      "folder": "coat/1",
      "source": "https://example.org/coat/{name}",
      "files": [{ "name": "coat.tflite", "bytes": 1234, "sha256": "<64 hexadecimal digits>" }]
    } },
    "options": { "black": -1, "white": 1 }
  }]
}
```

`tflite-segmenter` runs a TensorFlow Lite file with float32 or float16 weights that takes one image and answers with one value per class. The photo keeps its proportions at any size. `black` and `white` are the input values of the darkest and the brightest byte, 0 and 1 unless you state others. Set `probabilities` to `true` when the file already ends in a softmax or sigmoid. The error names any operator that is missing. For another format, name a module below the model directory as with detectors, and let it answer with one mask per class. A set without `segmenters` keeps the packaged one.

#### Supply the coefficient files

The installer includes the synthetic face projection model with its decoder. Custom `PhotoModelLoader` implementations must handle `face-v2.json.gz`. Its training target spans the full lower vermilion, so a renamed `face-v1.json.gz` cannot replace it. Serve both `face-v2.json.gz` and `body-v1.json.gz` as the exact gzip bytes from the installer. Each SDK version pins its own body preview, independent of subsequent training runs.

The facial correction estimates projection loss on synthetic meshes. It cannot establish the depth of a feature from a single photograph. The lower lip correction applied to 358 of 512 held-out synthetic faces. Outside the learned range the fit keeps the projected span if it passes the other checks.

### Confirm the observations

Photograph the same upright person from the front and side with a level camera. [Other angles](#measure-any-subject-from-any-angle) work too. Return the marks you confirm on each view. Coordinates are pixel centres after image orientation, with the origin at the top left. The callback can open an editor or use previously reviewed marks.

```ts
import { recover, type IPhotoRequest } from "@automovie/recovery/photo";

async function measurePerson(
  front: Blob,
  side: Blob,
  baseline: IPhotoRequest["baseline"],
  confirm: IPhotoRequest["confirm"],
  stature?: number,
) {
  const result = await recover({
    images: [{ type: "front", image: front }, { type: "side", image: side }],
    baseline,
    confirm,
    stature,
  });
  if (!result.success) throw new Error(JSON.stringify(result.errors));
  const { parameters, measurement, face } = result.value;
  return { json: JSON.stringify(parameters), measurement, face };
}
```

Pass `{ head: existingHuman.head }` as the baseline. For each view, return `{ levels: { stature: crownY, floor: floorY }, spans: {} }` and add visible spans such as `chestBreadth: { y, left, right }` on the front or `chestDepth: { y, left, right }` on the side. Omit occluded sites. Supply stature in millimetres or give a view a known reference using `length` in millimetres and `pixels`. Without scale, the report keeps ratios to height and the corresponding metric fields stay absent.

Set `portrait: { index: 0, region: { left, top, width, height } }` to fit the neutral front face. The crop uses whole pixels of the oriented image. Without scale, the fit preserves baseline face width. Add `limits: AutoMovieHumanParameters.limits("head")` from `@automovie/human` to keep the baseline for values that a head cannot have. For another face detector, add `sites` with its point numbers by name, as in `MEDIAPIPE_FACE_SITES`. Perspective, expression and clothing can distort the apparent dimensions. Inspect `face` and `measurement.fields` in memory. The report includes image marks. Keep photos, marks and the report out of saved records.

For an existing detector or a non-browser host, pass an `IPhotoReader` in `reader`. Its `read` method receives the blob, optional face crop and abort signal. The caller owns that reader and its resources. With confirmed marks alone, call `measureMarks(views, stature)` to skip detection and asset installation.

To validate a plain or versioned document and inspect resolved defaults, install `@automovie/human` and call `AutoMovieRecoveryHumanPhoto.resolve(json, await import("@automovie/human"))` from the photo entry. Photos without a scale tell the proportions alone, so `resolve` stands the body at the height that Human expects of such a person. `assumed` gives this height and the measures taken at it. Replace it with the known height where there is one. The saved parameters include accepted portrait values but omit the list of estimated fields. Review `face` before saving.

For a single portrait fitted with `fitPhotoFace`, call `await AutoMovieRecoveryHumanPhoto.portraitEvidence(value.author, fit)`. Save its `document` separately on the device. It records measured or assumed scale, projected and corrected fields and reasons for omissions. It excludes images, marks, pose and pixel scale. Pass the saved string in place of `fit` after reopening the Human record. A mismatched document returns `null`. To carry evidence through an edit, call `portraitEvidence(edited.author, document, value.author)`. Only unchanged fields retain their sources. Editing the width used as an assumed scale drops every value read at that scale. `recordFit` does the same for the parameters of any other subject.

To estimate missing fields from survey data, pass a proposal with `baseline`, `measurement` and `prior` to `resolve`. Use the recovered `parameters.head` in that baseline to retain the portrait fit. Passing the original head discards the fit.

Keep `value.author.identity` as the editable record. Save `value.estimate.identity` separately when a survey estimate exists. Call `AutoMovieHumanParameters.replay(authorIdentity, estimateIdentity)` to check the measurements and regenerate predictions. An edit to a survey measurement invalidates the old evidence. Saving the resolved `value.parameters` as the editable record would turn predicted measurements into author inputs.

### Measure any subject from any angle

`measureSubject` reads a car, a horse or a table the same way. Declare its landmarks and sections once:

```ts
import { HUMAN_PHOTO_SUBJECT, measureSubject, turnPhotoView } from "@automovie/recovery/photo";
import type { IAutoMovieRecoveryPhotoSubject } from "@automovie/interface";

// The car drives along X, and Y points up.
const car: IAutoMovieRecoveryPhotoSubject<"height" | "wheelbase" | "width" | "length"> = {
  views: HUMAN_PHOTO_SUBJECT.views,
  up: [0, 1, 0],
  base: "ground",
  distances: [
    { field: "height", from: "ground", to: "roof", direction: [0, 1, 0] },
    { field: "wheelbase", from: "rear hub", to: "front hub", direction: [1, 0, 0] },
  ],
  sections: [{
    name: "body",
    outline: 1,
    measures: [
      { field: "width", direction: [0, 0, 1] },
      { field: "length", direction: [1, 0, 0] },
    ],
  }],
  scales: ["wheelbase", "height"],
  height: "height",
};
const quarter = turnPhotoView(car.views.front!, { yaw: 35 });
```

- Give each photo a `type`: the name of a declared view, or a rotation such as `quarter`. A rotation found by `AutoMovieRecoveryPhotoCalibration.locate` fits too.
- Mark landmarks in `levels` by row, or in `points` by column and row. The wheelbase above needs points.
- Mark the outline of an oblique photo under the name of its section, such as `body`. It mixes width and length. Two photos at different angles separate them, and `outline` states the shape: 1 for a rectangle, 2 for an ellipse. The report says `undetermined` until enough angles exist.
- Read `amplification` before you trust an oblique result. It tells how strongly an error of the marks grows. Photos one degree apart give about 70, photos at a right angle about 1.
- Pass known lengths as the third argument, such as `{ wheelbase: 2700 }`. The measures in `scales` carry the scale to photos that do not show it.

`compareSubject` projects edited measures or a mesh into the same photos. `listPhotoSites` lists what an editor can offer for one angle. People use `HUMAN_PHOTO_SUBJECT` through `measureMarks`, `compareMarks` and `recover`, with the views `front`, `side` and `back` or any rotation.

### Measure a part from a detector's points

`measurePart` measures any rigid part that a detector marks with points, such as a horse's skull or a car's front. The face in `HUMAN_PHOTO_FACE` is one such part. Give each point a name, the places of at least four of them on the part, and the lengths to read:

```ts
import { measurePart, type IPhotoPart } from "@automovie/recovery/photo";

const lamp: IPhotoPart = {
  shape: {
    hub: { position: [0, 0, 60], weight: 1 },
    left: { position: [90, 0, 0], weight: 1 },
    right: { position: [-90, 0, 0], weight: 1 },
    top: { position: [0, 90, 0], weight: 1 },
  },
  tiltDegrees: 30,
  scale: "width",
  conditions: {},
  spans: [{ field: "width", from: ["right"], to: ["left"], direction: [1, 0, 0] }],
};
const fit = measurePart(lamp, { hub: [0], left: [1], right: [2], top: [3] }, points, { mmPerPixel: 0.5 });
```

The places turn the part toward the camera, and each length is corrected for its turn. A length tilted out of the picture by more than `tiltDegrees` is left open with the reason `view`.

### Fit any model to its photos

`fitSubject` finds the parameters that make a model look like its photos. The model is yours: a chair, a dog or a car. State its parameters and return named points, and a triangle surface if you compare outlines:

```ts
import { fitSubject, type IPhotoSubjectModel } from "@automovie/recovery/photo";

// A table by width and height in metres, Y up.
const table: IPhotoSubjectModel = {
  parameters: [
    { path: "width", start: 1, minimum: 0.3, maximum: 4, step: 0.001 },
    { path: "height", start: 0.7, minimum: 0.2, maximum: 1.5, step: 0.001 },
  ],
  evaluate: ([width, height]) => ({
    landmarks: new Map([
      ["left foot", [-width! / 2, 0, 0]],
      ["right foot", [width! / 2, 0, 0]],
      ["left corner", [-width! / 2, height!, 0]],
    ]),
  }),
};
const result = fitSubject(table, [{
  camera: { type: "perspective", intrinsic, pose, free: ["pose"] },
  landmarks: [{ name: "left foot", pixel: [410, 822], deviationPx: 1 }, /* ... */],
}]);
```

- Take `pose` from `AutoMovieRecoveryPhotoCalibration.locate`. For a distant camera of unknown lens, use `type: "parallel"`.
- Read `source` of each parameter. `unresolved` means that no photo fixes it. Without a known size, its `ratio` to another parameter is given; pass one measured distance in `lengths` to fix the size.
- Add a `prior` to a parameter to complete what the photos do not show. `share` says how much of the value the photos determine.
- Set `outlierDeviations` when some marks may be grossly wrong.

### Check the regenerated subject

Use `compareMarks(views, measures, observedStature)` with dimensions measured on the regenerated geometry. Keep the original stature or reference fixed when editing. A direct span reports projected minus observed pixels. For a clothing outline, set `evidence: "envelope"` and supply `edgeError` in pixels per edge. Only excess over that upper bound counts. Use `evidence: "unknown"` for an unconfirmed silhouette. Neither kind supplies a body measurement.

A correct width can occur at the wrong height. For a waist span with a floor mark and a model waist height, `rowResidual` gives the projected row minus the marked row, positive downward. An absent height leaves this comparison unavailable.

Compare the regenerated surface separately. Keep one reader from `AutoMovieHumanBodyLaw.prepareSections()` and call it with each set of reopened parameters. On success, pass its value to `AutoMovieRecoveryHumanPhoto.compareSurface(views, sections, observedStature)`. The same call also accepts an existing indexed mesh. It cuts the neutral geometry at each marked height above the floor. The owners named by the subject's sections separate the torso from the arms. An ambiguous or missing torso section supplies no width. A matching parameter alone cannot verify the generated shape.

For a held-out perspective view, call `AutoMovieRecoveryHumanPhoto.project(view, candidate)` with corrected pixels, camera calibration and a fixed pose. Use the same units for translation and posed 3D sites. Keep the observed visible sites fixed across candidates. The result gives unweighted pixel errors and optional silhouette overlap. Mark excluded pixels with 255 only on the observation. Empty point sets and empty foreground unions yield null scores.

If you have board observations, call `AutoMovieRecoveryPhotoCalibration.prepare` with training and validation captures in the same mode, resolution, orientation and crop. Set `mode` to a local identifier that changes whenever these settings change. Save the original board observations locally and prepare again after reopening. The board residuals cover the tested corners only. They cannot establish subject scale, pose or sensor uncertainty.

Use `correct(capture, pixel)` for the camera anchors. Pass the remaining original points, optional labelled mask and pose to `AutoMovieRecoveryPhotoCalibration.observe`. Reuse its corrected view with `project` for every candidate. The mask sampler pulls from the nearest original cell and excludes pixels outside the verified region. A failed point correction rejects the observation set so a candidate cannot benefit from a missing point.

`AutoMovieRecoveryPhotoCalibration.locate` finds the camera of a photo from 3D sites of any subject and their corrected pixels. State what you know of the camera's orientation:

| Orientation | Supply | Anchors |
| --- | --- | --- |
| known exactly | `rotation` | at least 2 |
| known approximately | `rotation` and `rotationUncertaintyRadians`, with a pixel uncertainty on the view or on each anchor | at least 2 |
| unknown | nothing | at least 3 |

Three anchors without an orientation can fit up to four cameras. The other cameras stand in `alternatives`, and a fourth anchor or a `validation` site decides between them. `validation` lists sites that take no part in the fit. Each anchor also reports `heldOutErrorPx`, the pixels by which the camera fitted without that anchor misses it, or `null` if too few anchors remain.

The pose uses the unit of your sites. If the sites are in metres, set `siteUnitM: 1`. To learn the unit, list measured lengths between two sites in `distances`, each with its source and its error bound in metres. `scale` then gives the metres per unit and its bounds. Lengths that contradict each other or the stated unit are refused by name. Without lengths or a unit, `scale` is `null`. Refit after changing a measurement, and reserve other sites for evaluating the regenerated subject.

### Export an MPFB preview

For a separate synthetic mesh preview, call `estimatePhotoControls` from `@automovie/recovery/photo` with the silhouette profile. Pass the returned controls and errors to `mpfbControls`, edit the slider values and save `mpfbDocument(rows)` as a local `.mhm` file. Skip the export if either estimate or conversion returns `null`. The errors describe held-out synthetic meshes. Keep these sliders separate from the person's measurements. The profile must use the views and levels of the model, `PHOTO_FIT_VIEWS` and `PHOTO_FIT_LEVELS` for the packaged one.

A model of another body needs no other program. Its coefficient document names its controls with their ranges, its views, levels and penalty, and the errors measured for each set of views. Pass the file's name, length and SHA-256 as the third argument of `estimatePhotoControls`, read its views and levels with `loadPhotoControlLayout`, and give the returned `names` to `mpfbControls`. `loadFaceFit` takes another face document the same way as its second argument. Human regeneration uses the editable parameter record.

## Example

Recover curves from a mesh and rebuild the model.

```ts
import {
  AutoMovieRecoveryObservation,
  AutoMovieRecoveryReconstruction,
} from "@automovie/recovery";
import type { IAutoMovieRecoveryRegisteredInput } from "@automovie/interface";

declare const registered: IAutoMovieRecoveryRegisteredInput; // in the unit that its registration states

const prepared = AutoMovieRecoveryObservation.prepareInput(registered);
if (prepared.success === false) throw new Error(prepared.type);
const observed = AutoMovieRecoveryObservation.observeMesh(
  prepared.value.observation,
);
if (observed.success === false) throw new Error(observed.type);
const model = AutoMovieRecoveryReconstruction.reconstructModel(observed.value);
```

`observed.value` is the curve record to save. A partial result still carries a usable value, and its diagnostics name what was not resolved.

## Edit a rounded prop

For a container with a rounded body and a removable cap, supply one closed shell per ID. Keep a working rig when it already provides the required motion. A volume fit recovers one shape. It cannot identify the original controls or infer how they should move together.

```ts
import {
  AutoMovieRecoveryObservation as Observation,
  AutoMovieRecoveryReconstruction as Reconstruction,
} from "@automovie/recovery";
import type {
  IAutoMovieRecoveryMetaball,
  IAutoMovieRecoveryRegistration,
} from "@automovie/interface";

declare const registration: IAutoMovieRecoveryRegistration;
declare const body: IAutoMovieRecoveryMetaball.IComponent;
declare const cap: IAutoMovieRecoveryMetaball.IComponent;

const source = {
  source: "container-v1",
  registration,
  components: [{ ...body, id: "body" }, { ...cap, id: "cap" }],
};
const fit = Observation.observeMetaballs(source, {
  sourceOrientationSign: 1, exactCoordinateAliases: false,
  toleranceMm: 1, maxElements: 16, maxIterations: 128, maxSamples: 2048,
});
if (!fit.success || fit.type !== "complete") throw new Error(JSON.stringify(fit));
const saved = JSON.stringify(fit.value);
const first = Reconstruction.reconstructMetaballs(saved, { spacing: 0.002 });
if (!first.success) throw new Error(JSON.stringify(first.errors));
if (first.type === "partial") throw new Error(JSON.stringify(first.warnings));
const comparison = Reconstruction.compareMetaballs(source, first.value, 1);
if (!comparison.success || comparison.type !== "complete")
  throw new Error(JSON.stringify(comparison));

const edit = first.value.artifact;
const element = edit.parts.find(p => p.id === "body")!.field!.balls[0]!;
element.radius *= 0.95;
const next = Reconstruction.reconstructMetaballs(JSON.stringify(edit), { spacing: 0.001 });
if (!next.success) throw new Error(JSON.stringify(next.errors));
if (next.type === "partial") throw new Error(JSON.stringify(next.warnings));
const change = Reconstruction.compareMetaballs(source, next.value, 1);
if (!change.success) throw new Error(JSON.stringify(change.errors));
console.log(change.value, change.warnings);
```

Apply the registered pose and transform before observation. Positions enter in the unit that `registration.metresPerUnit` states, such as `0.001` for millimetres, `0.0254` for inches or `1` for metres. Field centres, support radii, extraction spacing and generated positions use metres. The fit chooses the strength of every element together with its size, unless the policy states a `hardness`. An isolated element of strength `a > 1` has the visible radius `radius * Math.sqrt(1 - a ** (-1 / 3))`, so scaling `radius` alone scales the visible size and keeps the form of the blend. A strength close to one blends over a wide range, and a great one keeps a sharp seam. Overlapping supports add density within a part. Separate fields preserve independent editing, though an edit can still make their meshes intersect.

Inspect `fit.value.parts` for termination, sampled coverage and density residual. Saved diagnostics describe the original fit. Inspect `extraction` and `extractionResidual` for each new mesh. A partial replay may retain a mesh. For example, try `{ spacing: 0.001, maxCells: 1 }` on a narrow gap. The exhausted budget leaves a missing mesh. Check `topology` and `sourceToMesh.uncoveredMm2` before publishing. A bridge across the gap may instead appear as excess area in `meshToSource` or a component intersection. Inspect both directions after editing, including the intended change. The sampled maximum in millimetres gives no continuous Hausdorff bound.

Keep each replay paired with its saved fields. `compareMetaballs` returns `refused` if either `source.components` or `replay.artifact.parts` is empty. For otherwise valid, nonempty lists, a missing saved component or field makes the result `partial` even when the retained mesh matches the source.

## Fit sections after editing

Continue the example only when a curve deliverable is needed. Start from each new indexed mesh to refresh triangle and loop identities.

```ts
const sections = next.value.parts.map(part => {
  const component = Observation.metaballComponent(part, registration.metresPerUnit);
  const input = Observation.prepareInput({
    ...component, registration,
    policy: {
      axis: [0, 1, 0], reference: [1, 0, 0], stepMm: 3, toleranceMm: 0.25,
      chordToleranceMm: 0.1, maxSections: 1024, maxSpans: 128,
      exactCoordinateAliases: false, sourceOrientationSign: 1, cornerDegrees: 45,
    },
  });
  if (!input.success) throw new Error(input.type);
  return { id: part.id, curves: Observation.observeMesh(input.value.observation) };
});
```

`metaballComponent` states the generated metre positions in the unit of the registration, and `prepareInput` converts them to the millimetres of an observation. Fit the actual cut loops to retain concavity. Inspect `partial`, `topologyGaps`, `unconsumedEvents` and coverage for unresolved splits, holes and missing ranges. Keep the editable field, each curve bundle and the original comparison mesh separately in the production tool.

## Check edits against the original views

Use `evidence: "surface"` for a span whose two body edges you can see. Confirmed manual marks default to this interpretation. Mark occluded or unverified edges as `"unknown"`. If the visible interval contains the body at the same level, choose `"envelope"` and set `edgeError` to the outward allowance per edge in native pixels. Omit the allowance when you cannot establish a bound. Only surface spans set dimensions. A garment contributes an error only when the projected body exceeds its allowed width.

After reopening an author record, supply the confirmed views again. The record cannot establish which image supplied a scale, whether the portrait used an assumed face width or where clothing hid a body edge. Survey replay checks the body observations and inference policy. It cannot restore camera calibration or photo evidence.

Pass the edited model's resolved or remeasured dimensions to `compareMarks(views, measures, observedStature)`. A reference fixes its own view's scale. For other views, supply the original observed height (`statureSource` is `"provided"`) or let the SDK average the heights from referenced views (`"measured"`). Without either, a row compares only the model's proportions. The residual for a visible span is the predicted length minus the marked length in native pixels.

The minimum shift is a lower bound on the largest endpoint correction needed to reconcile one row. It includes the reference endpoints in that view and counts a shared floor once. It holds other views fixed and assumes a level orthographic camera, fixed physical reference length and an unchanged pose. A small residual cannot certify depth, clothing fit or the accuracy of a generated surface.

## Learn more

The [API documents](https://automovie.dev/api/modules/_automovie_recovery.html) list every export.
