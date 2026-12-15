# `@automovie/recovery`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/recovery.svg)](https://www.npmjs.com/package/@automovie/recovery) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/recovery.svg)](https://www.npmjs.com/package/@automovie/recovery) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Recover editable section curves or rounded volumes from a registered triangle mesh. Save the coefficients to regenerate geometry without the source.

A production made by `npx automovie create` already depends on this package. Install it yourself to recover curves from meshes in your own program.

## Example

Recover curves from a mesh and rebuild the model.

```ts
import {
  AutoMovieRecoveryObservation,
  AutoMovieRecoveryReconstruction,
} from "@automovie/recovery";
import type { IAutoMovieRecoveryRegisteredInput } from "@automovie/interface";

declare const registered: IAutoMovieRecoveryRegisteredInput; // millimetres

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

Apply the registered pose and transform before observation. Positions enter in millimetres. Field centres, support radii, extraction spacing and generated positions use metres. At strength eight an isolated element has visible radius `radius / Math.sqrt(2)`. Overlapping supports add density within a part. Separate fields preserve independent editing, though an edit can still make their meshes intersect.

Inspect `fit.value.parts` for termination, sampled coverage and density residual. Saved diagnostics describe the original fit. Inspect `extraction` and `extractionResidual` for each new mesh. A partial replay may retain a mesh. For example, try `{ spacing: 0.001, maxCells: 1 }` on a narrow gap. The exhausted budget leaves a missing mesh. Check `topology` and `sourceToMesh.uncoveredMm2` before publishing. A bridge across the gap may instead appear as excess area in `meshToSource` or a component intersection. Inspect both directions after editing, including the intended change. The sampled maximum in millimetres gives no continuous Hausdorff bound.

Keep each replay paired with its saved fields. `compareMetaballs` returns `refused` if either `source.components` or `replay.artifact.parts` is empty. For otherwise valid, nonempty lists, a missing saved component or field makes the result `partial` even when the retained mesh matches the source.

## Fit sections after editing

Continue the example only when a curve deliverable is needed. Start from each new indexed mesh to refresh triangle and loop identities.

```ts
const sections = next.value.parts.map(part => {
  const component = Observation.metaballComponent(part);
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

`metaballComponent` converts the generated metre positions to millimetre triples once. Fit the actual cut loops to retain concavity. Inspect `partial`, `topologyGaps`, `unconsumedEvents` and coverage for unresolved splits, holes and missing ranges. Keep the editable field, each curve bundle and the original comparison mesh separately in the production tool.

## Learn more

The [API documents](https://automovie.dev/api/modules/_automovie_recovery.html) list every export.
