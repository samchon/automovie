# Inspection and faults

Define views, passes, marks and request keys in Render for both the viewer and the capture host. Keep `AutoMovieRenderInspectionRequest.parseRequest`, the [instrument](../../../docs/instrument.md) and the [request keys](../../../docs/capture-requests.md) consistent.

Limit inspection by comparison count. Report unchecked pairs.

## Drawing faults

For a capture, [validate the plan](../../../docs/instrument.md#plan) before drawing its cells.

When an admitted request cannot be drawn exactly, draw the closest feasible picture with a fault from `src/internal/draw-faults/`. Report omissions, defaults and stale images.

Refuse to draw only if the request cannot be understood, the GPU is missing, a file is damaged or the capture would use another capture's folder.
