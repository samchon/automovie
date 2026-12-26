# `@automovie/viewer`

The browser inspector plays and examines the subjects that [render](https://github.com/samchon/automovie/blob/master/packages/render/README.md) draws. It provides React controls, a canvas mount, a playback clock and Web Audio scheduling. Install the [peer dependencies](package.json) `react`, `react-dom` and `three` in the application. The production scaffold includes them.

## Mount the inspector

The [production entry point](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/main.ts) imports the same [subject factory](https://github.com/samchon/automovie/blob/master/packages/cli/scaffold/production/src/subjects.ts) as the capture command.

```ts
import { AutoMovieViewerInspector } from "@automovie/viewer";
import { subjects } from "./subjects";

const page = AutoMovieViewerInspector.mountPage({
  root: document.getElementById("root")!,
  subjects: subjects(null),
  captureCommand: ["pnpm", "run", "capture"],
  location: window.location,
  history: window.history,
});
```

The inspector reads its initial request from the URL and updates the current history entry as the request changes. Share the URL to reopen a view of the same production, or copy the generated command to capture it. Call `page.unmount()` when removing the inspector.

## Embed playback

The [public exports](src/index.ts) include `AutoMovieViewerInspectorPage` for React, `AutoMovieViewer` for a canvas, `AutoMovieViewerTransport` for playback and `AutoMovieViewerAudio` for sound. The [compiler](https://github.com/samchon/automovie/blob/master/packages/compiler/README.md) supplies the film clock and cue positions.

To show a scene measurement beside the picture, expose it through the scene's `reports` and read it with `AutoMovieViewerInspector.useReport` inside an `IAutoMovieViewerInspectorPanel`. Use the [capture request reference](https://github.com/samchon/automovie/blob/master/packages/render/docs/capture-requests.md) for view, selection and pass options.
