# `@automovie/viewer`

[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/samchon/automovie/blob/master/LICENSE) [![NPM Version](https://img.shields.io/npm/v/@automovie/viewer.svg)](https://www.npmjs.com/package/@automovie/viewer) [![NPM Downloads](https://img.shields.io/npm/dm/@automovie/viewer.svg)](https://www.npmjs.com/package/@automovie/viewer) [![Build Status](https://github.com/samchon/automovie/actions/workflows/build.yml/badge.svg)](https://github.com/samchon/automovie/actions/workflows/build.yml) [![Guide Documents](https://img.shields.io/badge/Guide-Documents-forestgreen)](https://automovie.dev/docs/)

Plays and inspects AutoMovie films in a browser, as an inspector page, a React component or a canvas loop. React 19 is a peer dependency.

A production made by `npx automovie create` already depends on this package. Its `src/main.ts` mounts the inspector that `pnpm run dev` serves.

## Example

Mount the inspector on a page.

```ts
import { AutoMovieViewerInspector } from "@automovie/viewer";

import { subjects } from "./subjects";

AutoMovieViewerInspector.mountPage({
  root: document.getElementById("root")!,
  subjects: subjects(null),
  captureCommand: ["pnpm", "run", "capture"],
  location: window.location,
  history: window.history,
});
```

The page keeps its address equal to what it shows, so a link reopens the same frame.

`captureCommand` is the program that captures the subjects, and the page writes it with the options of the shown picture for POSIX shells, fish, PowerShell and the Command Prompt. Pass `AutoMovieViewerInspector.offerCommand(["pnpm", "run", "capture"], "powershell")` to offer one shell first, or your own list of offers for another shell.

### Your own panels and look

A subject can report values of its own, and `panels` shows them beside the picture. Each part follows the reports it reads, so a value of every frame draws its panel alone.

```tsx
import {
  AutoMovieViewerInspector,
  type IAutoMovieViewerInspectorPanel,
} from "@automovie/viewer";

// The draw scene names the value: reports: [{ id: "boiler.pressure", read: () => boiler.bar }]
const pressure = { id: "boiler.pressure", initial: 0 };

export const boiler: IAutoMovieViewerInspectorPanel = {
  id: "boiler",
  title: "Boiler",
  order: 650,
  applies: ({ request }) => request.subject === "engine",
  Component: ({ context }) => (
    <output>
      {AutoMovieViewerInspector.useReport(context.reports, pressure)} bar
    </output>
  ),
};
```

The inspector's rules stand in the cascade layer `automovie`, so a rule of your page wins over them. Its colours and sizes are the properties `--am-text`, `--am-muted`, `--am-line`, `--am-surface`, `--am-canvas`, `--am-error`, `--am-warning`, `--am-accent`, `--am-control`, `--am-tick` and `--am-side`. It follows the reader's light or dark scheme until `color-scheme` says which.

```css
.automovie-inspector {
  color-scheme: dark;
  --am-surface: black;
}
```

## Learn more

[Watching and notes](https://automovie.dev/docs/film/watching/) explains watching a film in the inspector. The [API documents](https://automovie.dev/api/modules/_automovie_viewer.html) list every export.
