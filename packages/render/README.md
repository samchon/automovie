# `@automovie/render`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/render.svg)](https://www.npmjs.com/package/@automovie/render) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/render.svg)](https://www.npmjs.com/package/@automovie/render) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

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

## Learn more

Where to see and read more.

- [Rendering directly](https://samchon.github.io/automovie/docs/video/rendering/): the render and its checks
- [API Documents](https://samchon.github.io/automovie/api/modules/_automovie_render.html)
