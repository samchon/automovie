# src/scene/AutoMovieRenderInspectionOverlay.ts#AutoMovieRenderInspectionOverlay.createDiagnosticOverlay

## @evidence contracts/development/common.md#meaningful-documentation

The operation shares a witness overlay across review pictures. Its docs name the admitted inspection inputs, the world-space points, severity colors, sample selection, translucent fills and caller-owned lifetime.

## @evidence contracts/development/implementation.md#principled-implementation

The selection reads severity and world point from the originating packet. Direct result points follow the displayed film second or stay visible when untimed. A standalone take may hold its confirmed route and motion errors, whose 0.05 m fills share the bounds of the existing wire cubes. Low opacity and disabled depth writes keep the pose visible beneath the marker. Prepared motion packets use the preview, still or delivery clock applied by their producer. A `finally` removes the overlay root even when drawing throws.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each draw selects points in one pass over the findings. The overlay retains one wire batch and one optional instanced fill batch sized to the last drawn points. Equal counts, stroke and colors reuse their geometry, with positions updated in place. Replacing the batches or disposing the overlay releases their resources.
