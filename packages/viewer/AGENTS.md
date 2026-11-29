# Viewer package

`@automovie/viewer` owns the interactive display, a React library: the inspector page and component, the imperative canvas mount, transport and audio playback. See the [package boundaries](../../.agents/skills/project/SKILL.md#packages).

## Boundaries

| Not here | Owner |
| --- | --- |
| Drawing, passes, marks and the inspection request grammar | `render` |
| Capture and the page server | `cli` |
| Evaluating a film at a time | `engine`, `motions` |

The inspector mounts the same subject record the capture host draws, and its URL is the shared inspection request. A view, pass or selection the inspector lacks is added to `render` first; the viewer then exposes it.

## Public surface

`AutoMovieViewerInspector.mountPage` mounts the page, `AutoMovieViewerInspectorPage` embeds it in React, and `AutoMovieViewer.mount` gives a canvas and playback handle without controls. `AutoMovieViewer.release` must run the same cleanup as the handle's `stop()`.

## Invariants

- Runtime dependencies are `interface`, `render` and `three`; React is a peer.
- Nothing under `src/` imports `node:`.
- The viewer shares `render`'s `three` version.

## Checks

Tests are named `test_viewer_<case>` and `test_inspector_<case>`; select them by substring under [validation](../../.agents/skills/development/validation.md). Judge display changes from stills under [visual debugging](../../.agents/skills/visual-debugging/SKILL.md).
