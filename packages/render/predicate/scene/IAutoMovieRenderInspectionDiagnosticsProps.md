# src/scene/IAutoMovieRenderInspectionDiagnosticsProps.ts#IAutoMovieRenderInspectionDiagnosticsProps

## @evidence contracts/development/common.md#meaningful-documentation

The input names the rendered scene and callback, raster and stroke units, two sources of findings and the standalone film clock. The placed packet's film time takes precedence when present.

## @evidence contracts/development/design.md#principled-representation

Placed findings retain the shared inspection packet and direct findings retain the discriminated `IAutoMovieResult` envelope. The two branches for failed validations admit failures with or without a fallback `value`. Points are measured in world metres and times in film seconds. The selection reads errors only from validation failures, reads warnings on either branch and skips findings without a point. Omitting both inputs supports a draw without a witness overlay.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The renderer needs only the scene, the raster dimensions, stroke width and the callback that knows its camera and target. The optional inputs reuse their source contracts. The overlay does not read the validation's domain-specific payload.
