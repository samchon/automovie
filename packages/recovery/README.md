# `@automovie/recovery`

Recover editable measurements, curves and surfaces from photographs or registered triangle meshes. A registration tells the reader how to interpret the mesh's coordinates and units. The [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) builds models from the recovered inputs. [Human](https://github.com/samchon/automovie/blob/master/packages/human/README.md) resolves body measurements and generates a figure.

## Choose a way

The [package root](src/index.ts) exports the reconstruction, fitting and observation APIs. In the table, `Observation` means `AutoMovieRecoveryObservation`, `Reconstruction` means `AutoMovieRecoveryReconstruction` and `Fitting` means `AutoMovieRecoveryFitting`. Import the photo functions from [`@automovie/recovery/photo`](src/photo/index.ts) or access them through `AutoMovieRecoveryPhoto` at the package root.

| Input | Operation | Result |
| --- | --- | --- |
| Photos of a person, a baseline head and a way to confirm marks | `recover`, or `observe` followed by `fit` to edit the marks first | Body parameters, measurements and face estimates |
| Confirmed marks | `measureMarks` for a person or `measureSubject` for a declared set of landmarks and sections | Lengths with a known scale, otherwise proportions |
| Detector points on a rigid part | `measurePart` | Pose and dimensions of the part |
| A parametric model and observed landmarks or outlines | `fitSubject` | Parameter estimates, camera estimates and unresolved dimensions |
| A calibration board or known scene points | `AutoMovieRecoveryPhotoCalibration.prepare` or `locate` | Lens calibration or camera pose |
| Overlapping calibrated images of a static scene | `Observation.estimateCameraPair`, `estimateCameraScene` or `estimateCameraMap` | Relative camera poses and sparse scene points |
| Silhouettes from known cameras | `Fitting.carveHull`, `fitImageLoft` or `fitSupportLoft` | A visual hull, elliptical sections or convex sections |
| Registered triangles | `Observation.observeMesh`, then `Reconstruction.reconstructModel` | Editable section curves and the reconstructed model |
| A surface with branching sections | `Observation.observeAtlas`, then `Reconstruction.compileAtlas` | Patches with shared boundaries |
| Closed shells for rounded parts | `Observation.observeMetaballs`, then `Reconstruction.reconstructMetaballs` | Editable fields and extracted meshes |
| Saved sections that split, join or remain open | `Reconstruction.reconstructRecovery` | Reconstructed surfaces and a report for each domain |
| Ordered points on a curve | `Observation.observePolyline` or `AutoMovieRecoveryBezierFit.fit` | Cubic spans fitted to a tolerance |

## Recover measurements from photos

Keep photos, marks and inference on the user's device. The built-in browser reader needs model files and workers served from the application's origin. In a project with the published package installed, run the installer once. Replace `public` with the directory served at the site root.

```powershell
node node_modules/@automovie/recovery/lib/photo-assets/install.cjs public
```

Serve `public/models/photo/` with its source and license notices. Allow same-origin module workers. If the application serves the files at another path, pass that path as `models`. For a custom detector, supply an `IPhotoReader` and release it when finished. With confirmed marks alone, `measureMarks` needs no detector assets.

### Confirm the observations

Start with front and side views of the same upright person and a level camera. Supply a baseline head for dimensions the photographs cannot establish. The confirmation callback receives the detection and the image index. Return only marks you can verify, in oriented image pixels measured from the top left.

```ts
import { recover, type IPhotoRequest } from "@automovie/recovery/photo";

export function measurePerson(
  front: Blob,
  side: Blob,
  baseline: IPhotoRequest["baseline"],
  confirm: IPhotoRequest["confirm"],
  stature: number,
) {
  return recover({
    images: [
      { type: "front", image: front },
      { type: "side", image: side },
    ],
    baseline,
    confirm,
    stature,
  });
}
```

Supply stature in millimetres or give a view a reference length in millimetres and its span in pixels. Without scale, interpret the readings as proportions. Use `portrait` to select a neutral face crop. Check the returned `measurement`, `face` and findings before saving editable parameters. The result also contains the confirmed views, so keep the full result in memory.

`AutoMovieRecoveryHumanPhoto.resolve` checks a parameter document against the human generator. Preserve the author identity separately from survey estimates. Saving estimates as measurements changes what a later edit can infer.

### Check an edit

Use `compareMarks` for a person or `compareSubject` for another model. Keep the observed scale fixed when comparing candidates. A visible span measures the body. Clothing can provide an upper bound when the edge allowance is known. Mark an occluded edge as unknown.

A model can reproduce one width at the wrong height. Inspect the row error as well as the width. Use `AutoMovieRecoveryHumanPhoto.compareSurface` to compare a regenerated mesh with the original sections. For a perspective view, `AutoMovieRecoveryHumanPhoto.project` compares the candidate with corrected image points at a fixed pose.

## Rebuild a mesh from sections

```ts
import {
  AutoMovieRecoveryObservation as Observation,
  AutoMovieRecoveryReconstruction as Reconstruction,
} from "@automovie/recovery";
import type { IAutoMovieRecoveryRegisteredInput } from "@automovie/interface";

export function rebuild(source: IAutoMovieRecoveryRegisteredInput) {
  const prepared = Observation.prepareInput(source);
  if (!prepared.success) return prepared;
  const curves = Observation.observeMesh(prepared.value.observation);
  if (!curves.success) return curves;
  const model = Reconstruction.reconstructModel(curves.value);
  return { prepared, curves, model };
}
```

Save the observed curve bundle to edit the model without reading the triangles again. Check for a `partial` result at each step. A usable surface can still have gaps or unresolved connections between sections.

## Edit rounded parts

For a container with a removable cap, supply separate closed shells with stable IDs. Fit them with `Observation.observeMetaballs` and save the fitted fields. The source uses `registration.metresPerUnit`. Field centres, radii and extraction spacing use metres.

1. Rebuild the saved fields with `Reconstruction.reconstructMetaballs`. Inspect the extraction and topology of each part.
2. Run `Reconstruction.compareMetaballs` against the original shells. Check both directions. A missing area on the reconstructed surface and an extra bridge across a gap appear in different comparisons.
3. Edit the field for the intended part, rebuild it and repeat the comparison. A small sampled error does not prove a bound over the entire surface.
4. For fresh section curves, use `Observation.metaballComponent` to convert the extracted mesh to the registered units. Prepare the input and observe the new mesh so the sections refer to its current triangles.
