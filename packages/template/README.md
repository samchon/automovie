# @automovie/template

The files of a new AutoMovie production or workspace, returned as a map from path to text. The `automovie` CLI writes them with its `create` and `add` commands.

## Start a production

Run the CLI, then follow the new production's `README.md`.

```sh
npx automovie create my-film
```

To write the files from your own tool, call `AutoMovieTemplateScaffold.create` and write each entry under the target directory.

```ts
import { AutoMovieTemplateScaffold } from "@automovie/template";

const files: Record<string, string> = AutoMovieTemplateScaffold.create({
  kind: "production",
  name: "my-film",
});
```

## What a production contains

| Path | Content |
| --- | --- |
| `AGENTS.md`, `.agents/` | Instructions and skills for the coding agent |
| `PROJECT.md` | The production's scope, empty until adopted |
| `src/composition/films/` | The film registry and an empty `starter` film |
| `src/subjects.ts` | The films as subjects to inspect, capture and render |
| `src/main.ts`, `index.html`, `vite.config.ts` | The inspector page |
| `package.json` | Scripts such as `dev`, `capture`, `render` and `test` |
| `pnpm-workspace.yaml` | Version catalogs of AutoMovie and its dependencies |
| `evidence.config.ts` | Evidence checks of source and tests |
| `README.md` | Commands to run, capture and render the starter |
| `tsconfig.json`, `lint.config.ts` | Compiler and lint settings |
| `.gitignore` | Keeps dependencies, builds and rendered media out of Git |

AutoMovie owns only `AGENTS.md` and `.agents/`. Every other file belongs to the production once written.

## Kinds

| `kind` | Creates |
| --- | --- |
| `production` | A standalone production, as above |
| `workspace` | A pnpm workspace root with shared skills and catalogs |
| `workspace-production` | A workspace member that uses the root's skills |

## Other entry points

`AutoMovieTemplateScaffold` also has these functions.

| Function | Use |
| --- | --- |
| `isInstruction` | Tell whether an update may replace a path |
| `renderWorkspace` | Write or complete `pnpm-workspace.yaml` |
| `assertProjectName` | Trim and check a production name |
