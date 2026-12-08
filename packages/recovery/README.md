# `@automovie/recovery`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/recovery.svg)](https://www.npmjs.com/package/@automovie/recovery) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/recovery.svg)](https://www.npmjs.com/package/@automovie/recovery) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

Recovers editable curves from a triangle mesh and rebuilds a model from them, so a reference shape can be reshaped or driven by parameters.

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

## Learn more

Where to see and read more.

- [API Documents](https://samchon.github.io/automovie/api/modules/_automovie_recovery.html)
