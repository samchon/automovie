# @automovie/recovery

Recovers editable cubic curves from a registered triangle mesh and reconstructs a model from them, so a reference shape can be deformed or driven by parameters.

## Recover a mesh

```ts
import {
  AutoMovieRecoveryObservation,
  AutoMovieRecoveryReconstruction,
} from "@automovie/recovery";

const prepared = AutoMovieRecoveryObservation.prepareInput(registered);
if (prepared.success === false) throw new Error(prepared.type);
const observed = AutoMovieRecoveryObservation.observeMesh(
  prepared.value.observation,
);
if (observed.success === false) throw new Error(observed.type);
const model = AutoMovieRecoveryReconstruction.reconstructModel(observed.value);
```

- `registered` is an `IAutoMovieRecoveryRegisteredInput` in millimetres.
- `observed.value` is the curve artifact to save.
- `model` is a result whose `value` holds the geometry in metres.

These three operations return an `IAutoMovieRecoveryResult`. With `success: true`, its `type` is `complete` or `partial`. A partial result carries a usable `value`, and its `diagnostics` name what was not resolved. With `success: false`, its `type` is `refused`, `failed` or `cancelled`.

## Other entry points

| Entry | Use |
| --- | --- |
| `AutoMovieRecoveryObservation` | Observe meshes, images and camera views |
| `AutoMovieRecoveryReconstruction` | Rebuild models from saved curves |
| `AutoMovieRecoveryCompilation` | Compile saved loft recipes into models |
| `AutoMovieRecoveryFitting` | Fit measured image supports to loft recipes |
| `AutoMovieRecoveryBezierFit` | Fit ordered observations with cubic curves |
| `AutoMovieRecoveryCurveConversion` | Convert cubics to Bézier or Hermite |
| `AutoMovieRecoveryCameraGeometry` | Fit camera models and measure residuals |

Input and result types come from `@automovie/interface`.
