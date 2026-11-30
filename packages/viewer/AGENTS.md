# Viewer

## Mount the inspector

`@automovie/viewer` owns the interactive inspector, the imperative canvas mount, transport and audio playback. Mount the same subject record and use the same request as capture. Add missing views, passes and selections in `render` first. [Package boundaries](../../.agents/skills/project/SKILL.md#packages).

Use `AutoMovieViewerInspector.mountPage` for an inspector page, `AutoMovieViewerInspectorPage` for React and `AutoMovieViewer.mount` for playback without controls. Keep cleanup identical for `release` and the handle's `stop()`.

Limit runtime dependencies to `interface`, `render` and `three`, with the same `three` version as `render`. Keep React and React DOM as peers and `node:` imports outside `src/`.

## Verify

Run the affected `test_viewer_` and `test_inspector_` cases. Review stills for display changes. [Validation](../../.agents/skills/development/validation.md) · [Visual debugging](../../.agents/skills/visual-debugging/SKILL.md).
