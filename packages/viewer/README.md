# @automovie/viewer

Plays and inspects AutoMovie films in a browser. It mounts the subjects `@automovie/render` registers as an inspector page, a React component or a bare canvas loop.

React 19 and React DOM 19 are peer dependencies.

## Inspector page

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

`./subjects` exports the films registered with `AutoMovieRenderFilm.subjects`. The page keeps its address equal to the inspection request, so a link reopens the same picture. It shows `captureCommand` with the request's options, a command that captures that picture as stills.

## Entry points

| Entry | Use |
| --- | --- |
| `AutoMovieViewerInspector.mountPage` | Mount the inspector on an element |
| `AutoMovieViewerInspectorPage` | Embed the inspector in a React tree |
| `AutoMovieViewer.mount` | Run a render loop on a canvas until `stop()` |
| `AutoMovieViewerTransport` | Seek and play a film clock, with optional sound |

To embed `AutoMovieViewerInspectorPage`, pass `AutoMovieViewerInspector.createAddressWriter({ location, history })` as its `onRequestChange` to keep the address equal to the request.
