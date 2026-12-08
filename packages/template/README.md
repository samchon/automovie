# `@automovie/template`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/template.svg)](https://www.npmjs.com/package/@automovie/template) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/template.svg)](https://www.npmjs.com/package/@automovie/template) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://samchon.github.io/automovie/docs/)

The files of a new AutoMovie production or workspace, as a map from path to text.

The `automovie create` and `automovie add` commands write these files. Install this package yourself to write them from your own tool.

## Example

Generate the files of a production named `my-film`.

```ts
import { AutoMovieTemplateScaffold } from "@automovie/template";

const files: Record<string, string> = AutoMovieTemplateScaffold.create({
  kind: "production",
  name: "my-film",
});
```

AutoMovie owns `AGENTS.md` and `.agents/` in the written files, and replaces them on update. Every other file belongs to the production.

## Learn more

Where to see and read more.

- [Setup](https://samchon.github.io/automovie/docs/setup/): creating a production
- [API Documents](https://samchon.github.io/automovie/api/modules/_automovie_template.html)
