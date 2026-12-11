# src/delivery/AutoMovieRenderVideo.ts#AutoMovieRenderVideo.renderPreview

## @evidence contracts/development/common.md#meaningful-documentation

The preview documentation names its source interval and encoder clock, the preserved source time, silent output and separate session lifetime for fitted views.

## @evidence contracts/development/implementation.md#principled-implementation

Source samples come from the inclusive start plus integer frame indices divided by the requested source rate. The encoder consumes them in that order at the presentation rate. Diagnostic views and overlays use the capture request grammar, with witness windows assigned from the source sample schedule. The delivery publication and audit are owned by their separate host path.

## @evidence contracts/development/implementation.md#efficient-algorithms

Framing for a steady fitted view is prepared once, then read for each sample through that preview's session. Each drawn picture is written to the encoder once. The result retains frame receipts rather than copies of frame pixels. If drawing or encoding throws, the encoder is aborted before the error returns.
