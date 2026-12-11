# src/scene/AutoMovieRenderInspectionOverlay.ts#AutoMovieRenderInspectionOverlay.createDiagnosticOverlay

## @evidence contracts/development/common.md#meaningful-documentation

The operation shares a witness overlay across review pictures. Its docs name the admitted inspection inputs, the world-space points, severity colors, sample selection and caller-owned lifetime.

## @evidence contracts/development/implementation.md#principled-implementation

The selection reads severity and world point from the originating packet. Direct validation points follow the displayed film second, or appear on every picture when untimed. Prepared motion packets retain the preview, still or delivery clock applied by their producer. A `finally` removes the overlay root even when the picture callback throws.

## @evidence contracts/development/implementation.md#efficient-algorithms

Each draw selects the needed points in one pass over the findings. The overlay retains one batch sized to the last drawn points. Equal count, stroke and colors reuse the existing geometry, with positions updated in place. Replacing the batch or disposing the overlay releases its resources.
