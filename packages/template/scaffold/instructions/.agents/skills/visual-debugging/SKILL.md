---
name: visual-debugging
description: Captures, compares and corrects a production's pictures.
---

# Visual debugging

Use diagnostic stills for form, placement and contact. Judge pace in continuous playback.

Start diagnosis with chronological 5 fps sheets across the scene. Increase sampling to 10 fps for closer inspection. Use consecutive 30 fps strips around decisive contacts, actions and joins. For final review, follow the [capture timing rules](capture.md#times) and watch the MP4 at normal speed.

The inspector and capture share a renderer request. Use the capture and dev commands, and the JSDoc of `AutoMovieRenderInspectionKeys` in `@automovie/render` for request keys. Report missing views, passes or selections before judging.

| Read | To |
| --- | --- |
| [Capture](capture.md) | Restore it or plan subjects, views, times and stills |
| [Passes](passes.md) | Choose what each still draws, and mark what a measurement found |
| [Comparison](comparison.md) | Set two captures against each other |
| [Correction rounds](correction-rounds.md) | Correct what a capture shows |
| [Rendering cost](rendering-cost.md) | Measure what drawing costs |

Inspect each entity in its commissioned use.
